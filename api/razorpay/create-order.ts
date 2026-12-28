import type { IncomingMessage, ServerResponse } from 'http';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MIN_ORDER_RUPEES = 2000;
const MAX_ORDER_RUPEES = 500000;
const MAX_BODY_BYTES = 32 * 1024;
const UPSTREAM_TIMEOUT_MS = 10_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const IDEMPOTENCY_TTL_MS = 10 * 60_000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const idempotencyCache = new Map<
  string,
  { expiresAt: number; payload: { orderId: string; amount: number; currency: string; keyId: string } }
>();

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
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();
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
    const rawLen = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    if (rawLen > MAX_BODY_BYTES) throw new Error('PAYLOAD_TOO_LARGE');
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let aborted = false;
    req.on('data', (chunk: Buffer | string) => {
      if (aborted) return;
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        aborted = true;
        chunks.length = 0;
        reject(new Error('PAYLOAD_TOO_LARGE'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!isAllowedOrigin(req)) {
    sendJson(res, 403, { error: 'Request origin is not permitted.' });
    return;
  }

  if (isRateLimited(getClientIp(req))) {
    sendJson(res, 429, { error: 'Too many payment requests. Please wait a minute and try again.' });
    return;
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    sendJson(res, 503, {
      code: 'RAZORPAY_NOT_CONFIGURED',
      error:
        'Online payment is not configured yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your server environment variables, or choose Cash on Delivery (COD).',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Request payload is too large.' });
      return;
    }
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const rawAmount = Number(body.amountRupees);
  const amountPaise = Math.round(rawAmount * 100);
  if (
    !Number.isFinite(rawAmount) ||
    rawAmount < MIN_ORDER_RUPEES ||
    rawAmount > MAX_ORDER_RUPEES ||
    !Number.isInteger(amountPaise) ||
    Math.abs(rawAmount * 100 - amountPaise) > 1e-6
  ) {
    sendJson(res, 400, {
      error: `Order amount must be between ₹${MIN_ORDER_RUPEES.toLocaleString('en-IN')} and ₹${MAX_ORDER_RUPEES.toLocaleString('en-IN')}.`,
    });
    return;
  }
  const rawReceipt = cleanText(body.receipt, 40);
  const receipt = /^[A-Za-z0-9_-]{1,40}$/.test(rawReceipt) ? rawReceipt : `AZ-${Date.now()}`;
  const customerName = cleanText(body.customerName, 80);
  const customerPhone = cleanText(body.customerPhone, 20);
  const preference = cleanText(body.preference, 30);

  const idempKey = rawReceipt ? `${receipt}:${amountPaise}` : '';
  if (idempKey) {
    const cached = idempotencyCache.get(idempKey);
    if (cached && cached.expiresAt > Date.now()) {
      sendJson(res, 200, cached.payload);
      return;
    }
  }

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  try {
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          store: 'Aziz&co.',
          customer_name: customerName || 'Customer',
          customer_phone: customerPhone || '',
          preferred_method: preference || 'Online',
        },
      }),
    });

    const data = (await rzpRes.json().catch(() => ({}))) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpRes.ok || !data.id) {
      sendJson(res, 502, {
        error: data.error?.description || 'Could not start online payment with Razorpay. Please try again.',
      });
      return;
    }

    const responsePayload = {
      orderId: data.id,
      amount: data.amount ?? amountPaise,
      currency: data.currency ?? 'INR',
      keyId,
    };

    if (idempKey) {
      if (idempotencyCache.size > 2000) idempotencyCache.clear();
      idempotencyCache.set(idempKey, {
        expiresAt: Date.now() + IDEMPOTENCY_TTL_MS,
        payload: responsePayload,
      });
    }

    sendJson(res, 200, responsePayload);
  } catch {
    sendJson(res, 502, {
      error: 'Unable to reach Razorpay payment servers right now. Please try again or choose Cash on Delivery.',
    });
  }
}
