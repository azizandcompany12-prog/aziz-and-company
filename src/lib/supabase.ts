import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { CustomerProfile, Order, OrderStatus, Product, ReelVideoItem, StoreReview, StoreSettings, WeddingQuoteRecord } from '../types';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || '';

export const OWNER_EMAIL =
  ((import.meta.env.VITE_OWNER_EMAIL as string | undefined)?.trim() || 'azizandcompany12@gmail.com').toLowerCase();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const AUTH_STORAGE_KEY = 'az_supabase_auth_v1';
const AUTH_RETURN_PATH_KEY = 'az_auth_return_path_v1';

// Cache keys that can grow large (e.g. inline base64 photos) and may be evicted if localStorage hits quota
const EVICTABLE_CACHE_KEYS = [
  'az_quotes',
  'az_orders',
  'az_custom_products',
  'az_catalog_overrides',
  'az_store_reviews_v1',
  'az_seen_update_key',
];

const memoryAuthStore = new Map<string, string>();

const safeAuthStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined') {
        const stored = window.localStorage.getItem(key);
        if (stored !== null) {
          memoryAuthStore.set(key, stored);
          return stored;
        }
      }
    } catch {
      // ignore private mode / storage access restrictions
    }
    return memoryAuthStore.get(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    memoryAuthStore.set(key, value);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // If localStorage is full (common on mobile Safari/Chrome), evict bulky non-auth caches so login persists
      for (const cacheKey of EVICTABLE_CACHE_KEYS) {
        try {
          window.localStorage.removeItem(cacheKey);
          window.localStorage.setItem(key, value);
          return;
        } catch {
          // keep trying remaining evictable keys
        }
      }
    }
  },
  removeItem: (key: string): void => {
    memoryAuthStore.delete(key);
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

function readStoredAuthSession(): { user?: User | null; refresh_token?: string | null; access_token?: string | null } | null {
  const raw = safeAuthStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      user?: User | null;
      refresh_token?: string | null;
      access_token?: string | null;
      currentSession?: {
        user?: User | null;
        refresh_token?: string | null;
        access_token?: string | null;
      } | null;
    } | null;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.currentSession && typeof parsed.currentSession === 'object') {
      return parsed.currentSession;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function readStoredSupabaseUser(): User | null {
  const session = readStoredAuthSession();
  if (!session?.user?.id) return null;
  if (!session.refresh_token && !session.access_token) return null;
  return session.user;
}

export function hasStoredSupabaseRefreshToken(): boolean {
  const session = readStoredAuthSession();
  return Boolean(session?.refresh_token && typeof session.refresh_token === 'string');
}

const AUTH_RETURN_TTL_MS = 10 * 60 * 1000;

export function saveAuthReturnPath(path?: string): void {
  if (typeof window === 'undefined') return;
  const target = (path ?? `${window.location.pathname}${window.location.search}`).trim();
  if (!target.startsWith('/') || target.startsWith('//')) return;
  const payload = JSON.stringify({ path: target, ts: Date.now() });
  try {
    window.localStorage.setItem(AUTH_RETURN_PATH_KEY, payload);
  } catch {
    memoryAuthStore.set(AUTH_RETURN_PATH_KEY, payload);
  }
}

export function consumeAuthReturnPath(): string | null {
  let raw: string | null = memoryAuthStore.get(AUTH_RETURN_PATH_KEY) ?? null;
  memoryAuthStore.delete(AUTH_RETURN_PATH_KEY);
  try {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem(AUTH_RETURN_PATH_KEY);
      if (stored) raw = stored;
      window.localStorage.removeItem(AUTH_RETURN_PATH_KEY);
    }
  } catch {
    // ignore
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { path?: string; ts?: number };
    if (
      parsed &&
      typeof parsed.path === 'string' &&
      parsed.path.startsWith('/') &&
      !parsed.path.startsWith('//') &&
      typeof parsed.ts === 'number' &&
      Date.now() - parsed.ts <= AUTH_RETURN_TTL_MS
    ) {
      return parsed.path;
    }
  } catch {
    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  }
  return null;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: AUTH_STORAGE_KEY,
        storage: safeAuthStorage,
      },
    })
  : null;

export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

const SAFE_IMAGE_URL_RE = /^(data:image\/(jpeg|jpg|png|webp);base64,|https:\/\/|\/)/i;
const SAFE_RASTER_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,/i;

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  return SAFE_IMAGE_URL_RE.test(trimmed) ? trimmed : '';
}

function sanitizeDataImageUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  return SAFE_RASTER_DATA_URL_RE.test(trimmed) ? trimmed : undefined;
}

// DB row mappers (keep camelCase app models cleanly isolated from snake_case columns)
interface OrderRow {
  id: string;
  user_id?: string | null;
  created_at: string;
  items: Order['items'];
  subtotal: number;
  delivery_fee: number;
  grand_total: number;
  gst_enabled?: boolean | null;
  gst_amount?: number | null;
  gst_breakdown?: Order['gstBreakdown'] | null;
  discount_type?: 'none' | 'percent' | 'flat' | null;
  discount_value?: number | null;
  discount_amount?: number | null;
  discount_label?: string | null;
  delivery_mode: 'delivery' | 'pickup';
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  area_label: string | null;
  pincode: string | null;
  delivery_slot: string;
  payment_method: Order['paymentMethod'];
  payment_status?: Order['paymentStatus'] | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  order_notes: string | null;
  status: OrderStatus;
  estimated_delivery: string;
  cancelled_at?: string | null;
  cancelled_by?: 'customer' | 'owner' | null;
  cancellation_reason?: string | null;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
  delivery_distance_km?: number | null;
  delivery_map_url?: string | null;
}

const SAFE_MAPS_PIN_URL_RE = /^https:\/\/www\.google\.com\/maps(?:\?q=|\/)/i;

function sanitizeMapsPinUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  return SAFE_MAPS_PIN_URL_RE.test(trimmed) ? trimmed : undefined;
}

export function orderToRow(
  order: Order,
  includeBillingColumns = true,
  includeUserId = true,
  includePaymentColumns = true,
  includeLocationColumns = true
): OrderRow {
  const base: OrderRow = {
    id: order.id,
    created_at: order.createdAt,
    items: order.items,
    subtotal: Math.round(order.subtotal),
    delivery_fee: 0,
    grand_total: Math.round(order.grandTotal),
    delivery_mode: order.deliveryMode,
    customer_name: order.customerName.trim(),
    customer_phone: order.customerPhone.trim(),
    customer_address: order.customerAddress?.trim() || null,
    area_label: order.areaLabel?.trim() || null,
    pincode: order.pincode?.trim() || null,
    delivery_slot: order.deliverySlot,
    payment_method: order.paymentMethod,
    order_notes: order.orderNotes?.trim() || null,
    status: order.status,
    estimated_delivery: order.estimatedDelivery,
  };
  if (includeUserId && order.userId) {
    base.user_id = order.userId;
  }
  if (includeBillingColumns) {
    base.gst_enabled = order.gstEnabled ?? true;
    base.gst_amount = Math.round(order.gstAmount ?? 0);
    base.gst_breakdown = order.gstBreakdown ?? null;
    base.discount_type = order.discountType ?? 'none';
    base.discount_value = Number(order.discountValue ?? 0);
    base.discount_amount = Math.round(order.discountAmount ?? 0);
    base.discount_label = order.discountLabel ?? null;
  }
  if (includePaymentColumns) {
    base.payment_status = order.paymentStatus ?? (order.paymentMethod === 'cod' ? 'cod' : 'pending');
    base.razorpay_order_id = order.razorpayOrderId ?? null;
    base.razorpay_payment_id = order.razorpayPaymentId ?? null;
  }
  if (includeLocationColumns) {
    base.delivery_lat = typeof order.deliveryLat === 'number' && Number.isFinite(order.deliveryLat) ? order.deliveryLat : null;
    base.delivery_lng = typeof order.deliveryLng === 'number' && Number.isFinite(order.deliveryLng) ? order.deliveryLng : null;
    base.delivery_distance_km =
      typeof order.deliveryDistanceKm === 'number' && Number.isFinite(order.deliveryDistanceKm)
        ? Number(order.deliveryDistanceKm.toFixed(2))
        : null;
    base.delivery_map_url = sanitizeMapsPinUrl(order.deliveryMapUrl) ?? null;
  }
  return base;
}

