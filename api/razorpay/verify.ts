import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MIN_ORDER_PAISE = 2000 * 100;
const MAX_ORDER_PAISE = 500000 * 100;
const MAX_BODY_BYTES = 32 * 1024;
const UPSTREAM_TIMEOUT_MS = 10_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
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

function safeEqualHex(expectedHex: string, receivedHex: string): boolean {
  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(receivedHex, 'hex');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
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
    sendJson(res, 403, { verified: false, error: 'Request origin is not permitted.' });
    return;
  }

  if (isRateLimited(getClientIp(req))) {
    sendJson(res, 429, { verified: false, error: 'Too many verification attempts. Please wait a minute.' });
    return;
  }

  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

  if (!keyId || !keySecret) {
    sendJson(res, 503, {
      code: 'RAZORPAY_NOT_CONFIGURED',
      error: 'Online payment gateway is not configured on the server.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { verified: false, error: 'Request payload is too large.' });
      return;
    }
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const razorpayOrderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
  const razorpayPaymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
  const razorpaySignature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';
  const rawExpected = Number(body.expectedAmountRupees);
  const expectedPaise = Math.round(rawExpected * 100);
  if (!Number.isFinite(rawExpected) || expectedPaise < MIN_ORDER_PAISE || expectedPaise > MAX_ORDER_PAISE) {
    sendJson(res, 400, { verified: false, error: 'Invalid expected order amount.' });
    return;
  }

  if (
    !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) ||
    !/^pay_[A-Za-z0-9]+$/.test(razorpayPaymentId) ||
    !/^[a-fA-F0-9]{64}$/.test(razorpaySignature)
  ) {
    sendJson(res, 400, { verified: false, error: 'Invalid payment verification details.' });
    return;
  }

  // 1. Constant-time HMAC-SHA256 signature verification
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (!safeEqualHex(expectedSignature, razorpaySignature)) {
    sendJson(res, 400, {
      verified: false,
      error: 'Payment signature could not be verified. Please contact Aziz&co. before paying again.',
    });
    return;
  }

  // 2. Double-check payment status, currency, order ID, and amount directly with Razorpay
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  try {
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}`, {
      method: 'GET',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { Authorization: authHeader },
    });

    const payment = (await rzpRes.json().catch(() => ({}))) as {
      id?: string;
      order_id?: string;
      status?: string;
      amount?: number;
      currency?: string;
      method?: string;
    };

    if (
      !rzpRes.ok ||
      payment.id !== razorpayPaymentId ||
      payment.order_id !== razorpayOrderId ||
      payment.currency !== 'INR' ||
      (payment.status !== 'captured' && payment.status !== 'authorized') ||
      typeof payment.amount !== 'number' ||
      payment.amount < expectedPaise
    ) {
      sendJson(res, 400, {
        verified: false,
        error: 'Payment is not yet completed with Razorpay. If money was deducted, please call +91 74161 88179.',
      });
      return;
    }

    sendJson(res, 200, {
      verified: true,
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      amountRupees: Math.round(payment.amount / 100),
      method: payment.method || 'online',
      status: payment.status,
    });
  } catch {
    sendJson(res, 502, {
      verified: false,
      error: 'Could not confirm payment status with Razorpay right now. Please contact +91 74161 88179.',
    });
  }
}
