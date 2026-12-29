import { CartItem, Order, Product, StoreSettings } from '../types';

export const SHOP_INFO = {
  name: 'Aziz&co.',
  tradeName: 'Aziz&co.',
  address: '19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad',
  registeredAddress:
    'Ground Floor, 19-3-543/1/14, Akbar Function Hall, Almas X Road Jahanuma, Near Hyderabad Food Court, Shamsher Gunj, Hyderabad, Telangana - 500053',
  phones: ['+91 74161 88179'],
  aiOrderPhone: (import.meta.env.VITE_AI_ORDER_PHONE || '').trim() || '+91 74161 88179',
  aiOrderPhoneTel: ((import.meta.env.VITE_AI_ORDER_PHONE || '').trim() || '+917416188179').replace(/[^+\d]/g, ''),
  whatsappNumber: ((import.meta.env.VITE_WHATSAPP_NUMBER || '').trim() || '917416188179').replace(/\D/g, ''),
  whatsappUrl: `https://wa.me/${((import.meta.env.VITE_WHATSAPP_NUMBER || '').trim() || '917416188179').replace(/\D/g, '')}?text=${encodeURIComponent('Assalamu Alaikum Aziz&co., I would like to order groceries.')}`,
  instagramHandle: 'azizco.store',
  instagramUrl: (import.meta.env.VITE_INSTAGRAM_URL || '').trim() || 'https://www.instagram.com/azizco.store/',
  email: 'azizandcompany12@gmail.com',
  hours: 'Open daily 7:00 AM – 10:00 PM',
  deliveryTime: 'Same-day delivery',
  minOnlineOrder: 2000,
  gstin: '36ALOPU8967D2Z8',
  fssai: '23626034002316',
  fssaiImage: '/assets/aistudio/IMG-20261222-WA0118_1dbef67f.jpg',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Aziz+%26+Co.+Kirana+%26+Dry+Fruits%2C+Almas+X+Road%2C+Akbar+Function+Hall%2C+Jahanuma+Road%2C+Shamsher+Gunj%2C+Hyderabad%2C+Telangana+500053',
  imageDisclaimer:
    'Images are for reference only. Product appearance may vary slightly. Quality assured.',
};

export interface VerifiedZone {
  pincode: string;
  area: string;
  note: string;
}

/**
 * Curated Hyderabad pincodes within the strict 5 km delivery zone
 * around 19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad.
 */
export const VERIFIED_FIVE_KM_ZONES: VerifiedZone[] = [
  { pincode: '500053', area: 'Alinagar, Jahanuma Rd', note: 'Shop location · Free delivery' },
  { pincode: '500053', area: 'Falaknuma', note: 'Within 5 km · Free delivery' },
  { pincode: '500065', area: 'Shah Ali Banda', note: 'Within 5 km · Free delivery' },
  { pincode: '500005', area: 'Chandrayangutta', note: 'Within 5 km · Free delivery' },
  { pincode: '500064', area: 'Bahadurpura', note: 'Within 5 km · Free delivery' },
  { pincode: '500002', area: 'Charminar', note: 'Within 5 km · Free delivery' },
  { pincode: '500023', area: 'Yakutpura / Dabirpura', note: 'Within 5 km · Free delivery' },
  { pincode: '500052', area: 'Rajendranagar / Kishanbagh', note: 'Edge of 5 km · Confirm landmark' },
];

export const VERIFIED_PINCODES = new Set(VERIFIED_FIVE_KM_ZONES.map((z) => z.pincode));

// Approximate center for Jahanuma / Alinagar, Old City Hyderabad.
// Owner should tap "Use Current Location as Shop Pin" once inside Alerts & Settings to lock exact shop GPS coordinates.
export const DEFAULT_SHOP_COORDS = {
  lat: 17.3438,
  lng: 78.4648,
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  ownerPin: '1984',
  noticeBanner: '',
  sameDayPaused: false,
  onlineOrderingPaused: false,
  gstEnabled: true,
  defaultGstRate: 5,
  discountType: 'none',
  discountValue: 0,
  offerPopupEnabled: false,
  offerPopupImage: '',
  offerPopupTitle: '',
  offerPopupLinkPage: 'daily',
  offerPopupUpdatedAt: '',
  reelVideos: [],
  minOnlineOrder: 2000,
  deliveryRadiusKm: 5,
  shopLat: DEFAULT_SHOP_COORDS.lat,
  shopLng: DEFAULT_SHOP_COORDS.lng,
  reviewsDisplayCount: 3,
};

