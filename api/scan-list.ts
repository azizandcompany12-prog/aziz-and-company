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
const PER_TRY_TIMEOUT_MS = 14_000;
const PROVIDER_DEADLINE_MS = 28_000;
const MODELS_DISCOVERY_TIMEOUT_MS = 4_500;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 15;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const cachedWorkingModel = new Map<string, string>();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_UNITS = new Set(['kg', 'g', 'L', 'ml', 'bag', 'tin', 'box', 'pack', 'jar', 'pcs']);

const SYSTEM_INSTRUCTION =
  'You are an accurate grocery slip transcriber for Aziz&co., a Hyderabad kirana and dry-fruits store. Never invent items not visible in the photo. Convert unclear handwriting cautiously and mark uncertain=true when unsure. Return ONLY valid JSON with no markdown fences.';

const SCAN_PROMPT = [
  'Read this handwritten or printed Indian grocery slip / bill photo carefully.',
  'The handwriting may be messy or written in English, Hindi, Urdu, Telugu, or Romanized Hyderabadi kirana names (e.g., Kaju, Badam, Chana Dal, Tuwar Dal, Khash Kas, Gold Drop, Aashirvaad Atta, Zeera, Elaichi, Sugar, Chawal, Mirchi, Haldi, Oil, Ghee, etc.).',
  'Common Indian weights: 1/4 kg = 250 g, paw kilo = 250 g, 1/2 kg = 500 g, adha kilo = 500 g, 1 ltr = 1 L, pkt = pack, bori = bag.',
  'Return ONLY a JSON object with these exact keys:',
  '- typedText: string — clean line-by-line typed copy of the full bill/slip (include prices/totals if written; keep each item on its own line like "Kaju - 500 g" or "Chana Dal - 2 kg").',
  '- summary: string — one short friendly plain-English sentence saying how many items were read and if any line is unclear.',
  '- items: array of objects { name: string, quantity: number, unit: one of kg|g|L|ml|bag|tin|box|pack|jar|pcs, notes: string, uncertain: boolean }.',
  'If the image has no readable text at all, return empty typedText, empty items array, and explain briefly in summary.',
].join('\n');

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

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string; dataUri: string } | null {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) return null;
  const base64 = match[2].replace(/\s+/g, '');
  if (!base64 || base64.length < 32) return null;
  return { mimeType, base64, dataUri: `data:${mimeType};base64,${base64}` };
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

interface ScanItemRaw {
  name?: string;
  quantity?: number;
  unit?: string;
  notes?: string;
  uncertain?: boolean;
}

interface ScanOutputRaw {
  typedText?: string;
  summary?: string;
  items?: ScanItemRaw[];
}