export function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    userId: row.user_id || undefined,
    createdAt: row.created_at,
    items: Array.isArray(row.items)
      ? row.items.map((it) => ({
          ...it,
          product: it?.product
            ? {
                ...it.product,
                image: sanitizeImageUrl(it.product.image),
                backImage: it.product.backImage ? sanitizeImageUrl(it.product.backImage) : undefined,
                galleryImages: Array.isArray(it.product.galleryImages)
                  ? it.product.galleryImages.map(sanitizeImageUrl).filter(Boolean)
                  : undefined,
              }
            : it?.product,
        }))
      : [],
    subtotal: Number(row.subtotal) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    gstEnabled: typeof row.gst_enabled === 'boolean' ? row.gst_enabled : undefined,
    gstAmount: typeof row.gst_amount === 'number' ? Number(row.gst_amount) : undefined,
    gstBreakdown: row.gst_breakdown || undefined,
    discountType: row.discount_type || undefined,
    discountValue: typeof row.discount_value === 'number' ? Number(row.discount_value) : undefined,
    discountAmount: typeof row.discount_amount === 'number' ? Number(row.discount_amount) : undefined,
    discountLabel: row.discount_label || undefined,
    grandTotal: Number(row.grand_total) || 0,
    deliveryMode: row.delivery_mode === 'pickup' ? 'pickup' : 'delivery',
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address || undefined,
    areaLabel: row.area_label || undefined,
    pincode: row.pincode || undefined,
    deliverySlot: row.delivery_slot,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status || undefined,
    razorpayOrderId: row.razorpay_order_id || undefined,
    razorpayPaymentId: row.razorpay_payment_id || undefined,
    orderNotes: row.order_notes || undefined,
    status: row.status,
    estimatedDelivery: row.estimated_delivery,
    cancelledAt: row.cancelled_at || undefined,
    cancelledBy: row.cancelled_by || undefined,
    cancellationReason: row.cancellation_reason || undefined,
    deliveryLat: typeof row.delivery_lat === 'number' && Number.isFinite(row.delivery_lat) ? row.delivery_lat : undefined,
    deliveryLng: typeof row.delivery_lng === 'number' && Number.isFinite(row.delivery_lng) ? row.delivery_lng : undefined,
    deliveryDistanceKm:
      typeof row.delivery_distance_km === 'number' && Number.isFinite(row.delivery_distance_km)
        ? row.delivery_distance_km
        : undefined,
    deliveryMapUrl: sanitizeMapsPinUrl(row.delivery_map_url),
  };
}

interface QuoteRow {
  id: string;
  user_id?: string | null;
  created_at: string;
  full_name: string;
  phone_number: string;
  event_date: string | null;
  guest_count: number;
  menu_type: string;
  delivery_location: string | null;
  custom_grocery_list: string;
  urgent_dispatch: boolean;
  status: WeddingQuoteRecord['status'];
  estimated_cost: number;
  attached_list_photo: string | null;
  source: 'manual' | 'scanned-photo' | null;
}

export function quoteToRow(q: WeddingQuoteRecord, includeUserId = true): QuoteRow {
  const row: QuoteRow = {
    id: q.id,
    created_at: q.createdAt,
    full_name: q.fullName.trim(),
    phone_number: q.phoneNumber.trim(),
    event_date: q.eventDate || null,
    guest_count: Math.max(1, Math.round(q.guestCount || 100)),
    menu_type: q.menuType,
    delivery_location: q.deliveryLocation || null,
    custom_grocery_list: q.customGroceryList,
    urgent_dispatch: Boolean(q.urgentDispatch),
    status: q.status,
    estimated_cost: Math.max(0, Math.round(q.estimatedCost || 0)),
    attached_list_photo: q.attachedListPhoto || null,
    source: q.source || 'manual',
  };
  if (includeUserId && q.userId) {
    row.user_id = q.userId;
  }
  return row;
}

export function rowToQuote(row: QuoteRow): WeddingQuoteRecord {
  return {
    id: row.id,
    userId: row.user_id || undefined,
    createdAt: row.created_at,
    fullName: row.full_name,
    phoneNumber: row.phone_number,
    eventDate: row.event_date || '',
    guestCount: Number(row.guest_count) || 100,
    menuType: row.menu_type,
    deliveryLocation: row.delivery_location || '',
    customGroceryList: row.custom_grocery_list,
    urgentDispatch: Boolean(row.urgent_dispatch),
    status: row.status,
    estimatedCost: Number(row.estimated_cost) || 0,
    attachedListPhoto: sanitizeDataImageUrl(row.attached_list_photo),
    source: row.source || 'manual',
  };
}