export function getEffectiveStoreRules(settings?: Partial<StoreSettings>) {
  const minOnlineOrder = Math.max(
    0,
    Math.round(
      typeof settings?.minOnlineOrder === 'number' && Number.isFinite(settings.minOnlineOrder)
        ? settings.minOnlineOrder
        : SHOP_INFO.minOnlineOrder
    )
  );
  const deliveryRadiusKm = Math.max(
    0.5,
    Math.min(
      50,
      Math.round(
        (typeof settings?.deliveryRadiusKm === 'number' && Number.isFinite(settings.deliveryRadiusKm)
          ? settings.deliveryRadiusKm
          : 5) * 10
      ) / 10
    )
  );
  const shopLat =
    typeof settings?.shopLat === 'number' && Number.isFinite(settings.shopLat)
      ? settings.shopLat
      : DEFAULT_SHOP_COORDS.lat;
  const shopLng =
    typeof settings?.shopLng === 'number' && Number.isFinite(settings.shopLng)
      ? settings.shopLng
      : DEFAULT_SHOP_COORDS.lng;
  const reviewsDisplayCount = Math.max(
    1,
    Math.min(
      50,
      Math.round(
        typeof settings?.reviewsDisplayCount === 'number' && Number.isFinite(settings.reviewsDisplayCount)
          ? settings.reviewsDisplayCount
          : 3
      )
    )
  );
  return { minOnlineOrder, deliveryRadiusKm, shopLat, shopLng, reviewsDisplayCount };
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

// Delivery pricing across Hyderabad:
// Free within the configured radius (default 5 km). Beyond 5 km, delivery is available all over Hyderabad with distance charges.
export const EXTRA_KM_RATE_RS = 10;
export const MIN_OUTSIDE_DELIVERY_FEE_RS = 30;
export const MAX_OUTSIDE_DELIVERY_FEE_RS = 300;
export const MAX_HYDERABAD_RADIUS_KM = 45;

export function calculateDeliveryFee(
  distanceKm: number | null | undefined,
  deliveryMode: 'delivery' | 'pickup',
  freeRadiusKm = 5
): number {
  if (deliveryMode === 'pickup') return 0;
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm) || distanceKm <= freeRadiusKm) {
    return 0;
  }
  const extraKm = Math.max(0, distanceKm - freeRadiusKm);
  const raw = Math.ceil(extraKm) * EXTRA_KM_RATE_RS;
  const rounded = Math.ceil(raw / 10) * 10;
  return Math.max(MIN_OUTSIDE_DELIVERY_FEE_RS, Math.min(MAX_OUTSIDE_DELIVERY_FEE_RS, rounded));
}

const ZERO_GST_PULSE_IDS = new Set([
  'masoor-dal-1kg',
  'chana-dal-1kg',
  'moong-dal-1kg',
  'mash-dal-1kg',
  'tuwar-dal-1kg',
  'gindu-mash-1kg',
  'kacha-chana-1kg',
  'phula-chana-dal-1kg',
  'kabuli-chana-1kg',
  'rajma-1kg',
  'hari-moong-1kg',
  'batana-1kg',
  'lobha-white-1kg',
  'lal-lobha-1kg',
]);

/**
 * Per client rule: Atta & Pulses/Dals attract 0% GST; everything else defaults to 5% GST.
 * Admin can override gstRate per item or toggle GST globally from Owner Dashboard.
 */
export function isDefaultZeroGstItem(product: Product): boolean {
  const id = (product.id || '').toLowerCase();
  const name = (product.name || '').toLowerCase();
  if (ZERO_GST_PULSE_IDS.has(id)) return true;
  if (/\batta\b/.test(name) || id.includes('-atta')) return true;
  if (
    /\b(toor|tuwar|moong|masoor|urad|mash|chana|rajma|lobia|lobha|dal|lentil|pulses?)\b/.test(name) &&
    !name.includes('dalda') &&
    !name.includes('dalchini')
  ) {
    return true;
  }
  return false;
}

export function getBaseProductGstRate(
  product: Product,
  defaultGstRate = DEFAULT_STORE_SETTINGS.defaultGstRate
): number {
  if (typeof product.gstRate === 'number' && !Number.isNaN(product.gstRate) && product.gstRate >= 0) {
    return product.gstRate;
  }
  if (isDefaultZeroGstItem(product)) return 0;
  return Math.max(0, Number.isNaN(defaultGstRate) ? 5 : defaultGstRate);
}

