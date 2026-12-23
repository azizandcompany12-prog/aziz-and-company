import { Order, StoreSettings } from '../types';

export const SHOP_INFO = {
  name: 'AZ & Co.',
  address: '19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad',
  phones: ['+91 74161 88179', '+91 97043 79729'],
  email: 'azizandcompany12@gmail.com',
  hours: 'Open daily 7:00 AM – 10:00 PM',
  minOnlineOrder: 2500,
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

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  ownerPin: '1984',
  noticeBanner: '',
  sameDayPaused: false,
  onlineOrderingPaused: false,
};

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
  if (method === 'upi') return 'UPI QR on Delivery';
  return 'Store Account / RTGS';
}

export function formatOrderPlainTextSlip(order: Order): string {
  const lines: string[] = [
    `${SHOP_INFO.name} — PACKING SLIP & BILL`,
    `${SHOP_INFO.address}`,
    `Tel: ${SHOP_INFO.phones.join(' / ')}`,
    '----------------------------------------',
    `Order ID: ${order.id}`,
    `Date: ${new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
    `Status: ${order.status}`,
    `Mode: ${order.deliveryMode === 'pickup' ? 'Store Pickup (Free)' : 'Free Delivery (≤5 km)'}`,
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
  lines.push(`Subtotal: ₹${order.subtotal.toLocaleString('en-IN')}`);
  lines.push(`Delivery: ${order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee.toLocaleString('en-IN')}`}`);
  lines.push(`GRAND TOTAL: ₹${order.grandTotal.toLocaleString('en-IN')}`);
  lines.push('----------------------------------------');
  lines.push('Thank you for shopping with AZ & Co.');

  return lines.join('\n');
}
