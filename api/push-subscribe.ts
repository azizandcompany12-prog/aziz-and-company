import type { IncomingMessage, ServerResponse } from 'http';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MAX_BODY_BYTES = 8 * 1024;
const UPSTREAM_TIMEOUT_MS = 8_000;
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
    if (total > MAX_BODY_BYTES) throw new Error('PAYLOAD_TOO_LARGE');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function getSupabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const ownerEmail = (process.env.VITE_OWNER_EMAIL || 'azizandcompany12@gmail.com').trim().toLowerCase();
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  return { url, serviceRoleKey, ownerEmail, publicKey, privateKey };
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

// Strict push-service host allowlist to prevent SSRF via arbitrary endpoints
function isTrustedPushEndpoint(raw: string): boolean {
  if (!raw || raw.length < 20 || raw.length > 2000) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'fcm.googleapis.com' ||
      host === 'android.googleapis.com' ||
      host === 'updates.push.services.mozilla.com' ||
      host.endsWith('.push.services.mozilla.com') ||
      host === 'web.push.apple.com' ||
      host.endsWith('.push.apple.com') ||
      host === 'notify.windows.com' ||
      host.endsWith('.notify.windows.com')
    );
  } catch {
    return false;
  }
}

function isValidBase64Url(val: unknown, minLen: number, maxLen: number): val is string {
  return typeof val === 'string' && val.length >= minLen && val.length <= maxLen && /^[A-Za-z0-9_-]+=*$/.test(val);
}