export function getProductGstRate(product: Product, settings: StoreSettings): number {
  if (!settings.gstEnabled) return 0;
  return getBaseProductGstRate(product, settings.defaultGstRate);
}

export interface DiscountOverride {
  discountType: 'none' | 'percent' | 'flat';
  discountValue: number;
}

export interface BillCalculation {
  subtotal: number;
  zeroRatedSubtotal: number;
  taxableSubtotal: number;
  gstEnabled: boolean;
  defaultGstRate: number;
  gstAmount: number;
  totalBeforeDiscount: number;
  discountType: 'none' | 'percent' | 'flat';
  discountValue: number;
  discountAmount: number;
  discountLabel?: string;
  grandTotal: number;
}

export function calculateCartBill(
  items: CartItem[],
  settings: StoreSettings,
  override?: { gstEnabled?: boolean; defaultGstRate?: number; discount?: DiscountOverride }
): BillCalculation {
  const gstEnabled = override?.gstEnabled ?? settings.gstEnabled;
  const defaultGstRate = Math.max(0, override?.defaultGstRate ?? settings.defaultGstRate ?? 5);
  const effectiveSettings: StoreSettings = {
    ...settings,
    gstEnabled,
    defaultGstRate,
  };

  let subtotal = 0;
  let zeroRatedSubtotal = 0;
  let taxableSubtotal = 0;
  let rawGst = 0;

  for (const item of items) {
    const lineTotal = (Number(item.product.price) || 0) * (Number(item.quantity) || 0);
    subtotal += lineTotal;
    const rate = getProductGstRate(item.product, effectiveSettings);
    if (rate > 0) {
      taxableSubtotal += lineTotal;
      rawGst += lineTotal * (rate / 100);
    } else {
      zeroRatedSubtotal += lineTotal;
    }
  }

  const gstAmount = gstEnabled ? Math.round(rawGst) : 0;
  const totalBeforeDiscount = Math.round(subtotal) + gstAmount;

  const discountType = override?.discount?.discountType ?? settings.discountType ?? 'none';
  const rawDiscountVal = Math.max(0, Number(override?.discount?.discountValue ?? settings.discountValue ?? 0));

  let discountAmount = 0;
  let discountLabel: string | undefined;

  if (discountType === 'percent' && rawDiscountVal > 0) {
    const clampedPct = Math.min(100, rawDiscountVal);
    discountAmount = Math.round(totalBeforeDiscount * (clampedPct / 100));
    discountLabel = `Discount (${clampedPct}%)`;
  } else if (discountType === 'flat' && rawDiscountVal > 0) {
    discountAmount = Math.min(totalBeforeDiscount, Math.round(rawDiscountVal));
    discountLabel = `Discount (₹${discountAmount.toLocaleString('en-IN')})`;
  }

  const grandTotal = Math.max(0, totalBeforeDiscount - discountAmount);

  return {
    subtotal: Math.round(subtotal),
    zeroRatedSubtotal: Math.round(zeroRatedSubtotal),
    taxableSubtotal: Math.round(taxableSubtotal),
    gstEnabled,
    defaultGstRate,
    gstAmount,
    totalBeforeDiscount,
    discountType,
    discountValue: rawDiscountVal,
    discountAmount,
    discountLabel,
    grandTotal,
  };
}

export function extractPincode(text: string): string | null {
  const match = text.match(/\b(5\d{5}|\d{6})\b/);
  return match ? match[1] : null;
}

export function isPincodeWithinFiveKm(pincode: string | null | undefined): boolean {
  if (!pincode) return false;
  return VERIFIED_PINCODES.has(pincode.trim());
}

export function parseLocationLabel(location: string): { areaLabel: string; pincode: string | null } {
  const pincode = extractPincode(location);
  const cleaned = location
    .replace(/\s*[–-]\s*\d{6}\s*$/, '')
    .replace(/^Pincode\s*[–-]\s*/i, '')
    .trim();
  return {
    areaLabel: cleaned || location,
    pincode,
  };
}

export function formatPaymentLabel(method: Order['paymentMethod']): string {
  if (method === 'cod') return 'Cash on Delivery (COD)';
  return 'Online Payment';
}