function buildNormalizedResponse(rawOutput: string) {
  let parsed: ScanOutputRaw;
  try {
    parsed = JSON.parse(extractJsonText(rawOutput)) as ScanOutputRaw;
  } catch {
    return {
      rawText: rawOutput.trim(),
      summary: 'Typed text read from your photo — please check and edit if needed.',
      items: [],
    };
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

  return { rawText: typedText, summary, items };
}

interface VisionProviderConfig {
  label: 'Groq' | 'Grok';
  endpoint: string;
  modelsEndpoint: string;
  apiKey: string;
  models: string[];
  keyPrefixValid: boolean;
}

async function discoverCandidateModels(
  modelsEndpoint: string,
  apiKey: string,
  label: 'Groq' | 'Grok'
): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODELS_DISCOVERY_TIMEOUT_MS);
  try {
    const res = await fetch(modelsEndpoint, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: { id?: string }[] };
    const ids = (data.data || [])
      .map((m) => String(m?.id || '').trim())
      .filter(Boolean);

    const filtered = ids.filter((id) => {
      const low = id.toLowerCase();
      if (/whisper|audio|tts|speech|embed|guard|imagine|video|moderation|playai|orpheus|compound/i.test(low)) {
        return false;
      }
      if (label === 'Groq') {
        return /vision|qwen3|llama-4|multimodal|vl/i.test(low);
      }
      return /grok-4|vision/i.test(low) && !/code-fast|imagine/i.test(low);
    });

    // Prefer non-reasoning/fast vision variants first
    filtered.sort((a, b) => {
      const score = (id: string) => {
        const l = id.toLowerCase();
        let s = 0;
        if (l.includes('vision')) s += 4;
        if (l.includes('qwen3.8')) s += 5;
        if (l.includes('grok-4.7')) s += 5;
        if (l.includes('grok-4.6')) s += 4;
        if (l.includes('grok-4.5')) s += 3;
        if (l.includes('non-reasoning') || l.includes('fast')) s += 2;
        if (l.includes('mini') || l.includes('lite')) s += 1;
        return s;
      };
      return score(b) - score(a);
    });

    return filtered.slice(0, 4);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function trySingleVisionCall(
  endpoint: string,
  apiKey: string,
  model: string,
  imageDataUri: string,
  timeoutMs: number
): Promise<{ text: string; status: number; errorText: string; retryNextModel: boolean }> {
  let useJsonMode = true;
  let useMaxCompletionTokens = true;
  let useTemperature = true;
  let lastStatus = 0;
  let lastError = '';

  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const payload: Record<string, unknown> = {
        model,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTION },
          {
            role: 'user',
            content: [
              { type: 'text', text: SCAN_PROMPT },
              {
                type: 'image_url',
                image_url: { url: imageDataUri },
              },
            ],
          },
        ],
      };
      if (useMaxCompletionTokens) payload.max_completion_tokens = 1800;
      else payload.max_tokens = 1800;
      if (useTemperature) payload.temperature = 0.1;
      if (useJsonMode) payload.response_format = { type: 'json_object' };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const bodyText = await res.text();
      if (!res.ok) {
        lastStatus = res.status;
        lastError = bodyText.slice(0, 320);

        if (res.status === 400) {
          if (useJsonMode && /response_format|json_object/i.test(bodyText)) {
            useJsonMode = false;
            continue;
          }
          if (useMaxCompletionTokens && /max_completion_tokens/i.test(bodyText)) {
            useMaxCompletionTokens = false;
            continue;
          }
          if (useTemperature && /temperature/i.test(bodyText)) {
            useTemperature = false;
            continue;
          }
          if (/model|deprecat|decommission|not found|does not exist|image_url|multimodal|vision|modality/i.test(bodyText)) {
            return { text: '', status: res.status, errorText: lastError, retryNextModel: true };
          }
        }

        if (res.status === 404) {
          return { text: '', status: res.status, errorText: lastError, retryNextModel: true };
        }

        return { text: '', status: res.status, errorText: lastError, retryNextModel: false };
      }

      const data = JSON.parse(bodyText) as {
        choices?: { message?: { content?: string | { text?: string }[] } }[];
      };
      const content = data?.choices?.[0]?.message?.content;
      const text =
        typeof content === 'string'
          ? content
          : Array.isArray(content)
          ? content.map((c) => c?.text || '').join('\n')
          : '';

      if (text.trim()) {
        return { text: text.trim(), status: 200, errorText: '', retryNextModel: false };
      }
      return { text: '', status: 502, errorText: 'Empty response content', retryNextModel: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      return { text: '', status: 504, errorText: msg, retryNextModel: false };
    } finally {
      clearTimeout(timer);
    }
  }

  return { text: '', status: lastStatus || 502, errorText: lastError, retryNextModel: true };
}

async function callOpenAiCompatibleVision(
  config: VisionProviderConfig,
  imageDataUri: string
): Promise<{ text: string; status: number; errorText: string }> {
  const deadline = Date.now() + PROVIDER_DEADLINE_MS;
  const tried = new Set<string>();
  const cached = cachedWorkingModel.get(config.label);
  const queue = cached ? [cached, ...config.models.filter((m) => m !== cached)] : [...config.models];

  let lastStatus = 0;
  let lastError = '';
  let sawModelMiss = false;

  const drainQueue = async (models: string[]) => {
    for (const model of models) {
      if (tried.has(model)) continue;
      const remaining = deadline - Date.now();
      if (remaining < 2500) break;
      tried.add(model);

      const attempt = await trySingleVisionCall(
        config.endpoint,
        config.apiKey,
        model,
        imageDataUri,
        Math.min(PER_TRY_TIMEOUT_MS, remaining)
      );
      if (attempt.text) {
        cachedWorkingModel.set(config.label, model);
        return attempt.text;
      }
      lastStatus = attempt.status;
      lastError = attempt.errorText;
      if (attempt.retryNextModel) {
        sawModelMiss = true;
        continue;
      }
      break;
    }
    return '';
  };

  const firstPass = await drainQueue(queue);
  if (firstPass) return { text: firstPass, status: 200, errorText: '' };

  // Dynamic model discovery fallback if hardcoded models were deprecated/unavailable
  if (sawModelMiss && deadline - Date.now() > 6000) {
    const discovered = await discoverCandidateModels(config.modelsEndpoint, config.apiKey, config.label);
    const extra = discovered.filter((m) => !tried.has(m));
    if (extra.length > 0) {
      const secondPass = await drainQueue(extra);
      if (secondPass) return { text: secondPass, status: 200, errorText: '' };
    }
  }

  return { text: '', status: lastStatus || 502, errorText: lastError };
}

