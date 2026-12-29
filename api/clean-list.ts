import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MAX_BODY_BYTES = 16 * 1024;
const MAX_TEXT_CHARS = 1500;
const REQUEST_TIMEOUT_MS = 10_000;
const MODELS_DISCOVERY_TIMEOUT_MS = 4_000;

// Strict free-tier protection guards (stays safely under ~100 RPD free ceiling)
const MINUTE_WINDOW_MS = 60_000;
const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
const IP_MAX_PER_MIN = 6;
const IP_MAX_PER_DAY = 30;
const GLOBAL_MAX_PER_DAY = 80;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

const VALID_UNITS = new Set(['kg', 'g', 'L', 'ml', 'bag', 'tin', 'box', 'pack', 'jar', 'pcs']);

const SYSTEM_PROMPT =
  'You are a fast grocery list parser for Aziz&co., a Hyderabad kirana and dry-fruits store. Convert messy English, Hindi, Urdu, Telugu, or Hyderabadi grocery text into clean structured items. Do not invent items not present. Return ONLY valid JSON with no markdown.';

const USER_PROMPT_PREFIX = [
  'Parse this customer grocery list into clean items.',
  'Understand Indian/Hyderabadi terms: do=2, ek=1, teen=3, char=4, paanch=5, paw/1/4=250 g, adha/aadha/1/2=500 g, dedh=1.5, dhai=2.5, chawal=Rice, chini/shakkar=Sugar, tel=Cooking Oil, ghee=Ghee, kaju=Cashews, badam=Almonds, elaichi=Cardamom, zeera=Cumin, haldi=Turmeric, mirchi=Red Chilli, bori=bag, pkt=pack.',
  'Return ONLY a JSON object with:',
  '- typedText: string (one clean line per item, e.g. "Rice - 2 kg")',
  '- summary: string (short friendly sentence)',
  '- items: array of { name: string, quantity: number, unit: kg|g|L|ml|bag|tin|box|pack|jar|pcs, notes: string, uncertain: boolean }',
  '',
  'Customer text:',
].join('\n');

const ipMinuteBuckets = new Map<string, { count: number; resetAt: number }>();
const ipDayBuckets = new Map<string, { count: number; resetAt: number }>();
let globalDayBucket = { count: 0, resetAt: Date.now() + DAY_WINDOW_MS };
const responseCache = new Map<string, { expiresAt: number; payload: CleanListResponse }>();
let cachedTextModel = '';

interface CleanListItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  notes: string;
  uncertain: boolean;
  checked: boolean;
}

interface CleanListResponse {
  rawText: string;
  summary: string;
  items: CleanListItem[];
  cached?: boolean;
}

function getClientIp(req: ApiRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : '';
  return (first || req.socket?.remoteAddress || 'unknown').trim().slice(0, 64);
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

function checkRateLimits(ip: string): string | null {
  const now = Date.now();

  if (now > globalDayBucket.resetAt) {
    globalDayBucket = { count: 0, resetAt: now + DAY_WINDOW_MS };
  }
  if (globalDayBucket.count >= GLOBAL_MAX_PER_DAY) {
    return 'Daily smart cleanup limit reached to stay free — switched to offline cleanup.';
  }

  let minEntry = ipMinuteBuckets.get(ip);
  if (!minEntry || now > minEntry.resetAt) {
    if (ipMinuteBuckets.size > 5000) ipMinuteBuckets.clear();
    minEntry = { count: 0, resetAt: now + MINUTE_WINDOW_MS };
    ipMinuteBuckets.set(ip, minEntry);
  }
  if (minEntry.count >= IP_MAX_PER_MIN) {
    return 'Too many quick taps — wait a minute or use offline cleanup.';
  }

  let dayEntry = ipDayBuckets.get(ip);
  if (!dayEntry || now > dayEntry.resetAt) {
    if (ipDayBuckets.size > 5000) ipDayBuckets.clear();
    dayEntry = { count: 0, resetAt: now + DAY_WINDOW_MS };
    ipDayBuckets.set(ip, dayEntry);
  }
  if (dayEntry.count >= IP_MAX_PER_DAY) {
    return 'Daily smart cleanup limit reached on this device — using offline cleanup.';
  }

  minEntry.count += 1;
  dayEntry.count += 1;
  globalDayBucket.count += 1;
  return null;
}

function resolveGroqKey(): string {
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey) return groqKey;
  const grokKey = (process.env.GROK_API_KEY || '').trim();
  if (grokKey.startsWith('gsk_')) return grokKey;
  const xaiKey = (process.env.XAI_API_KEY || '').trim();
  if (xaiKey.startsWith('gsk_')) return xaiKey;
  return '';
}

