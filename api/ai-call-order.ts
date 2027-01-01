import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
  url?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MAX_BODY_BYTES = 64 * 1024;
const UPSTREAM_TIMEOUT_MS = 8_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: ApiRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : '';
  return (first || req.socket?.remoteAddress || 'unknown').trim().slice(0, 64);
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    if (rateBuckets.size > 5000) rateBuckets.clear();
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

function sendJson(res: ApiResponse, statusCode: number, payload: unknown) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const next = res.status(statusCode);
    if (typeof next.json === 'function') {
      next.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BODY_BYTES) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function cleanText(val: unknown, maxLen = 200): string {
  if (typeof val !== 'string' && typeof val !== 'number') return '';
  return String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanPhone(val: unknown): string {
  const digits = String(val || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits.slice(0, 15);
}

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyWebhookSecret(req: ApiRequest): boolean {
  const expected = (process.env.AI_CALL_WEBHOOK_SECRET || '').trim();
  if (!expected) return true;

  const headerSecret = String(
    req.headers['x-webhook-secret'] ||
      req.headers['x-vapi-secret'] ||
      req.headers['x-bolna-secret'] ||
      ''
  ).trim();
  if (headerSecret && timingSafeMatch(headerSecret, expected)) return true;

  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && timingSafeMatch(bearer, expected)) return true;
  }

  try {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    const querySecret = (parsedUrl.searchParams.get('secret') || '').trim();
    if (querySecret && timingSafeMatch(querySecret, expected)) return true;
  } catch {
    // ignore invalid url
  }

  return false;
}

interface ParsedCallOrder {
  customerName: string;
  customerPhone: string;
  areaLabel: string;
  deliverySlot: string;
  deliveryMode: 'delivery' | 'pickup';
  paymentMethod: 'cod' | 'upi';
  itemsSummary: string;
  transcript: string;
  provider: string;
}

function formatItemsInput(rawItems: unknown): string {
  if (typeof rawItems === 'string') return cleanText(rawItems, 1200);
  if (!Array.isArray(rawItems)) return '';
  return rawItems
    .slice(0, 40)
    .map((entry) => {
      if (typeof entry === 'string') return cleanText(entry, 120);
      if (entry && typeof entry === 'object') {
        const obj = entry as Record<string, unknown>;
        const name = cleanText(obj.name || obj.item || obj.product || '', 90);
        const qty = cleanText(obj.quantity || obj.qty || obj.amount || '', 30);
        const unit = cleanText(obj.unit || obj.pack || '', 20);
        if (!name) return '';
        return [name, qty && `- ${qty}`, unit].filter(Boolean).join(' ');
      }
      return '';
    })
    .filter(Boolean)
    .join('\n')
    .slice(0, 1200);
}

