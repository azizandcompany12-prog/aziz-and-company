import type { IncomingMessage, ServerResponse } from 'http';
import { applyRateLimitHeaders, checkRateLimit, getClientIp } from './_rateLimit';

interface ApiRequest extends IncomingMessage {
  method?: string;
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => ApiResponse;
}

const UPSTREAM_TIMEOUT_MS = 5_000;
const INSTANCE_CACHE_TTL_MS = 15_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 120;

const PUBLIC_STORE_SETTING_KEYS = new Set([
  'id',
  'notice_banner',
  'same_day_paused',
  'online_ordering_paused',
  'gst_enabled',
  'default_gst_rate',
  'discount_type',
  'discount_value',
  'offer_popup_enabled',
  'offer_popup_image',
  'offer_popup_title',
  'offer_popup_link_page',
  'offer_popup_updated_at',
  'reel_videos',
  'min_online_order',
  'delivery_radius_km',
  'shop_lat',
  'shop_lng',
  'reviews_display_count',
  'updated_at',
]);

type CatalogPayload = {
  ready: true;
  overrides: Record<string, unknown>;
  customProducts: unknown[];
  settingsRow: Record<string, unknown> | null;
  cachedAt: string;
};

let memoryCache: { expiresAt: number; payload: CatalogPayload } | null = null;
let inflightFetch: Promise<CatalogPayload | null> | null = null;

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

function getSupabasePublicConfig(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();
  if (!url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return null;
    }
  } catch {
    return null;
  }
  return { url, key };
}

function pickPublicStoreSettings(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(src)) {
    if (PUBLIC_STORE_SETTING_KEYS.has(k)) {
      safe[k] = v;
    }
  }
  return Object.keys(safe).length > 0 ? safe : null;
}

async function fetchSupabaseJson(url: string, key: string): Promise<{ ok: boolean; data: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, data: null };
    return { ok: true, data: await res.json() };
  } catch {
    return { ok: false, data: null };
  } finally {
    clearTimeout(timer);
  }
}

async function loadCatalogFromSupabase(cfg: { url: string; key: string }): Promise<CatalogPayload | null> {
  const [ovRes, cpRes, stRes] = await Promise.all([
    fetchSupabaseJson(`${cfg.url}/rest/v1/catalog_overrides?select=product_id,patch`, cfg.key),
    fetchSupabaseJson(
      `${cfg.url}/rest/v1/custom_products?select=id,data&order=created_at.desc`,
      cfg.key
    ),
    fetchSupabaseJson(`${cfg.url}/rest/v1/store_settings?select=*&id=eq.1&limit=1`, cfg.key),
  ]);

  if (!ovRes.ok && !cpRes.ok && !stRes.ok) {
    return null;
  }

  const overrides: Record<string, unknown> = {};
  if (ovRes.ok && Array.isArray(ovRes.data)) {
    for (const row of ovRes.data) {
      if (row && typeof row === 'object') {
        const rec = row as { product_id?: unknown; patch?: unknown };
        if (typeof rec.product_id === 'string' && rec.patch && typeof rec.patch === 'object') {
          overrides[rec.product_id] = rec.patch;
        }
      }
    }
  }

  const customProducts: unknown[] = [];
  if (cpRes.ok && Array.isArray(cpRes.data)) {
    for (const row of cpRes.data) {
      if (row && typeof row === 'object' && 'data' in row && (row as { data?: unknown }).data) {
        customProducts.push((row as { data: unknown }).data);
      }
    }
  }

  const settingsRow =
    stRes.ok && Array.isArray(stRes.data) && stRes.data.length > 0
      ? pickPublicStoreSettings(stRes.data[0])
      : null;

  return {
    ready: true,
    overrides,
    customProducts,
    settingsRow,
    cachedAt: new Date().toISOString(),
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.setHeader('Cache-Control', 'no-store');
    sendJson(res, 405, { ready: false, error: 'Method not allowed.' });
    return;
  }

  const rl = await checkRateLimit('catalog', getClientIp(req), RATE_MAX_REQUESTS, RATE_WINDOW_MS);
  applyRateLimitHeaders(res, rl);
  if (!rl.allowed) {
    res.setHeader('Cache-Control', 'no-store');
    sendJson(res, 429, { ready: false, error: 'Too many requests. Please slow down.' });
    return;
  }

  const cfg = getSupabasePublicConfig();
  if (!cfg) {
    res.setHeader('Cache-Control', 'no-store');
    sendJson(res, 503, { ready: false, error: 'Catalog cache unavailable.' });
    return;
  }

  const now = Date.now();
  if (memoryCache && memoryCache.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.setHeader('X-Aziz-Cache', 'HIT');
    sendJson(res, 200, memoryCache.payload);
    return;
  }

  if (!inflightFetch) {
    inflightFetch = loadCatalogFromSupabase(cfg).finally(() => {
      inflightFetch = null;
    });
  }

  const payload = await inflightFetch;
  if (!payload) {
    if (memoryCache) {
      // Serve stale copy rather than failing if Supabase blips briefly
      res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=120');
      res.setHeader('X-Aziz-Cache', 'STALE');
      sendJson(res, 200, memoryCache.payload);
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    sendJson(res, 502, { ready: false, error: 'Upstream catalog temporarily unavailable.' });
    return;
  }

  const serialized = JSON.stringify(payload);
  if (Buffer.byteLength(serialized, 'utf8') > 3_500_000) {
    res.setHeader('Cache-Control', 'no-store');
    sendJson(res, 503, { ready: false, error: 'Catalog payload exceeds edge cache limit.' });
    return;
  }

  memoryCache = { expiresAt: Date.now() + INSTANCE_CACHE_TTL_MS, payload };
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.setHeader('X-Aziz-Cache', 'MISS');
  sendJson(res, 200, payload);
}
