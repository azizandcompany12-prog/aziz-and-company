import type { IncomingMessage, ServerResponse } from 'http';
import { sendNotification, setVapidDetails } from 'web-push';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MAX_BODY_BYTES = 16 * 1024;
const UPSTREAM_TIMEOUT_MS = 8_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 15;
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

function isAllowedOrigin(req: ApiRequest): boolean {
  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (fetchSite === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (hostHeader && parsed.host.toLowerCase() === hostHeader) return true;
    const h = parsed.hostname.toLowerCase();
    return (
      h === 'azizco.store' ||
      h.endsWith('.azizco.store') ||
      h === 'localhost' ||
      h === '127.0.0.1'
    );
  } catch {
    return false;
  }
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
    if (total > MAX_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function cleanText(val: unknown, maxLen = 120): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanNumber(val: unknown, min = 0, max = 10_000_000): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function formatOwnerAlertMessage(body: Record<string, unknown>): string | null {
  const event = String(body.event || '').trim();

  if (event === 'order_placed') {
    const id = cleanText(body.id, 40);
    const customerName = cleanText(body.customerName, 80);
    const customerPhone = cleanText(body.customerPhone, 24);
    const itemCount = cleanNumber(body.itemCount, 1, 500);
    const grandTotal = cleanNumber(body.grandTotal, 0, 5_000_000);
    const paymentLabel = body.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment';
    const modeLabel = body.deliveryMode === 'pickup' ? 'Store Pickup' : 'Delivery';
    const deliverySlot = cleanText(body.deliverySlot, 120);
    const area = cleanText(body.areaLabel, 140);
    const rawMapUrl = typeof body.deliveryMapUrl === 'string' ? body.deliveryMapUrl.trim() : '';
    const mapUrl = /^https:\/\/www\.google\.com\/maps\?q=-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(rawMapUrl)
      ? rawMapUrl
      : '';
    const rawDistance = Number(body.deliveryDistanceKm);
    const distanceLabel =
      Number.isFinite(rawDistance) && rawDistance >= 0 && rawDistance <= 200
        ? `${rawDistance.toFixed(1)} km from shop`
        : '';
    if (!id || !customerName) return null;
    return [
      `NEW ORDER - Aziz&co.`,
      `Order: ${id}`,
      `Total: Rs ${grandTotal.toLocaleString('en-IN')} (${itemCount} items)`,
      `Payment: ${paymentLabel}`,
      `Mode: ${modeLabel}${area ? ` - ${area}` : ''}`,
      deliverySlot ? `Time: ${deliverySlot}` : '',
      distanceLabel ? `Distance: ${distanceLabel}` : '',
      mapUrl ? `Map: ${mapUrl}` : '',
      `Customer: ${customerName} (${customerPhone})`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (event === 'order_cancelled') {
    const id = cleanText(body.id, 40);
    const customerName = cleanText(body.customerName, 80);
    const customerPhone = cleanText(body.customerPhone, 24);
    const grandTotal = cleanNumber(body.grandTotal, 0, 5_000_000);
    const reason = cleanText(body.reason, 200);
    if (!id) return null;
    return [
      `ORDER CANCELLED - Aziz&co.`,
      `Order: ${id}`,
      `Amount: Rs ${grandTotal.toLocaleString('en-IN')}`,
      `Customer: ${customerName || 'Customer'}${customerPhone ? ` (${customerPhone})` : ''}`,
      reason ? `Reason: ${reason}` : '',
      `Cancelled by customer within 15-min window.`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (event === 'quote_submitted') {
    const id = cleanText(body.id, 40);
    const fullName = cleanText(body.fullName, 80);
    const phoneNumber = cleanText(body.phoneNumber, 24);
    const guestCount = cleanNumber(body.guestCount, 0, 100_000);
    const eventDate = cleanText(body.eventDate, 30);
    const location = cleanText(body.deliveryLocation, 140);
    if (!id || !fullName) return null;
    return [
      `NEW EVENT QUOTE - Aziz&co.`,
      `Quote: ${id}`,
      `Name: ${fullName} (${phoneNumber})`,
      guestCount > 0 ? `Guests: ${guestCount}` : '',
      eventDate ? `Event Date: ${eventDate}` : '',
      location ? `Venue/Area: ${location}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (event === 'test_alert') {
    return [
      `TEST ALERT - Aziz&co.`,
      `Instant order alerts are connected and working!`,
      `Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}`,
    ].join('\n');
  }

  return null;
}

interface PushPayload {
  title: string;
  body: string;
  tag: string;
  url: string;
}

function formatOwnerPushPayload(body: Record<string, unknown>): PushPayload | null {
  const event = String(body.event || '').trim();
  if (event === 'order_placed') {
    const id = cleanText(body.id, 40);
    const customerName = cleanText(body.customerName, 80);
    const itemCount = cleanNumber(body.itemCount, 1, 500);
    const grandTotal = cleanNumber(body.grandTotal, 0, 5_000_000);
    const modeLabel = body.deliveryMode === 'pickup' ? 'Pickup' : 'Delivery';
    const deliverySlot = cleanText(body.deliverySlot, 60);
    if (!id || !customerName) return null;
    return {
      title: `New Order ${id} — Rs ${grandTotal.toLocaleString('en-IN')}`,
      body: `${customerName} · ${itemCount} item(s) · ${modeLabel}${deliverySlot ? ` · ${deliverySlot}` : ''}`,
      tag: `order-${id}`,
      url: '/owner?tab=orders',
    };
  }
  if (event === 'order_cancelled') {
    const id = cleanText(body.id, 40);
    const customerName = cleanText(body.customerName, 80);
    const grandTotal = cleanNumber(body.grandTotal, 0, 5_000_000);
    const reason = cleanText(body.reason, 120);
    if (!id) return null;
    return {
      title: `Order Cancelled ${id}`,
      body: `${customerName || 'Customer'} · Rs ${grandTotal.toLocaleString('en-IN')}${reason ? ` · ${reason}` : ''}`,
      tag: `cancel-${id}`,
      url: '/owner?tab=orders',
    };
  }
  if (event === 'quote_submitted') {
    const id = cleanText(body.id, 40);
    const fullName = cleanText(body.fullName, 80);
    const guestCount = cleanNumber(body.guestCount, 0, 100_000);
    if (!id || !fullName) return null;
    return {
      title: `New Event Quote ${id}`,
      body: `${fullName}${guestCount > 0 ? ` · ${guestCount} guests` : ''}`,
      tag: `quote-${id}`,
      url: '/owner?tab=quotes',
    };
  }
  if (event === 'test_alert') {
    return {
      title: 'Test Order Alert — Aziz&co.',
      body: 'Background Chrome notifications are connected and working!',
      tag: `test-${Date.now()}`,
      url: '/owner?tab=settings',
    };
  }
  return null;
}

interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
}

function buildSupabaseAdminHeaders(
  serviceRoleKey: string,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = { apikey: serviceRoleKey, ...extra };
  // Legacy JWT service_role keys (eyJ...) need Authorization: Bearer; new sb_secret_ keys must NOT be sent as Bearer JWTs.
  if (serviceRoleKey.split('.').length === 3 && !serviceRoleKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

async function deleteStalePushEndpoint(
  supabaseUrl: string,
  serviceRoleKey: string,
  endpoint: string
): Promise<void> {
  try {
    await fetch(
      `${supabaseUrl}/rest/v1/owner_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
      {
        method: 'DELETE',
        headers: buildSupabaseAdminHeaders(serviceRoleKey),
      }
    );
  } catch {
    // non-fatal cleanup error
  }
}

async function sendViaWebPush(
  supabaseUrl: string,
  serviceRoleKey: string,
  publicKey: string,
  privateKey: string,
  subject: string,
  payload: PushPayload
): Promise<ChannelResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  let rows: PushSubscriptionRow[] = [];
  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/owner_push_subscriptions?select=endpoint,p256dh,auth&limit=25`,
      {
        method: 'GET',
        headers: buildSupabaseAdminHeaders(serviceRoleKey),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      const errText = (await res.text().catch(() => '')).toLowerCase();
      if (res.status === 404 || errText.includes('does not exist') || errText.includes('could not find the table')) {
        return { ok: false, detail: 'Run Copy Push SQL in Supabase SQL Editor first' };
      }
      return { ok: false, detail: `Could not load push devices (HTTP ${res.status})` };
    }
    const data = await res.json();
    rows = Array.isArray(data) ? (data as PushSubscriptionRow[]) : [];
  } finally {
    clearTimeout(timer);
  }

  if (rows.length === 0) {
    return { ok: false, detail: 'No device subscribed yet — enable Background Push below' };
  }

  setVapidDetails(subject, publicKey, privateKey);
  const serialized = JSON.stringify(payload);
  let sent = 0;
  let removed = 0;
  let failed = 0;

  await Promise.all(
    rows.map(async (row) => {
      if (!row?.endpoint || !row?.p256dh || !row?.auth) return;
      try {
        await sendNotification(
          {
            endpoint: row.endpoint,
            keys: { p256dh: row.p256dh, auth: row.auth },
          },
          serialized,
          { TTL: 3600, urgency: 'high' }
        );
        sent += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          removed += 1;
          await deleteStalePushEndpoint(supabaseUrl, serviceRoleKey, row.endpoint);
        } else {
          failed += 1;
          console.warn('notify-owner web-push rejected:', statusCode || 'error');
        }
      }
    })
  );

  if (sent > 0) {
    const extra = removed > 0 ? ` (${removed} expired cleaned up)` : '';
    return { ok: true, detail: `Sent to ${sent} device${sent > 1 ? 's' : ''}${extra}` };
  }
  if (removed > 0 && failed === 0) {
    return { ok: false, detail: 'Saved device subscription expired — re-enable Background Push' };
  }
  return { ok: false, detail: 'Push service rejected delivery' };
}

interface ChannelResult {
  ok: boolean;
  detail: string;
}

function summarizeUpstreamError(status: number, body: string, channel: 'telegram' | 'meta' | 'callmebot'): string {
  const lower = body.toLowerCase();
  if (channel === 'telegram') {
    if (status === 401 || lower.includes('unauthorized')) return 'Invalid TELEGRAM_BOT_TOKEN';
    if (lower.includes('chat not found')) return 'Chat not found — open your bot in Telegram and tap Start once';
    if (lower.includes('blocked by the user')) return 'Bot was blocked — unblock your bot in Telegram';
    return `Telegram rejected (${status})`;
  }
  if (channel === 'meta') {
    if (status === 401 || lower.includes('oauth') || lower.includes('token')) return 'Meta token invalid or expired';
    if (lower.includes('131030')) return 'Number not in Meta test allowed recipients';
    if (lower.includes('131047')) return 'Needs approved template outside 24h window';
    return `Meta WhatsApp rejected (${status})`;
  }
  return `CallMeBot rejected (${status})`;
}

async function sendViaMetaCloudApi(
  ownerPhone: string,
  token: string,
  phoneNumberId: string,
  text: string,
  templateName?: string,
  templateLang = 'en_US'
): Promise<ChannelResult> {
  if (!/^\d{5,25}$/.test(phoneNumberId)) {
    console.warn('notify-owner Meta skipped: WHATSAPP_PHONE_NUMBER_ID must be a numeric Meta WhatsApp Phone Number ID');
    return { ok: false, detail: 'WHATSAPP_PHONE_NUMBER_ID must be numeric' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const bodyPayload = templateName
      ? {
          messaging_product: 'whatsapp',
          to: ownerPhone,
          type: 'template',
          template: {
            name: templateName,
            language: { code: templateLang || 'en_US' },
            ...(templateName !== 'hello_world'
              ? {
                  components: [
                    {
                      type: 'body',
                      parameters: [{ type: 'text', text: text.replace(/\n+/g, ' | ').slice(0, 1000) }],
                    },
                  ],
                }
              : {}),
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: ownerPhone,
          type: 'text',
          text: { body: text },
        };

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bodyPayload),
        signal: controller.signal,
      }
    );
    const respText = (await res.text().catch(() => '')).slice(0, 400);
    if (!res.ok) {
      console.warn('notify-owner Meta rejected:', res.status, respText);
      return { ok: false, detail: summarizeUpstreamError(res.status, respText, 'meta') };
    }
    return { ok: true, detail: 'Sent via Meta WhatsApp' };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaCallMeBot(
  ownerPhone: string,
  apiKey: string,
  text: string
): Promise<ChannelResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const url =
      `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(ownerPhone)}` +
      `&text=${encodeURIComponent(text)}` +
      `&apikey=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    const textBody = (await res.text().catch(() => '')).slice(0, 200);
    if (!res.ok || /error|invalid|not activated|blocked/i.test(textBody)) {
      console.warn('notify-owner CallMeBot rejected:', res.status, textBody);
      return { ok: false, detail: summarizeUpstreamError(res.status, textBody, 'callmebot') };
    }
    return { ok: true, detail: 'Sent via CallMeBot WhatsApp' };
  } finally {
    clearTimeout(timer);
  }
}

async function sendViaTelegram(
  botToken: string,
  chatId: string,
  text: string
): Promise<ChannelResult> {
  if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(botToken)) {
    console.warn('notify-owner Telegram skipped: invalid token format');
    return { ok: false, detail: 'TELEGRAM_BOT_TOKEN format looks wrong' };
  }
  if (!/^-?\d+$|^@[a-zA-Z0-9_]{5,}$/.test(chatId)) {
    console.warn('notify-owner Telegram skipped: invalid chat ID format');
    return { ok: false, detail: 'TELEGRAM_CHAT_ID should be numeric' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      const errBody = (await res.text().catch(() => '')).slice(0, 200);
      console.warn('notify-owner Telegram rejected:', res.status, errBody);
      return { ok: false, detail: summarizeUpstreamError(res.status, errBody, 'telegram') };
    }
    return { ok: true, detail: 'Sent to Telegram' };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  if (!isAllowedOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
    return;
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    sendJson(res, 429, { ok: false, error: 'Too many requests' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    sendJson(res, code, { ok: false, error: 'Invalid request body' });
    return;
  }

  const message = formatOwnerAlertMessage(body);
  if (!message) {
    sendJson(res, 400, { ok: false, error: 'Invalid notification event' });
    return;
  }

  // Optional 1-6s delay only for test_alert so the owner can close Chrome/tab and verify background push
  if (String(body.event || '').trim() === 'test_alert') {
    const rawDelay = Number(body.delaySeconds);
    if (Number.isFinite(rawDelay) && rawDelay > 0) {
      const delayMs = Math.min(6, Math.max(1, Math.round(rawDelay))) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  const telegramToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const telegramChatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  const rawOwnerPhone = (process.env.OWNER_WHATSAPP_NUMBER || '').replace(/\D/g, '');
  const ownerPhone = rawOwnerPhone.length === 10 ? `91${rawOwnerPhone}` : rawOwnerPhone;
  const metaToken = (process.env.WHATSAPP_CLOUD_TOKEN || '').trim();
  const metaPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const rawTemplateName = (process.env.WHATSAPP_TEMPLATE_NAME || '').trim().toLowerCase();
  const metaTemplateName = /^[a-z0-9_]{1,64}$/.test(rawTemplateName) ? rawTemplateName : undefined;
  const rawTemplateLang = (process.env.WHATSAPP_TEMPLATE_LANG || '').trim();
  const metaTemplateLang = /^[a-z]{2}(?:_[A-Z]{2})?$/.test(rawTemplateLang) ? rawTemplateLang : 'en_US';
  const callMeBotKey = (process.env.CALLMEBOT_API_KEY || '').trim();

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const rawVapidSubject = (process.env.VAPID_SUBJECT || 'mailto:azizandcompany12@gmail.com').trim();
  const vapidSubject = /^(mailto:|https:\/\/)/i.test(rawVapidSubject)
    ? rawVapidSubject
    : 'mailto:azizandcompany12@gmail.com';
  const pushPayload = formatOwnerPushPayload(body);

  const hasTelegram = Boolean(telegramToken && telegramChatId);
  const hasMetaWhatsApp = Boolean(ownerPhone && metaToken && metaPhoneId);
  const hasCallMeBot = Boolean(ownerPhone && callMeBotKey);
  const hasWebPush = Boolean(supabaseUrl && supabaseServiceRoleKey && vapidPublicKey && vapidPrivateKey && pushPayload);

  if (!hasTelegram && !hasMetaWhatsApp && !hasCallMeBot && !hasWebPush) {
    console.info('notify-owner skipped: not_configured', {
      hasTelegramToken: Boolean(telegramToken),
      hasTelegramChatId: Boolean(telegramChatId),
      hasOwnerPhone: Boolean(ownerPhone),
      hasMetaToken: Boolean(metaToken),
      hasMetaPhoneId: Boolean(metaPhoneId),
      hasCallMeBotKey: Boolean(callMeBotKey),
      hasWebPushKeys: Boolean(vapidPublicKey && vapidPrivateKey),
      hasServiceRoleKey: Boolean(supabaseServiceRoleKey),
    });
    sendJson(res, 200, {
      ok: true,
      sent: false,
      reason: 'not_configured',
      channels: {
        push: { status: 'not_configured', detail: 'Add VAPID keys & SUPABASE_SERVICE_ROLE_KEY in Vercel' },
        telegram: { status: 'not_configured', detail: 'Add TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID in Vercel' },
        whatsapp: { status: 'not_configured', detail: 'Add CALLMEBOT_API_KEY or Meta Cloud API keys in Vercel' },
      },
    });
    return;
  }

  const tasks: { name: 'push' | 'telegram' | 'whatsapp'; promise: Promise<ChannelResult> }[] = [];
  if (hasWebPush && pushPayload) {
    tasks.push({
      name: 'push',
      promise: sendViaWebPush(
        supabaseUrl,
        supabaseServiceRoleKey,
        vapidPublicKey,
        vapidPrivateKey,
        vapidSubject,
        pushPayload
      ),
    });
  }
  if (hasTelegram) {
    tasks.push({ name: 'telegram', promise: sendViaTelegram(telegramToken, telegramChatId, message) });
  }
  if (hasMetaWhatsApp) {
    tasks.push({
      name: 'whatsapp',
      promise: sendViaMetaCloudApi(
        ownerPhone,
        metaToken,
        metaPhoneId,
        message,
        metaTemplateName,
        metaTemplateLang
      ),
    });
  } else if (hasCallMeBot) {
    tasks.push({ name: 'whatsapp', promise: sendViaCallMeBot(ownerPhone, callMeBotKey, message) });
  }

  const results = await Promise.allSettled(tasks.map((t) => t.promise));
  const channels: Record<string, { status: 'sent' | 'failed' | 'not_configured'; detail: string }> = {
    push: { status: 'not_configured', detail: 'Add VAPID keys & SUPABASE_SERVICE_ROLE_KEY in Vercel' },
    telegram: { status: 'not_configured', detail: 'Not configured' },
    whatsapp: { status: 'not_configured', detail: 'Not configured' },
  };
  let sentCount = 0;
  let failed = false;

  results.forEach((r, idx) => {
    const channelName = tasks[idx].name;
    if (r.status === 'fulfilled') {
      channels[channelName] = {
        status: r.value.ok ? 'sent' : 'failed',
        detail: r.value.detail,
      };
      if (r.value.ok) sentCount += 1;
      else failed = true;
    } else {
      failed = true;
      channels[channelName] = { status: 'failed', detail: 'Network timeout or error' };
      console.error('notify-owner channel error:', r.reason instanceof Error ? r.reason.message : 'unknown');
    }
  });

  console.info('notify-owner result:', {
    event: String(body.event || ''),
    sentCount,
    failed,
    usedTemplate: Boolean(metaTemplateName),
    pushStatus: channels.push.status,
    telegramStatus: channels.telegram.status,
    whatsappStatus: channels.whatsapp.status,
  });

  sendJson(res, 200, {
    ok: true,
    sent: sentCount > 0,
    ...(sentCount === 0 && failed ? { reason: 'upstream_error' } : {}),
    channels,
  });
}