export interface PublicStoreSettingsRow {
  id: number;
  notice_banner: string;
  same_day_paused: boolean;
  online_ordering_paused: boolean;
  gst_enabled?: boolean | null;
  default_gst_rate?: number | null;
  discount_type?: 'none' | 'percent' | 'flat' | null;
  discount_value?: number | null;
  offer_popup_enabled?: boolean | null;
  offer_popup_image?: string | null;
  offer_popup_title?: string | null;
  offer_popup_link_page?: 'none' | 'daily' | 'functions' | 'budget' | 'quote' | null;
  offer_popup_updated_at?: string | null;
  reel_videos?: unknown;
  min_online_order?: number | null;
  delivery_radius_km?: number | null;
  shop_lat?: number | null;
  shop_lng?: number | null;
  reviews_display_count?: number | null;
  updated_at: string;
}

export function sanitizeVideoUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:video\/(mp4|webm|quicktime);base64,/i.test(trimmed)) return trimmed;
  return '';
}

function sanitizeReelVideos(raw: unknown): ReelVideoItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ReelVideoItem[] = [];
  for (let i = 0; i < raw.length && out.length < 3; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const url = sanitizeVideoUrl(item.url);
    if (!url) continue;
    out.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `reel-${i + 1}`,
      url,
      caption: typeof item.caption === 'string' ? item.caption.trim().slice(0, 80) : '',
      posterUrl: typeof item.posterUrl === 'string' ? sanitizeImageUrl(item.posterUrl) : '',
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : undefined,
    });
  }
  return out;
}

