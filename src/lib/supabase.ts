import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Order, OrderStatus, Product, StoreSettings, WeddingQuoteRecord } from '../types';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() || '';

export const OWNER_EMAIL =
  ((import.meta.env.VITE_OWNER_EMAIL as string | undefined)?.trim() || 'azizandcompany12@gmail.com').toLowerCase();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function isOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

// DB row mappers (keep camelCase app models cleanly isolated from snake_case columns)
interface OrderRow {
  id: string;
  created_at: string;
  items: Order['items'];
  subtotal: number;
  delivery_fee: number;
  grand_total: number;
  delivery_mode: 'delivery' | 'pickup';
  customer_name: string;
  customer_phone: string;
  customer_address: string | null;
  area_label: string | null;
  pincode: string | null;
  delivery_slot: string;
  payment_method: Order['paymentMethod'];
  order_notes: string | null;
  status: OrderStatus;
  estimated_delivery: string;
}

export function orderToRow(order: Order): OrderRow {
  return {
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
}

export function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    createdAt: row.created_at,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    deliveryFee: Number(row.delivery_fee) || 0,
    grandTotal: Number(row.grand_total) || 0,
    deliveryMode: row.delivery_mode === 'pickup' ? 'pickup' : 'delivery',
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerAddress: row.customer_address || undefined,
    areaLabel: row.area_label || undefined,
    pincode: row.pincode || undefined,
    deliverySlot: row.delivery_slot,
    paymentMethod: row.payment_method,
    orderNotes: row.order_notes || undefined,
    status: row.status,
    estimatedDelivery: row.estimated_delivery,
  };
}

interface QuoteRow {
  id: string;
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

export function quoteToRow(q: WeddingQuoteRecord): QuoteRow {
  return {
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
}

export function rowToQuote(row: QuoteRow): WeddingQuoteRecord {
  return {
    id: row.id,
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
    attachedListPhoto: row.attached_list_photo || undefined,
    source: row.source || 'manual',
  };
}

export interface PublicStoreSettingsRow {
  id: number;
  notice_banner: string;
  same_day_paused: boolean;
  online_ordering_paused: boolean;
  updated_at: string;
}

export function rowToSettingsPatch(row: PublicStoreSettingsRow): Partial<StoreSettings> {
  return {
    noticeBanner: row.notice_banner || '',
    sameDayPaused: Boolean(row.same_day_paused),
    onlineOrderingPaused: Boolean(row.online_ordering_paused),
    updatedAt: row.updated_at,
  };
}

export async function fetchPublicCatalogState(): Promise<{
  overrides: Record<string, Partial<Product>>;
  customProducts: Product[];
  settingsPatch: Partial<StoreSettings> | null;
  ready: boolean;
}> {
  if (!supabase) {
    return { overrides: {}, customProducts: [], settingsPatch: null, ready: false };
  }
  const [ovRes, cpRes, stRes] = await Promise.all([
    supabase.from('catalog_overrides').select('product_id, patch'),
    supabase.from('custom_products').select('id, data').order('created_at', { ascending: false }),
    supabase.from('store_settings').select('id, notice_banner, same_day_paused, online_ordering_paused, updated_at').eq('id', 1).maybeSingle(),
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

  return { overrides, customProducts, settingsPatch, ready: true };
}