function normalizeProviderPayload(body: Record<string, unknown>): ParsedCallOrder {
  // 1. Vapi server message format (tool-calls or end-of-call-report)
  const vapiMsg = body.message && typeof body.message === 'object' ? (body.message as Record<string, unknown>) : null;
  if (vapiMsg) {
    const toolCalls = Array.isArray(vapiMsg.toolCalls) ? vapiMsg.toolCalls : [];
    const firstArgs =
      toolCalls[0] && typeof toolCalls[0] === 'object'
        ? ((toolCalls[0] as Record<string, unknown>).function as Record<string, unknown> | undefined)?.arguments
        : undefined;
    let toolObj: Record<string, unknown> = {};
    if (firstArgs && typeof firstArgs === 'object') {
      toolObj = firstArgs as Record<string, unknown>;
    } else if (typeof firstArgs === 'string') {
      try {
        toolObj = JSON.parse(firstArgs) as Record<string, unknown>;
      } catch {
        toolObj = {};
      }
    }
    const analysis = vapiMsg.analysis && typeof vapiMsg.analysis === 'object' ? (vapiMsg.analysis as Record<string, unknown>) : {};
    const structured = analysis.structuredData && typeof analysis.structuredData === 'object'
      ? (analysis.structuredData as Record<string, unknown>)
      : {};
    const customer = vapiMsg.customer && typeof vapiMsg.customer === 'object' ? (vapiMsg.customer as Record<string, unknown>) : {};
    const merged = { ...structured, ...toolObj };
    const dm = String(merged.deliveryMode || merged.delivery_mode || '').toLowerCase();
    const pm = String(merged.paymentMethod || merged.payment_method || '').toLowerCase();
    return {
      customerName: cleanText(merged.customerName || merged.customer_name || merged.name || 'Phone Caller', 80),
      customerPhone: cleanPhone(merged.customerPhone || merged.customer_phone || merged.phone || customer.number),
      areaLabel: cleanText(merged.areaLabel || merged.location || merged.address || '', 180),
      deliverySlot: cleanText(merged.deliverySlot || merged.delivery_time || merged.time || merged.tillTime || 'As discussed on call', 120),
      deliveryMode: dm.includes('pick') ? 'pickup' : 'delivery',
      paymentMethod: pm.includes('online') || pm.includes('upi') ? 'upi' : 'cod',
      itemsSummary: formatItemsInput(merged.items || merged.groceryList || merged.order_items || vapiMsg.summary || ''),
      transcript: cleanText(vapiMsg.transcript || vapiMsg.summary || '', 1200),
      provider: 'Vapi',
    };
  }

  // 2. Retell webhook format
  const retellCall = body.call && typeof body.call === 'object' ? (body.call as Record<string, unknown>) : null;
  if (retellCall) {
    const analysis = retellCall.call_analysis && typeof retellCall.call_analysis === 'object'
      ? (retellCall.call_analysis as Record<string, unknown>)
      : {};
    const custom = analysis.custom_analysis_data && typeof analysis.custom_analysis_data === 'object'
      ? (analysis.custom_analysis_data as Record<string, unknown>)
      : {};
    const dm = String(custom.delivery_mode || custom.deliveryMode || '').toLowerCase();
    const pm = String(custom.payment_method || custom.paymentMethod || '').toLowerCase();
    return {
      customerName: cleanText(custom.customer_name || custom.name || 'Phone Caller', 80),
      customerPhone: cleanPhone(custom.phone || retellCall.from_number),
      areaLabel: cleanText(custom.location || custom.address || '', 180),
      deliverySlot: cleanText(custom.delivery_time || custom.till_time || 'As discussed on call', 120),
      deliveryMode: dm.includes('pick') ? 'pickup' : 'delivery',
      paymentMethod: pm.includes('online') || pm.includes('upi') ? 'upi' : 'cod',
      itemsSummary: formatItemsInput(custom.items || custom.order_items || analysis.call_summary || ''),
      transcript: cleanText(retellCall.transcript || analysis.call_summary || '', 1200),
      provider: 'Retell',
    };
  }

  // 3. Bolna webhook format (flat or nested extracted_data + telephony_data) or direct custom JSON
  const rawExtracted = body.extracted_data && typeof body.extracted_data === 'object'
    ? (body.extracted_data as Record<string, unknown>)
    : {};
  const flattened: Record<string, unknown> = {};
  const recordEntry = (key: string, val: unknown) => {
    const norm = key.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const obj = val as Record<string, unknown>;
      if ('objective' in obj || 'subjective' in obj) {
        const picked = obj.subjective || obj.objective;
        if (picked !== null && picked !== undefined && String(picked).trim()) {
          flattened[norm] = picked;
        }
        return;
      }
      for (const [subKey, subVal] of Object.entries(obj)) {
        recordEntry(subKey, subVal);
      }
      return;
    }
    flattened[key] = val;
    flattened[norm] = val;
  };
  for (const [k, v] of Object.entries(rawExtracted)) {
    recordEntry(k, v);
  }

  const telephony = body.telephony_data && typeof body.telephony_data === 'object'
    ? (body.telephony_data as Record<string, unknown>)
    : {};
  const merged = { ...body, ...rawExtracted, ...flattened };
  const dm = String(merged.deliveryMode || merged.delivery_mode || merged.mode || '').toLowerCase();
  const pm = String(merged.paymentMethod || merged.payment_method || merged.payment || '').toLowerCase();
  const provider = Object.keys(rawExtracted).length > 0 || Object.keys(telephony).length > 0 ? 'Bolna' : 'AI Phone';

  return {
    customerName: cleanText(merged.customerName || merged.customer_name || merged.name || 'Phone Caller', 80),
    customerPhone: cleanPhone(merged.customerPhone || merged.customer_phone || merged.phone || telephony.from_number || body.user_number),
    areaLabel: cleanText(merged.areaLabel || merged.location || merged.address || merged.delivery_location || '', 180),
    deliverySlot: cleanText(merged.deliverySlot || merged.delivery_time || merged.tillTime || merged.till_time || merged.time_needed || merged.time || 'As discussed on call', 120),
    deliveryMode: dm.includes('pick') ? 'pickup' : 'delivery',
    paymentMethod: pm.includes('online') || pm.includes('upi') ? 'upi' : 'cod',
    itemsSummary: formatItemsInput(merged.items || merged.order_items || merged.grocery_list || merged.groceryList || merged.summary || ''),
    transcript: cleanText(body.transcript || body.summary || '', 1200),
    provider,
  };
}

