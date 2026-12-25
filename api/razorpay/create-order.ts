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
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    req.on('end', () => {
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
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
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
  } catch {
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const rawAmount = Number(body.amountRupees);
  if (!Number.isFinite(rawAmount) || rawAmount < MIN_ORDER_RUPEES || rawAmount > MAX_ORDER_RUPEES) {
    sendJson(res, 400, {
      error: `Order amount must be between ₹${MIN_ORDER_RUPEES.toLocaleString('en-IN')} and ₹${MAX_ORDER_RUPEES.toLocaleString('en-IN')}.`,
    });
    return;
  }

  const amountPaise = Math.round(rawAmount * 100);
  const receipt = cleanText(body.receipt, 40) || `AZ-${Date.now()}`;
  const customerName = cleanText(body.customerName, 80);
  const customerPhone = cleanText(body.customerPhone, 20);
  const preference = cleanText(body.preference, 30);

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  try {
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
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

    sendJson(res, 200, {
      orderId: data.id,
      amount: data.amount ?? amountPaise,
      currency: data.currency ?? 'INR',
      keyId,
    });
  } catch {
    sendJson(res, 502, {
      error: 'Unable to reach Razorpay payment servers right now. Please try again or choose Cash on Delivery.',
    });
  }
}