export function formatOrderPlainTextSlip(order: Order): string {
  const lines: string[] = [
    `${SHOP_INFO.name} — PACKING SLIP & BILL`,
    `${SHOP_INFO.address}`,
    `Tel: ${SHOP_INFO.phones.join(' / ')}`,
    `GSTIN: ${SHOP_INFO.gstin} | FSSAI Reg: ${SHOP_INFO.fssai}`,
    '----------------------------------------',
    `Order ID: ${order.id}`,
    `Date: ${new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
    `Status: ${order.status}`,
    `Mode: ${
      order.deliveryMode === 'pickup'
        ? 'Store Pickup (Free)'
        : order.deliveryFee > 0
          ? `Hyderabad Delivery (₹${order.deliveryFee.toLocaleString('en-IN')} charge after 5 km)`
          : 'Free Delivery (≤5 km)'
    }`,
    `Slot: ${order.deliverySlot}`,
    `Payment: ${formatPaymentLabel(order.paymentMethod)}`,
    '----------------------------------------',
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
  ];

  if (order.customerAddress) {
    lines.push(`Address: ${order.customerAddress}`);
  } else if (order.areaLabel) {
    lines.push(`Area: ${order.areaLabel}${order.pincode ? ` – ${order.pincode}` : ''}`);
  }
  if (order.deliveryMapUrl && /^https:\/\/www\.google\.com\/maps/i.test(order.deliveryMapUrl)) {
    lines.push(
      `Map Pin: ${order.deliveryMapUrl}${
        typeof order.deliveryDistanceKm === 'number' ? ` (${order.deliveryDistanceKm.toFixed(1)} km from shop)` : ''
      }`
    );
  }
  if (order.orderNotes) {
    lines.push(`Notes: ${order.orderNotes}`);
  }

  lines.push('----------------------------------------');
  lines.push('ITEMS:');

  order.items.forEach((it, idx) => {
    const lineTotal = it.product.price * it.quantity;
    const localSuffix = it.product.regionalName ? ` (${it.product.regionalName})` : '';
    lines.push(
      `${idx + 1}. ${it.product.name}${localSuffix} · ${it.product.packageSize} × ${it.quantity} = ₹${lineTotal.toLocaleString('en-IN')}`
    );
  });

  lines.push('----------------------------------------');
  if (order.discountAmount && order.discountAmount > 0) {
    lines.push(`${order.discountLabel || 'Discount'}: -₹${order.discountAmount.toLocaleString('en-IN')}`);
  }
  lines.push(`Delivery: ${order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee.toLocaleString('en-IN')}`}`);
  lines.push(`GRAND TOTAL: ₹${order.grandTotal.toLocaleString('en-IN')}`);
  lines.push('----------------------------------------');
  lines.push(SHOP_INFO.imageDisclaimer);
  lines.push('Thank you for shopping with Aziz&co.');

  return lines.join('\n');
}

export const CANCEL_WINDOW_MS = 15 * 60 * 1000;

export function getCancelRemainingMs(order: Order, nowMs = Date.now()): number {
  if (order.status !== 'Confirmed') return 0;
  const createdMs = Date.parse(order.createdAt);
  if (Number.isNaN(createdMs)) return 0;
  return Math.max(0, createdMs + CANCEL_WINDOW_MS - nowMs);
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCustomerStatusMessage(order: Order): string {
  const statusLabel =
    order.status === 'Out for Delivery' && order.deliveryMode === 'pickup'
      ? 'Ready for Store Pickup'
      : order.status === 'Delivered' && order.deliveryMode === 'pickup'
      ? 'Picked Up'
      : order.status;

  const statusNote: Record<Order['status'], string> = {
    Confirmed: 'We have received your order and will start packing shortly.',
    'Packing at Godown': 'Your items are now being packed and checked at our Alinagar godown.',
    'Out for Delivery':
      order.deliveryMode === 'pickup'
        ? `Your order is packed and ready for pickup at ${SHOP_INFO.address}.`
        : 'Your order is on the way to your address.',
    Delivered:
      order.deliveryMode === 'pickup'
        ? 'Thank you for picking up your order from Aziz&co.!'
        : 'Your order has been delivered. Thank you for shopping with Aziz&co.!',
    Cancelled: 'Your order has been cancelled as requested.',
  };

  return [
    `Assalamu Alaikum ${order.customerName},`,
    `Update for your ${SHOP_INFO.name} Order ${order.id}:`,
    `Status: ${statusLabel}`,
    statusNote[order.status],
    `Total: ₹${order.grandTotal.toLocaleString('en-IN')} (${formatPaymentLabel(order.paymentMethod)})`,
    `Need help? Call ${SHOP_INFO.phones[0]}`,
  ].join('\n');
}