function buildSupabaseAdminHeaders(serviceRoleKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceRoleKey,
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
  };
  if (serviceRoleKey.split('.').length === 3 && !serviceRoleKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

async function saveToQuotesFallback(
  supabaseUrl: string,
  serviceRoleKey: string,
  id: string,
  order: ParsedCallOrder
): Promise<{ ok: boolean; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/quotes`, {
      method: 'POST',
      headers: buildSupabaseAdminHeaders(serviceRoleKey),
      signal: controller.signal,
      body: JSON.stringify({
        id,
        full_name: order.customerName,
        phone_number: order.customerPhone || 'Not shared',
        guest_count: 1,
        menu_type: `${order.provider} AI Call · ${order.deliveryMode === 'pickup' ? 'Pickup' : 'Delivery'} · ${order.paymentMethod === 'upi' ? 'Online' : 'COD'}`,
        delivery_location: [order.areaLabel, order.deliverySlot ? `Till: ${order.deliverySlot}` : ''].filter(Boolean).join(' | '),
        custom_grocery_list: order.itemsSummary || order.transcript || 'Items discussed on AI phone call',
        urgent_dispatch: true,
        status: 'Received',
        estimated_cost: 0,
        source: 'ai-phone-call',
      }),
    });
    if (!res.ok) {
      const txt = (await res.text().catch(() => '')).slice(0, 200);
      return { ok: false, error: `Supabase HTTP ${res.status}: ${txt}` };
    }
    return { ok: true };
  } finally {
    clearTimeout(timer);
  }
}

async function notifyOwnerTelegram(order: ParsedCallOrder, id: string): Promise<boolean> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!token || !chatId) return false;

  const text = [
    `NEW AI PHONE CALL ORDER - Aziz&co.`,
    `Ref: ${id} (${order.provider})`,
    `Customer: ${order.customerName}${order.customerPhone ? ` (${order.customerPhone})` : ''}`,
    `Mode: ${order.deliveryMode === 'pickup' ? 'Store Pickup' : 'Delivery'}${order.areaLabel ? ` - ${order.areaLabel}` : ''}`,
    `Time Needed: ${order.deliverySlot}`,
    `Payment: ${order.paymentMethod === 'upi' ? 'Online Payment' : 'Cash on Delivery'}`,
    order.itemsSummary ? `\nItems:\n${order.itemsSummary}` : '',
    `\nOpen Owner Dashboard -> Quotes to review & confirm!`,
  ]
    .filter(Boolean)
    .join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      ready: true,
      webhook: '/api/ai-call-order',
      supportedProviders: ['Bolna', 'Vapi', 'Retell', 'Direct JSON'],
      secretEnabled: Boolean((process.env.AI_CALL_WEBHOOK_SECRET || '').trim()),
    });
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  if (isRateLimited(getClientIp(req))) {
    sendJson(res, 429, { ok: false, error: 'Too many requests' });
    return;
  }

  if (!verifyWebhookSecret(req)) {
    sendJson(res, 401, { ok: false, error: 'Unauthorized webhook secret' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    sendJson(res, code, { ok: false, error: 'Invalid JSON payload' });
    return;
  }

  const order = normalizeProviderPayload(body);
  if (!order.itemsSummary && !order.transcript) {
    sendJson(res, 200, { ok: true, ignored: true, reason: 'No order items in webhook event' });
    return;
  }

  const refId = `AIC-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  let saved = false;
  let saveError: string | undefined;
  if (supabaseUrl && serviceRoleKey) {
    const resSave = await saveToQuotesFallback(supabaseUrl, serviceRoleKey, refId, order);
    saved = resSave.ok;
    saveError = resSave.error;
  }

  const telegramSent = await notifyOwnerTelegram(order, refId);

  sendJson(res, 200, {
    ok: true,
    id: refId,
    saved,
    telegramSent,
    ...(saveError ? { saveError } : {}),
    spokenConfirmation: `Done! Your order ${refId} is saved for ${order.customerName}. Please open Aziz and Company website, check your cart, and tap Confirm Order to place your order.`,
    cartUrl: 'https://www.azizco.store/',
  });
}