function resolveGrokOrGroqConfig(): VisionProviderConfig | null {
  const grokKey = (process.env.GROK_API_KEY || '').trim();
  const xaiKey = (process.env.XAI_API_KEY || '').trim();
  const groqKey = (process.env.GROQ_API_KEY || '').trim();

  // Detect Groq key (starts with gsk_) regardless of which env var name was used
  const chosenGroqKey =
    groqKey ||
    (grokKey.startsWith('gsk_') ? grokKey : '') ||
    (xaiKey.startsWith('gsk_') ? xaiKey : '');
  if (chosenGroqKey) {
    const customModel = (process.env.GROQ_VISION_MODEL || '').trim();
    const defaults = ['qwen/qwen3.8-27b'];
    return {
      label: 'Groq',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      modelsEndpoint: 'https://api.groq.com/openai/v1/models',
      apiKey: chosenGroqKey,
      models: customModel ? [customModel, ...defaults] : defaults,
      keyPrefixValid: chosenGroqKey.startsWith('gsk_'),
    };
  }

  // Otherwise use xAI Grok key (XAI_API_KEY or GROK_API_KEY)
  const chosenXaiKey = xaiKey || grokKey;
  if (chosenXaiKey) {
    const customModel = (process.env.XAI_VISION_MODEL || '').trim();
    const defaults = [
      'grok-4.7',
      'grok-4.6',
      'grok-4.5',
      'grok-4.20-0309-non-reasoning',
      'grok-4',
    ];
    return {
      label: 'Grok',
      endpoint: 'https://api.x.ai/v1/chat/completions',
      modelsEndpoint: 'https://api.x.ai/v1/models',
      apiKey: chosenXaiKey,
      models: customModel ? [customModel, ...defaults] : defaults,
      keyPrefixValid: chosenXaiKey.startsWith('xai-'),
    };
  }

  return null;
}

function buildFriendlyProviderError(config: VisionProviderConfig, status: number, errorText: string): string {
  const low = errorText.toLowerCase();
  if (status === 402 || /credit|billing|balance|insufficient_quota|spending limit|exhausted/i.test(low)) {
    return `${config.label} API account has no available credits right now. Please add credits or billing in your ${config.label} dashboard.`;
  }
  if (status === 429) {
    return `Smart reader is busy right now (${config.label} rate limit). Please retry in a moment or use the Offline Reader.`;
  }
  if (status === 401 || status === 403) {
    const prefixHint = !config.keyPrefixValid
      ? config.label === 'Grok'
        ? ' xAI Grok keys normally start with "xai-" (Groq keys start with "gsk_").'
        : ' Groq keys normally start with "gsk_".'
      : '';
    return `${config.label} API key was rejected.${prefixHint} Please check the server key and redeploy.`;
  }
  if (status === 404 || /model|deprecat|decommission|not found/i.test(low)) {
    return `No active vision model was available for your ${config.label} key right now.`;
  }
  if (status === 504 || /abort|timeout/i.test(low)) {
    return `Smart reader timed out waiting for ${config.label}. Please retry or use the Offline Reader.`;
  }
  return `Could not read the photo with ${config.label} right now. Please retry, use the Offline Reader, or send the photo directly.`;
}

async function runGeminiVision(
  geminiKey: string,
  mimeType: string,
  base64: string
): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: geminiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const modelOrder = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;
  let lastError: unknown = null;

  for (const model of modelOrder) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64,
          },
          {
            type: 'text',
            text: SCAN_PROMPT,
          },
        ],
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'minimal',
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
      if (rawOutput) return rawOutput;
    } catch (err) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const message = err instanceof Error ? err.message : '';
      // Do not retry with second model on invalid key
      if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
        throw err;
      }
    }
  }

  if (lastError) throw lastError;
  return '';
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

  const grokConfig = resolveGrokOrGroqConfig();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!grokConfig && !geminiKey) {
    sendJson(res, 503, {
      error: 'Smart slip reader is not set up on this server yet. Use the Offline Reader or send the photo directly.',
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

  // 1) Preferred: Groq / xAI Grok vision API when configured
  if (grokConfig) {
    const result = await callOpenAiCompatibleVision(grokConfig, parsedImage.dataUri);
    if (result.text) {
      sendJson(res, 200, buildNormalizedResponse(result.text));
      return;
    }
    console.error(`[scan-list] ${grokConfig.label} vision failed:`, result.status, result.errorText);

    if (!geminiKey) {
      const httpStatus = result.status === 429 ? 429 : 502;
      sendJson(res, httpStatus, {
        error: buildFriendlyProviderError(grokConfig, result.status, result.errorText),
      });
      return;
    }
  }

  // 2) Fallback: Gemini vision API
  try {
    const rawOutput = await runGeminiVision(geminiKey, parsedImage.mimeType, parsedImage.base64);
    if (!rawOutput) {
      sendJson(res, 502, {
        error: 'The reader returned an empty answer. Please try a clearer photo or use the Offline Reader.',
      });
      return;
    }
    sendJson(res, 200, buildNormalizedResponse(rawOutput));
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
        error: 'Smart reader key was rejected. Please check the server key or use the Offline Reader.',
      });
      return;
    }
    console.error('[scan-list] Gemini error:', message);
    sendJson(res, 502, {
      error: 'Could not read the photo right now. Please retry, use the Offline Reader, or send the photo directly.',
    });
  }
}