async function verifyOwnerToken(
  req: ApiRequest,
  supabaseUrl: string,
  serviceRoleKey: string,
  ownerEmail: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || token.length < 20) {
    return { ok: false, status: 401, error: 'Owner sign-in required.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, status: 401, error: 'Session expired. Please sign in again.' };
    }
    const user = (await res.json()) as { email?: string; email_confirmed_at?: string | null };
    const email = String(user?.email || '').trim().toLowerCase();
    const confirmed = Boolean(user?.email_confirmed_at);
    if (!confirmed || email !== ownerEmail) {
      return { ok: false, status: 403, error: 'Only the store owner can manage push alerts.' };
    }
    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 502, error: 'Could not verify owner session.' };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!isAllowedOrigin(req)) {
    sendJson(res, 403, { ok: false, error: 'Forbidden origin' });
    return;
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    sendJson(res, 429, { ok: false, error: 'Too many requests' });
    return;
  }

  const { url, serviceRoleKey, ownerEmail, publicKey, privateKey } = getSupabaseServerConfig();
  const configured = Boolean(url && serviceRoleKey && publicKey && privateKey);

  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    let tableReady = false;
    let subscriptionCount = 0;
    let checkStatus: number | undefined;
    let checkError: string | undefined;
    let missingTable = false;
    let invalidKey = false;
    let permissionDenied = false;
    if (configured) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
      try {
        const chk = await fetch(
          `${url}/rest/v1/owner_push_subscriptions?select=endpoint&limit=25`,
          {
            method: 'GET',
            headers: buildSupabaseAdminHeaders(serviceRoleKey),
            signal: controller.signal,
          }
        );
        checkStatus = chk.status;
        if (chk.ok) {
          tableReady = true;
          const rows = (await chk.json().catch(() => [])) as unknown;
          subscriptionCount = Array.isArray(rows) ? rows.length : 0;
        } else {
          const rawErr = await chk.text().catch(() => '');
          let parsedMsg = rawErr;
          let parsedCode = '';
          try {
            const j = JSON.parse(rawErr) as { message?: string; code?: string; hint?: string };
            parsedMsg = String(j?.message || j?.hint || rawErr);
            parsedCode = String(j?.code || '');
          } catch {
            // keep plain text
          }
          const lower = `${parsedCode} ${parsedMsg}`.toLowerCase();
          if (
            chk.status === 404 ||
            parsedCode === 'PGRST205' ||
            parsedCode === '42P01' ||
            lower.includes('does not exist') ||
            lower.includes('could not find the table')
          ) {
            missingTable = true;
          } else if (parsedCode === '42501' || lower.includes('permission denied for table')) {
            permissionDenied = true;
          } else if (chk.status === 401 || lower.includes('invalid api key') || lower.includes('jwt')) {
            invalidKey = true;
          } else if (chk.status === 403) {
            permissionDenied = true;
          }
          checkError = `${parsedCode ? `[${parsedCode}] ` : ''}${parsedMsg}`
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 180);
        }
      } catch (err) {
        tableReady = false;
        checkStatus = 0;
        checkError = err instanceof Error ? err.message.slice(0, 140) : 'Could not reach Supabase.';
      } finally {
        clearTimeout(timer);
      }
    }
    sendJson(res, 200, {
      ok: true,
      configured,
      tableReady,
      subscriptionCount,
      missingTable,
      invalidKey,
      permissionDenied,
      checkStatus,
      checkError,
      publicKey: configured ? publicKey : '',
      missing: {
        vapid: !(publicKey && privateKey),
        supabaseServiceRole: !serviceRoleKey,
        supabaseUrl: !url,
      },
    });
    return;
  }

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'GET, POST, DELETE');
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  if (!configured) {
    sendJson(res, 503, {
      ok: false,
      error: 'Background push needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and SUPABASE_SERVICE_ROLE_KEY in Vercel.',
    });
    return;
  }

  const authCheck = await verifyOwnerToken(req, url, serviceRoleKey, ownerEmail);
  if (!authCheck.ok) {
    sendJson(res, authCheck.status, { ok: false, error: authCheck.error });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
    sendJson(res, code, { ok: false, error: 'Invalid request body.' });
    return;
  }

  if (req.method === 'DELETE') {
    const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
    if (!isTrustedPushEndpoint(endpoint)) {
      sendJson(res, 400, { ok: false, error: 'Invalid push endpoint.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
    try {
      const delRes = await fetch(
        `${url}/rest/v1/owner_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
        {
          method: 'DELETE',
          headers: buildSupabaseAdminHeaders(serviceRoleKey),
          signal: controller.signal,
        }
      );
      if (!delRes.ok) {
        sendJson(res, 502, { ok: false, error: 'Could not remove push subscription.' });
        return;
      }
      sendJson(res, 200, { ok: true });
    } catch {
      sendJson(res, 502, { ok: false, error: 'Database request failed.' });
    } finally {
      clearTimeout(timer);
    }
    return;
  }

  // POST: upsert subscription
  const sub = body.subscription as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined;
  const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint.trim() : '';
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 300);

  if (
    !isTrustedPushEndpoint(endpoint) ||
    !isValidBase64Url(p256dh, 20, 256) ||
    !isValidBase64Url(auth, 8, 128)
  ) {
    sendJson(res, 400, { ok: false, error: 'Invalid push subscription details.' });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const upsertRes = await fetch(`${url}/rest/v1/owner_push_subscriptions?on_conflict=endpoint`, {
      method: 'POST',
      headers: buildSupabaseAdminHeaders(serviceRoleKey, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify({
        endpoint,
        p256dh,
        auth,
        user_agent: userAgent || null,
      }),
      signal: controller.signal,
    });

    if (!upsertRes.ok) {
      const rawText = await upsertRes.text().catch(() => '');
      const errText = rawText.toLowerCase();
      if (errText.includes('does not exist') || errText.includes('could not find the table') || upsertRes.status === 404) {
        sendJson(res, 503, {
          ok: false,
          error: 'Table owner_push_subscriptions not found. Run Copy Push SQL in Supabase SQL Editor.',
        });
        return;
      }
      if (upsertRes.status === 401 || upsertRes.status === 403 || errText.includes('invalid api key') || errText.includes('permission denied')) {
        sendJson(res, 503, {
          ok: false,
          error: 'SUPABASE_SERVICE_ROLE_KEY in Vercel is invalid or lacks permission (use the secret/service_role key, not the anon/publishable key), then redeploy.',
        });
        return;
      }
      sendJson(res, 502, { ok: false, error: `Could not save push subscription (HTTP ${upsertRes.status}).` });
      return;
    }

    sendJson(res, 200, { ok: true });
  } catch {
    sendJson(res, 502, { ok: false, error: 'Database request failed.' });
  } finally {
    clearTimeout(timer);
  }
}