function normalizeUnit(raw: unknown): string {
  const s = String(raw || '').trim().toLowerCase();
  if (VALID_UNITS.has(s)) return s;
  if (s === 'l' || s.startsWith('lit')) return 'L';
  if (s.startsWith('kg') || s.startsWith('kilo')) return 'kg';
  if (s === 'gm' || s === 'gms' || s.startsWith('gram')) return 'g';
  if (s === 'pkt' || s === 'pkts' || s.startsWith('packet')) return 'pack';
  if (s.startsWith('sack') || s === 'bori') return 'bag';
  if (s.startsWith('pc') || s.startsWith('piece') || s.startsWith('bottle') || s === 'nos') return 'pcs';
  return 'pcs';
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

function sanitizeLineText(val: string, maxLen: number): string {
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function normalizeCleanResponse(rawOutput: string): CleanListResponse | null {
  let parsed: {
    typedText?: unknown;
    summary?: unknown;
    items?: unknown[];
  };
  try {
    parsed = JSON.parse(extractJsonText(rawOutput));
  } catch {
    return null;
  }

  const now = Date.now();
  const items: CleanListItem[] = Array.isArray(parsed.items)
    ? parsed.items
        .slice(0, 60)
        .map((entry, idx) => {
          const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
          const name = sanitizeLineText(String(obj.name || ''), 120);
          if (!name) return null;
          const qtyRaw = Number(obj.quantity);
          const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.min(10000, qtyRaw) : 1;
          return {
            id: `smart-${now}-${idx}`,
            name,
            quantity,
            unit: normalizeUnit(obj.unit),
            notes: typeof obj.notes === 'string' ? sanitizeLineText(obj.notes, 120) : '',
            uncertain: Boolean(obj.uncertain),
            checked: true,
          };
        })
        .filter((x): x is CleanListItem => x !== null)
    : [];

  if (items.length === 0) return null;

  const fallbackText = items.map((it) => `${it.name} - ${it.quantity} ${it.unit}`).join('\n');
  const rawText =
    typeof parsed.typedText === 'string' && parsed.typedText.trim()
      ? sanitizeLineText(parsed.typedText, 3000)
      : fallbackText;
  const summary =
    typeof parsed.summary === 'string' && parsed.summary.trim()
      ? sanitizeLineText(parsed.summary, 200)
      : `Cleaned ${items.length} item${items.length === 1 ? '' : 's'} — check and tap Add to Cart.`;

  return { rawText, summary, items };
}

async function discoverGroqTextModels(apiKey: string): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODELS_DISCOVERY_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: { id?: string }[] };
    const ids = (data.data || [])
      .map((m) => String(m?.id || '').trim())
      .filter(Boolean)
      .filter(
        (id) =>
          !/whisper|audio|tts|speech|embed|guard|moderation|playai|orpheus|vision|compound/i.test(id)
      );

    ids.sort((a, b) => {
      const score = (id: string) => {
        const l = id.toLowerCase();
        let s = 0;
        if (l.includes('gpt-oss-20b')) s += 6;
        if (l.includes('qwen3.8')) s += 5;
        if (l.includes('mini') || l.includes('instant') || l.includes('20b')) s += 3;
        if (l.includes('120b')) s += 1;
        return s;
      };
      return score(b) - score(a);
    });
    return ids.slice(0, 3);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function callGroqText(apiKey: string, model: string, userText: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `${USER_PROMPT_PREFIX}\n${userText}` },
        ],
        max_completion_tokens: 700,
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
      signal: controller.signal,
    });
    const bodyText = await res.text();
    if (!res.ok) {
      return { ok: false, status: res.status, text: '', error: bodyText.slice(0, 240) };
    }
    const data = JSON.parse(bodyText) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = String(data?.choices?.[0]?.message?.content || '').trim();
    return { ok: Boolean(content), status: 200, text: content, error: '' };
  } catch (err) {
    return {
      ok: false,
      status: 504,
      text: '',
      error: err instanceof Error ? err.message : 'Request failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  if (!isAllowedOrigin(req)) {
    sendJson(res, 403, { error: 'Request origin is not allowed.' });
    return;
  }

  const groqKey = resolveGroqKey();
  if (!groqKey) {
    sendJson(res, 503, {
      fallback: true,
      error: 'Smart cleanup is not configured — using built-in offline parser.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'List text is too long. Keep it under 1,500 characters.' });
      return;
    }
    sendJson(res, 400, { error: 'Invalid request body.' });
    return;
  }

  const rawText = sanitizeLineText(String(body.rawText || ''), MAX_TEXT_CHARS);
  if (rawText.length < 3) {
    sendJson(res, 400, { error: 'Type or speak a few grocery items first.' });
    return;
  }

  // Zero-cost cache hit check BEFORE consuming rate limits
  const cacheKey = crypto
    .createHash('sha256')
    .update(rawText.toLowerCase().replace(/\s+/g, ' '))
    .digest('hex');
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    sendJson(res, 200, { ...cached.payload, cached: true });
    return;
  }

  const ip = getClientIp(req);
  const limitReason = checkRateLimits(ip);
  if (limitReason) {
    sendJson(res, 429, { fallback: true, error: limitReason });
    return;
  }

  const customModel = (process.env.GROQ_TEXT_MODEL || '').trim();
  const baseQueue = [customModel, cachedTextModel, 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'].filter(Boolean);
  const tried = new Set<string>();

  const tryModels = async (models: string[]) => {
    let lastStatus = 0;
    let shouldDiscover = false;
    for (const model of models) {
      if (tried.has(model)) continue;
      tried.add(model);
      const attempt = await callGroqText(groqKey, model, rawText);
      if (attempt.ok) {
        const normalized = normalizeCleanResponse(attempt.text);
        if (normalized) {
          cachedTextModel = model;
          return { normalized, status: 200, shouldDiscover: false };
        }
      }
      lastStatus = attempt.status;
      if (attempt.status === 400 || attempt.status === 404) {
        shouldDiscover = true;
        continue;
      }
      // Stop immediately on 429 / 401 / 403 / timeout to save quota
      break;
    }
    return { normalized: null, status: lastStatus, shouldDiscover };
  };

  let outcome = await tryModels(baseQueue);
  if (!outcome.normalized && outcome.shouldDiscover) {
    const discovered = await discoverGroqTextModels(groqKey);
    const extra = discovered.filter((m) => !tried.has(m));
    if (extra.length > 0) {
      outcome = await tryModels(extra);
    }
  }

  if (!outcome.normalized) {
    const statusCode = outcome.status === 429 ? 429 : 502;
    sendJson(res, statusCode, {
      fallback: true,
      error:
        outcome.status === 429
          ? 'Smart cleanup is busy (free limit reached) — switched to offline cleanup.'
          : 'Could not reach smart cleanup right now — switched to offline cleanup.',
    });
    return;
  }

  // Save in bounded cache
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload: outcome.normalized,
  });

  sendJson(res, 200, outcome.normalized);
}