export async function uploadStoreReelVideo(
  file: File,
  slotIndex: number
): Promise<{ url?: string; errorMessage?: string }> {
  if (!supabase) {
    return {
      errorMessage: 'Video file upload needs cloud storage. You can also paste an Instagram Reel or MP4 link below.',
    };
  }
  const allowed = ['video/mp4', 'video/webm', 'video/quicktime'];
  if (!allowed.includes(file.type)) {
    return { errorMessage: 'Please choose an MP4, WebM, or MOV video file.' };
  }
  const maxBytes = 50 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { errorMessage: 'Video must be 50 MB or smaller.' };
  }
  const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
  const filePath = `reel-slot-${slotIndex + 1}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('store-reels')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (error) {
    return {
      errorMessage:
        error.message?.toLowerCase().includes('bucket')
          ? 'Run the latest Supabase SQL update to create the store-reels bucket, or paste an Instagram Reel / MP4 link.'
          : error.message || 'Could not upload video right now.',
    };
  }

  const { data } = supabase.storage.from('store-reels').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    return { errorMessage: 'Uploaded, but could not get public video link.' };
  }
  return { url: data.publicUrl };
}

/**
 * Uploads a compressed JPEG/PNG/WebP image blob directly to the public `store-reels`
 * Supabase Storage bucket and returns a lightweight CDN URL (instant loads, no base64 bloat).
 */
export async function uploadStoreImageBlob(
  blob: Blob,
  folder: 'products' | 'offers',
  nameHint = 'item'
): Promise<{ url?: string; errorMessage?: string; bucketMissing?: boolean }> {
  if (!supabase) {
    return { errorMessage: 'Cloud storage not configured.', bucketMissing: true };
  }
  const safeName = nameHint
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'photo';
  const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${folder}/${safeName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;

  const { error } = await supabase.storage
    .from('store-reels')
    .upload(filePath, blob, {
      cacheControl: '31536000',
      upsert: true,
      contentType: blob.type || 'image/jpeg',
    });

  if (error) {
    const msg = error.message || '';
    const bucketMissing = /bucket|not found/i.test(msg);
    return { errorMessage: msg || 'Storage upload failed.', bucketMissing };
  }

  const { data } = supabase.storage.from('store-reels').getPublicUrl(filePath);
  if (!data?.publicUrl) {
    return { errorMessage: 'Uploaded image, but could not read public URL.' };
  }
  return { url: data.publicUrl };
}

export function rowToSettingsPatch(row: PublicStoreSettingsRow): Partial<StoreSettings> {
  const patch: Partial<StoreSettings> = {
    noticeBanner: row.notice_banner || '',
    sameDayPaused: Boolean(row.same_day_paused),
    onlineOrderingPaused: Boolean(row.online_ordering_paused),
    updatedAt: row.updated_at,
  };
  if (typeof row.gst_enabled === 'boolean') patch.gstEnabled = row.gst_enabled;
  if (typeof row.default_gst_rate === 'number') patch.defaultGstRate = row.default_gst_rate;
  if (row.discount_type === 'none' || row.discount_type === 'percent' || row.discount_type === 'flat') {
    patch.discountType = row.discount_type;
  }
  if (typeof row.discount_value === 'number') patch.discountValue = row.discount_value;
  if (typeof row.offer_popup_enabled === 'boolean') patch.offerPopupEnabled = row.offer_popup_enabled;
  if (typeof row.offer_popup_image === 'string') {
    patch.offerPopupImage = sanitizeImageUrl(row.offer_popup_image);
  }
  if (typeof row.offer_popup_title === 'string') patch.offerPopupTitle = row.offer_popup_title;
  if (
    row.offer_popup_link_page === 'none' ||
    row.offer_popup_link_page === 'daily' ||
    row.offer_popup_link_page === 'functions' ||
    row.offer_popup_link_page === 'budget' ||
    row.offer_popup_link_page === 'quote'
  ) {
    patch.offerPopupLinkPage = row.offer_popup_link_page;
  }
  if (typeof row.offer_popup_updated_at === 'string') {
    patch.offerPopupUpdatedAt = row.offer_popup_updated_at;
  }
  if (Array.isArray(row.reel_videos)) {
    patch.reelVideos = sanitizeReelVideos(row.reel_videos);
  }
  if (typeof row.min_online_order === 'number' && Number.isFinite(row.min_online_order)) {
    patch.minOnlineOrder = Math.max(0, Math.round(row.min_online_order));
  }
  if (typeof row.delivery_radius_km === 'number' && Number.isFinite(row.delivery_radius_km)) {
    patch.deliveryRadiusKm = Math.max(0.5, Math.min(50, Number(row.delivery_radius_km)));
  }
  if (typeof row.shop_lat === 'number' && Number.isFinite(row.shop_lat)) {
    patch.shopLat = row.shop_lat;
  }
  if (typeof row.shop_lng === 'number' && Number.isFinite(row.shop_lng)) {
    patch.shopLng = row.shop_lng;
  }
  if (typeof row.reviews_display_count === 'number' && Number.isFinite(row.reviews_display_count)) {
    patch.reviewsDisplayCount = Math.max(1, Math.min(50, Math.round(row.reviews_display_count)));
  }
  return patch;
}

const CATALOG_CACHE_KEY = 'az_public_catalog_v1';
const CATALOG_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

type PublicCatalogState = {
  overrides: Record<string, Partial<Product>>;
  customProducts: Product[];
  settingsPatch: Partial<StoreSettings> | null;
  ready: boolean;
};

let memoryCatalogCache: { ts: number; data: PublicCatalogState } | null = null;
let inflightCatalogPromise: Promise<PublicCatalogState> | null = null;

export function clearPublicCatalogCache(): void {
  memoryCatalogCache = null;
  try {
    sessionStorage.removeItem(CATALOG_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

function readCatalogCache(): PublicCatalogState | null {
  const now = Date.now();
  if (memoryCatalogCache && now - memoryCatalogCache.ts < CATALOG_CACHE_TTL_MS) {
    return memoryCatalogCache.data;
  }
  try {
    const raw = sessionStorage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; data?: PublicCatalogState };
    if (
      parsed &&
      typeof parsed.ts === 'number' &&
      now - parsed.ts < CATALOG_CACHE_TTL_MS &&
      parsed.data?.ready
    ) {
      memoryCatalogCache = { ts: parsed.ts, data: parsed.data };
      return parsed.data;
    }
  } catch {
    // ignore malformed cache
  }
  return null;
}

function writeCatalogCache(data: PublicCatalogState): void {
  if (!data.ready) return;
  const entry = { ts: Date.now(), data };
  memoryCatalogCache = entry;
  try {
    sessionStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // ignore quota errors
  }
}

export async function fetchPublicCatalogState(options?: {
  forceRefresh?: boolean;
}): Promise<PublicCatalogState> {
  if (!supabase) {
    return { overrides: {}, customProducts: [], settingsPatch: null, ready: false };
  }

  if (!options?.forceRefresh) {
    const cached = readCatalogCache();
    if (cached) return cached;
    if (inflightCatalogPromise) return inflightCatalogPromise;
  }

  const run = async (): Promise<PublicCatalogState> => {
    // Prefer the edge-cached /api/catalog endpoint on normal loads to absorb traffic spikes cleanly
    if (!options?.forceRefresh && typeof window !== 'undefined') {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch('/api/catalog', {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (res.ok) {
          const payload = (await res.json()) as {
            ready?: boolean;
            overrides?: Record<string, Partial<Product>>;
            customProducts?: Product[];
            settingsRow?: PublicStoreSettingsRow | null;
          };
          if (payload?.ready) {
            const result: PublicCatalogState = {
              overrides: payload.overrides && typeof payload.overrides === 'object' ? payload.overrides : {},
              customProducts: Array.isArray(payload.customProducts) ? payload.customProducts : [],
              settingsPatch: payload.settingsRow ? rowToSettingsPatch(payload.settingsRow) : null,
              ready: true,
            };
            writeCatalogCache(result);
            return result;
          }
        }
      } catch {
        // Circuit breaker fallback: query Supabase directly below
      } finally {
        window.clearTimeout(timer);
      }
    }

    const [ovRes, cpRes, stRes] = await Promise.all([
      supabase!.from('catalog_overrides').select('product_id, patch'),
      supabase!.from('custom_products').select('id, data').order('created_at', { ascending: false }),
      supabase!.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (ovRes.error && cpRes.error && stRes.error) {
      return { overrides: {}, customProducts: [], settingsPatch: null, ready: false };
    }

    const overrides: Record<string, Partial<Product>> = {};
    if (!ovRes.error && Array.isArray(ovRes.data)) {
      for (const row of ovRes.data) {
        if (row && typeof row.product_id === 'string' && row.patch) {
          overrides[row.product_id] = row.patch as Partial<Product>;
        }
      }
    }

    const customProducts: Product[] = [];
    if (!cpRes.error && Array.isArray(cpRes.data)) {
      for (const row of cpRes.data) {
        if (row && row.data) {
          customProducts.push(row.data as Product);
        }
      }
    }

    const settingsPatch =
      !stRes.error && stRes.data ? rowToSettingsPatch(stRes.data as PublicStoreSettingsRow) : null;

    const result: PublicCatalogState = { overrides, customProducts, settingsPatch, ready: true };
    writeCatalogCache(result);
    return result;
  };

  inflightCatalogPromise = run().finally(() => {
    inflightCatalogPromise = null;
  });
  return inflightCatalogPromise;
}

interface CustomerProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  delivery_location: string | null;
  wishlist: string[] | null;
  updated_at?: string | null;
}

function rowToCustomerProfile(row: CustomerProfileRow): CustomerProfile {
  return {
    id: row.id,
    email: row.email || '',
    fullName: row.full_name || '',
    phone: row.phone || '',
    address: row.address || '',
    deliveryLocation: row.delivery_location || '',
    wishlist: Array.isArray(row.wishlist)
      ? row.wishlist.filter((id): id is string => typeof id === 'string')
      : [],
    updatedAt: row.updated_at || undefined,
  };
}

export async function fetchCustomerAccountData(userId: string): Promise<{
  profile: CustomerProfile | null;
  orders: Order[];
  quotes: WeddingQuoteRecord[];
  syncReady: boolean;
}> {
  if (!supabase || !userId) {
    return { profile: null, orders: [], quotes: [], syncReady: false };
  }

  const [profRes, ordRes, qtRes] = await Promise.all([
    supabase.from('customer_profiles').select('*').eq('id', userId).maybeSingle(),
    supabase
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('quotes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
  ]);

  const syncReady = !profRes.error && !ordRes.error && !qtRes.error;
  const profile =
    !profRes.error && profRes.data
      ? rowToCustomerProfile(profRes.data as CustomerProfileRow)
      : null;
  const orders =
    !ordRes.error && Array.isArray(ordRes.data)
      ? ordRes.data.map((r) => rowToOrder(r as OrderRow))
      : [];
  const quotes =
    !qtRes.error && Array.isArray(qtRes.data)
      ? qtRes.data.map((r) => rowToQuote(r as QuoteRow))
      : [];

  return { profile, orders, quotes, syncReady };
}

export async function upsertCustomerProfile(
  profile: CustomerProfile
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!supabase) return { ok: false, errorMessage: 'Cloud accounts are not configured.' };
  const { error } = await supabase.from('customer_profiles').upsert({
    id: profile.id,
    email: profile.email.trim().toLowerCase() || null,
    full_name: profile.fullName.trim(),
    phone: profile.phone.trim(),
    address: profile.address.trim(),
    delivery_location: profile.deliveryLocation.trim(),
    wishlist: Array.isArray(profile.wishlist) ? profile.wishlist : [],
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

export async function cancelCustomerOrderInCloud(
  orderId: string,
  customerPhone: string,
  reason = ''
): Promise<{
  ok: boolean;
  reason?: 'expired' | 'started' | 'not_found' | 'missing_rpc' | 'error';
  errorMessage?: string;
}> {
  if (!supabase) {
    return { ok: true };
  }
  const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
  const cleanReason = reason.trim().slice(0, 240);

  let { data, error } = await supabase.rpc('cancel_customer_order', {
    p_order_id: orderId,
    p_order_phone: cleanPhone,
    p_reason: cleanReason,
  });

  // Fallback for older DB schema where cancel_customer_order only takes 2 args
  if (error) {
    const errText = (error.message || '').toLowerCase();
    if (error.code === 'PGRST202' || errText.includes('p_reason') || errText.includes('could not find the function')) {
      const retry = await supabase.rpc('cancel_customer_order', {
        p_order_id: orderId,
        p_order_phone: cleanPhone,
      });
      data = retry.data;
      error = retry.error;
    }
  }

  if (error) {
    const msg = (error.message || '').toLowerCase();
    const isMissingRpc =
      msg.includes('could not find the function') ||
      msg.includes('does not exist') ||
      error.code === 'PGRST202' ||
      error.code === '42883';
    return {
      ok: false,
      reason: isMissingRpc ? 'missing_rpc' : 'error',
      errorMessage: error.message,
    };
  }

  const result = data as { ok?: boolean; reason?: string } | null;
  if (result?.ok) {
    return { ok: true };
  }
  if (result?.reason === 'expired') {
    return {
      ok: false,
      reason: 'expired',
      errorMessage: 'The 15-minute cancellation window has ended. Please call +91 74161 88179.',
    };
  }
  if (result?.reason === 'started') {
    return {
      ok: false,
      reason: 'started',
      errorMessage: 'Your order is already being packed and cannot be cancelled online.',
    };
  }
  return {
    ok: false,
    reason: 'not_found',
    errorMessage: 'Could not verify this order for cancellation. Please call +91 74161 88179.',
  };
}

interface StoreReviewRow {
  id: string;
  author_name: string;
  area: string | null;
  rating: number;
  order_type: StoreReview['orderType'];
  comment: string;
  created_at: string;
}

export async function fetchStoreReviews(): Promise<{ reviews: StoreReview[]; ready: boolean }> {
  if (!supabase) return { reviews: [], ready: false };
  const { data, error } = await supabase
    .from('store_reviews')
    .select('id, author_name, area, rating, order_type, comment, created_at')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !Array.isArray(data)) {
    return { reviews: [], ready: false };
  }

  const reviews: StoreReview[] = data.map((r) => {
    const row = r as StoreReviewRow;
    return {
      id: row.id,
      authorName: row.author_name,
      area: row.area || undefined,
      rating: Math.max(1, Math.min(5, Math.round(Number(row.rating) || 5))),
      orderType: row.order_type || 'Daily Kirana',
      comment: row.comment,
      createdAt: row.created_at,
      isStarter: false,
    };
  });
  return { reviews, ready: true };
}

export async function submitStoreReview(
  review: Omit<StoreReview, 'isStarter'>
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!supabase) return { ok: true };
  const { error } = await supabase.from('store_reviews').insert({
    id: review.id,
    author_name: review.authorName.trim().slice(0, 60),
    area: review.area?.trim().slice(0, 60) || null,
    rating: Math.max(1, Math.min(5, Math.round(review.rating))),
    order_type: review.orderType,
    comment: review.comment.trim().slice(0, 600),
    created_at: review.createdAt,
  });
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

export async function deleteStoreReviewInCloud(
  reviewId: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!supabase) return { ok: true };
  const { error } = await supabase.from('store_reviews').delete().eq('id', reviewId);
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

export async function updateStoreReviewInCloud(
  review: Omit<StoreReview, 'isStarter'>
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (!supabase) return { ok: true };
  const { error } = await supabase.from('store_reviews').upsert({
    id: review.id,
    author_name: review.authorName.trim().slice(0, 60),
    area: review.area?.trim().slice(0, 60) || null,
    rating: Math.max(1, Math.min(5, Math.round(review.rating))),
    order_type: review.orderType,
    comment: review.comment.trim().slice(0, 600),
    created_at: review.createdAt,
  });
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

