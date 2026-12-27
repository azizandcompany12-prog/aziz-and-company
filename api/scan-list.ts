import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const MAX_BODY_BYTES = 4 * 1024 * 1024; // 4 MB compressed photo payload cap
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 15;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const VALID_UNITS = new Set(['kg', 'g', 'L', 'ml', 'bag', 'tin', 'box', 'pack', 'jar', 'pcs']);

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
        const text = Buffer.concat(chunks).toString('utf8').trim();
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) return null;
  const base64 = match[2].replace(/\s+/g, '');
  if (!base64 || base64.length < 32) return null;
  return { mimeType, base64 };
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

interface GeminiScanItem {
  name?: string;
  quantity?: number;
  unit?: string;
  notes?: string;
  uncertain?: boolean;
}

interface GeminiScanOutput {
  typedText?: string;
  summary?: string;
  items?: GeminiScanItem[];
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

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    sendJson(res, 429, { error: 'Too many scans right now. Please wait a minute and try again.' });
    return;
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    sendJson(res, 503, {
      error: 'Smart slip reader is not set up on this server yet. You can use the Offline Reader or send the photo directly.',
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, { error: 'Photo is too large. Please take a smaller photo and try again.' });
      return;
    }
    sendJson(res, 400, { error: 'Could not read upload data.' });
    return;
  }

  const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
  const parsedImage = parseDataUrl(imageDataUrl);
  if (!parsedImage) {
    sendJson(res, 400, { error: 'Please upload a valid JPG, PNG, or WebP photo.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const prompt = [
    'Read this handwritten or printed Indian grocery slip / bill photo carefully.',
    'The handwriting may be messy or written in English, Hindi, Urdu, Telugu, or Romanized Hyderabadi kirana names (e.g., Kaju, Badam, Chana Dal, Tuwar Dal, Khash Kas, Gold Drop, Aashirvaad Atta, Zeera, Elaichi, Sugar, Chawal, Mirchi, Haldi, Oil, Ghee, etc.).',
    'Common Indian weights: 1/4 kg = 250 g, paw kilo = 250 g, 1/2 kg = 500 g, adha kilo = 500 g, 1 ltr = 1 L, pkt = pack, bori = bag.',
    'Return ONLY valid JSON matching the schema:',
    '- typedText: A clean, easy-to-read line-by-line typed copy of the full bill/slip (include prices/totals if written on the slip; keep each item on its own line like "Kaju - 500 g" or "Chana Dal - 2 kg").',
    '- summary: One short friendly plain-English sentence saying how many items were read and if any line is unclear.',
    '- items: Structured array of grocery items with name (clean English name, keep brand/variety if visible), quantity (number, default 1), unit (one of: kg, g, L, ml, bag, tin, box, pack, jar, pcs), notes (short note if price or extra detail is written, else ""), uncertain (true if handwriting was hard to read).',
    'If the image has no readable text at all, return empty typedText, empty items array, and explain briefly in summary.',
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'image',
          mime_type: parsedImage.mimeType,
          data: parsedImage.base64,
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
      system_instruction:
        'You are an accurate grocery slip transcriber for Aziz&co., a Hyderabad kirana and dry-fruits store. Never invent items not visible in the photo. Convert unclear handwriting cautiously and mark uncertain=true when unsure.',
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            typedText: { type: 'string' },
            summary: { type: 'string' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  quantity: { type: 'number' },
                  unit: { type: 'string' },
                  notes: { type: 'string' },
                  uncertain: { type: 'boolean' },
                },
                required: ['name', 'quantity', 'unit'],
              },
            },
          },
          required: ['typedText', 'summary', 'items'],
        },
      },
      store: false,
    });

    const rawOutput = (interaction.output_text || '').trim();
    if (!rawOutput) {
      sendJson(res, 502, {
        error: 'The reader returned an empty answer. Please try a clearer photo or use the Offline Reader.',
      });
      return;
    }

    let parsed: GeminiScanOutput;
    try {
      parsed = JSON.parse(rawOutput) as GeminiScanOutput;
    } catch {
      sendJson(res, 200, {
        rawText: rawOutput,
        summary: 'Typed text read from your photo — please check and edit if needed.',
        items: [],
      });
      return;
    }

    const now = Date.now();
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map((item, idx) => {
            const name = String(item?.name || '').trim().slice(0, 120);
            if (!name) return null;
            const qtyNum = Number(item?.quantity);
            const quantity = Number.isFinite(qtyNum) && qtyNum > 0 ? Math.min(10000, qtyNum) : 1;
            return {
              id: `ai-${now}-${idx}`,
              name,
              quantity,
              unit: normalizeUnit(item?.unit),
              notes: typeof item?.notes === 'string' ? item.notes.trim().slice(0, 120) : '',
              uncertain: Boolean(item?.uncertain),
              checked: true,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
      : [];

    const typedText = typeof parsed.typedText === 'string' ? parsed.typedText.trim() : '';
    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : items.length > 0
        ? `Read ${items.length} item${items.length === 1 ? '' : 's'} from your photo — check any unclear line.`
        : 'No clear grocery text was found in this photo.';

    sendJson(res, 200, {
      rawText: typedText,
      summary,
      items,
    });
  } catch (err) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 0;
    const message = err instanceof Error ? err.message : '';
    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
      sendJson(res, 429, {
        error: 'Smart reader is busy right now (quota limit). Please use the Offline Reader or send the photo directly.',
      });
      return;
    }
    if (status === 403 || status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      sendJson(res, 502, {
        error: 'Smart reader is temporarily unavailable. Please use the Offline Reader or send the photo directly.',
      });
      return;
    }
    console.error('[scan-list] Gemini error:', message);
    sendJson(res, 502, {
      error: 'Could not read the photo right now. Please retry, use the Offline Reader, or send the photo directly.',
    });
  }
}
