import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, CheckCircle2, Truck, CreditCard, Clock, User, Phone, MapPin, AlertTriangle, Banknote, Smartphone, Loader2 } from 'lucide-react';
import { CartItem, CustomerProfile, Order, StoreSettings } from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  SHOP_INFO,
  buildGoogleMapsPinUrl,
  calculateCartBill,
  calculateDeliveryFee,
  calculateDistanceKm,
  EXTRA_KM_RATE_RS,
  formatPaymentLabel,
  getEffectiveStoreRules,
  MAX_HYDERABAD_RADIUS_KM,
  MIN_OUTSIDE_DELIVERY_FEE_RS,
  parseLocationLabel,
  isPincodeWithinFiveKm
} from '../lib/deliveryZone';
import { startRazorpayPayment } from '../lib/razorpay';

import { OrderCancelControl } from './OrderCancelControl';
import type { SelectedDeliveryPin } from './DeliveryMapPicker';

const DeliveryMapPicker = lazy(() =>
  import('./DeliveryMapPicker').then((m) => ({ default: m.DeliveryMapPicker }))
);

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  deliveryLocation?: string;
  storeSettings?: StoreSettings;
  customerProfile?: CustomerProfile | null;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (order: Order) => void;
  onCancelOrder?: (order: Order, reason?: string) => Promise<{ ok: boolean; errorMessage?: string }>;
  onViewOrders: () => void;
}

const SAME_DAY_SLOTS = [
  'Today (Morning 8:00 AM – 12:00 PM)',
  'Today (Afternoon 12:00 PM – 4:00 PM)',
  'Today (Evening 4:00 PM – 8:00 PM)',
];

const NEXT_DAY_SLOTS = [
  'Tomorrow Morning (8:00 AM – 12:00 PM)',
  'Tomorrow Afternoon (12:00 PM – 4:00 PM)',
  'Scheduled for Event Date (Will specify in notes)',
];

const DELIVER_BY_PRESETS = [
  { value: '', label: 'Anytime in slot' },
  { value: '11:00', label: 'By 11 AM' },
  { value: '13:00', label: 'By 1 PM' },
  { value: '15:00', label: 'By 3 PM' },
  { value: '17:00', label: 'By 5 PM' },
  { value: '19:00', label: 'By 7 PM' },
  { value: '21:00', label: 'By 9 PM' },
] as const;

function formatTime24To12(time24: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return '';
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return '';
  }
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${String(minutes).padStart(2, '0')} ${period}`;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  deliveryLocation = 'Alinagar, Jahanuma Rd – 500053',
  storeSettings = DEFAULT_STORE_SETTINGS,
  customerProfile,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onCancelOrder,
  onViewOrders
}) => {
  const savedCustomer = (() => {
    try {
      const raw = localStorage.getItem('az_last_customer');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'payment' | 'checkout' | 'success'>('cart');
  const [deliveryMode, setDeliveryMode] = useState<'delivery' | 'pickup'>('delivery');
  const [customerName, setCustomerName] = useState<string>(savedCustomer?.name || '');
  const [customerPhone, setCustomerPhone] = useState<string>(savedCustomer?.phone || '');
  const [customerAddress, setCustomerAddress] = useState<string>(savedCustomer?.address || '');
  const [deliverySlot, setDeliverySlot] = useState('Today (Morning 8:00 AM – 12:00 PM)');
  const [deliverByTime, setDeliverByTime] = useState('');
  const [useCustomDeliverBy, setUseCustomDeliverBy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod');
  const [onlinePreference, setOnlinePreference] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');
  const [orderNotes, setOrderNotes] = useState('');
  const rules = getEffectiveStoreRules(storeSettings);
  const MIN_ONLINE_ORDER = rules.minOnlineOrder;
  const DELIVERY_RADIUS_KM = rules.deliveryRadiusKm;

  const [deliveryPin, setDeliveryPin] = useState<SelectedDeliveryPin | null>(() => {
    const savedPin = savedCustomer?.deliveryPin;
    if (
      savedPin &&
      typeof savedPin.lat === 'number' &&
      Number.isFinite(savedPin.lat) &&
      typeof savedPin.lng === 'number' &&
      Number.isFinite(savedPin.lng)
    ) {
      return {
        lat: savedPin.lat,
        lng: savedPin.lng,
        distanceKm: calculateDistanceKm(rules.shopLat, rules.shopLng, savedPin.lat, savedPin.lng),
        mapUrl: buildGoogleMapsPinUrl(savedPin.lat, savedPin.lng),
      };
    }
    return null;
  });
  const [validationError, setValidationError] = useState<string | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);
  const [paymentStage, setPaymentStage] = useState<'idle' | 'creating' | 'opening' | 'verifying'>('idle');
  const submitLockRef = useRef(false);

  // Recompute distance if owner moves the shop pin
  useEffect(() => {
    setDeliveryPin((prev) => {
      if (!prev) return null;
      const updatedDistance = calculateDistanceKm(rules.shopLat, rules.shopLng, prev.lat, prev.lng);
      if (Math.abs(updatedDistance - prev.distanceKm) < 0.01) return prev;
      return { ...prev, distanceKm: updatedDistance, mapUrl: buildGoogleMapsPinUrl(prev.lat, prev.lng) };
    });
  }, [rules.shopLat, rules.shopLng]);

  const { areaLabel, pincode } = parseLocationLabel(deliveryLocation);
  const pincodeChecked = Boolean(pincode);
  const pincodeInZone = pincode ? isPincodeWithinFiveKm(pincode) : true;
  const availableSlots = storeSettings.sameDayPaused
    ? NEXT_DAY_SLOTS
    : [...SAME_DAY_SLOTS, ...NEXT_DAY_SLOTS];

  useEffect(() => {
    if (storeSettings.sameDayPaused && SAME_DAY_SLOTS.includes(deliverySlot)) {
      setDeliverySlot(NEXT_DAY_SLOTS[0]);
    }
  }, [storeSettings.sameDayPaused, deliverySlot]);

  useEffect(() => {
    if (!customerProfile) return;
    setCustomerName((prev) => (prev.trim() ? prev : customerProfile.fullName || ''));
    setCustomerPhone((prev) => (prev.trim() ? prev : customerProfile.phone || ''));
    setCustomerAddress((prev) => (prev.trim() ? prev : customerProfile.address || ''));
  }, [customerProfile]);

  useEffect(() => {
    if (isOpen && areaLabel) {
      setCustomerAddress((prev) =>
        prev.trim() ? prev : `${areaLabel}${pincode ? ` – ${pincode}` : ''}`
      );
    }
  }, [isOpen, areaLabel, pincode]);

  if (!isOpen) return null;

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const bill = calculateCartBill(cart, storeSettings);
  const subtotal = bill.subtotal;
  const containsBulk = cart.some(item => item.product.isBulk);
  const meetsMinimum = subtotal >= MIN_ONLINE_ORDER;
  const remainingForMin = Math.max(0, MIN_ONLINE_ORDER - subtotal);
  const minProgressPct = MIN_ONLINE_ORDER > 0 ? Math.min(100, Math.round((subtotal / MIN_ONLINE_ORDER) * 100)) : 100;

  const effectivePinDistance = deliveryPin
    ? calculateDistanceKm(rules.shopLat, rules.shopLng, deliveryPin.lat, deliveryPin.lng)
    : null;
  const deliveryFee =
    deliveryMode === 'delivery' && effectivePinDistance !== null
      ? calculateDeliveryFee(effectivePinDistance, deliveryMode, DELIVERY_RADIUS_KM)
      : 0;
  const grandTotal = bill.grandTotal + deliveryFee;

  const handleProceedToCheckout = () => {
    if (storeSettings.onlineOrderingPaused) {
      setValidationError(`Online ordering is temporarily paused. Please call ${SHOP_INFO.phones[0]} or visit our store at ${SHOP_INFO.address}.`);
      return;
    }
    if (!meetsMinimum) {
      setValidationError(`No online order or delivery below ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')}. Please visit our store at ${SHOP_INFO.address}, or add ₹${remainingForMin.toLocaleString('en-IN')} more.`);
      return;
    }
    setValidationError(null);
    setCheckoutStep('payment');
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentStage !== 'idle' || submitLockRef.current) return;
    if (!meetsMinimum) {
      setValidationError(`Orders below ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')} cannot be placed online. Please visit our store directly.`);
      return;
    }
    if (!customerName.trim()) {
      setValidationError('Please type your name.');
      return;
    }
    if (!customerPhone.trim()) {
      setValidationError('Please type your phone number.');
      return;
    }
    if (deliveryMode === 'delivery' && !deliveryPin) {
      setValidationError("Please tap 'Send My Exact Current Location (GPS)' or tap your spot on the map.");
      return;
    }
    if (deliveryMode === 'delivery' && effectivePinDistance !== null && effectivePinDistance > MAX_HYDERABAD_RADIUS_KM) {
      setValidationError(
        `Your pinned location is ${effectivePinDistance.toFixed(1)} km away (outside Hyderabad metro limits). Please call ${SHOP_INFO.phones[0]} or switch to "I Will Pick Up".`
      );
      return;
    }

    submitLockRef.current = true;
    try {
      setValidationError(null);
      const orderId = `AZ-ORD-${Math.floor(100000 + Math.random() * 900000)}`;

      let verifiedPayment: {
        paymentId?: string;
        orderId?: string;
        method?: string;
      } | null = null;

    if (paymentMethod === 'upi') {
      const rzp = await startRazorpayPayment({
        amountRupees: grandTotal,
        receipt: orderId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerProfile?.email || undefined,
        preference: onlinePreference,
        onStatusChange: (stage) => setPaymentStage(stage),
      });
      setPaymentStage('idle');

      if (!rzp.ok) {
        setValidationError(
          rzp.errorMessage ||
            'Online payment could not be completed. Please try again or choose Cash on Delivery (COD).'
        );
        return;
      }

      verifiedPayment = {
        paymentId: rzp.paymentId,
        orderId: rzp.orderId,
        method: rzp.method,
      };
    }

    const combinedNotes = [
      paymentMethod === 'upi' && verifiedPayment?.paymentId
        ? `Paid via Razorpay (${verifiedPayment.method || onlinePreference}) · Payment ID: ${verifiedPayment.paymentId}`
        : '',
      orderNotes.trim(),
    ]
      .filter(Boolean)
      .join(' · ');

    const resolvedAddress =
      deliveryMode === 'delivery'
        ? customerAddress.trim() ||
          (deliveryPin
            ? `Map Pin (${deliveryPin.lat.toFixed(5)}, ${deliveryPin.lng.toFixed(5)})`
            : areaLabel || undefined)
        : undefined;

    const formattedDeliverBy = formatTime24To12(deliverByTime);
    const deliverByLabel = formattedDeliverBy
      ? `${deliveryMode === 'pickup' ? 'Pickup by' : 'Deliver by'} ${formattedDeliverBy}`
      : '';
    const finalDeliverySlot = deliverByLabel
      ? `${deliverySlot} · ${deliverByLabel}`
      : deliverySlot;

    const newOrder: Order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      items: [...cart],
      subtotal,
      deliveryFee,
      gstEnabled: bill.gstEnabled,
      gstAmount: bill.gstAmount,
      gstBreakdown: {
        zeroRatedSubtotal: bill.zeroRatedSubtotal,
        taxableSubtotal: bill.taxableSubtotal,
        gstRate: bill.defaultGstRate,
      },
      discountType: bill.discountType,
      discountValue: bill.discountValue,
      discountAmount: bill.discountAmount,
      discountLabel: bill.discountLabel,
      grandTotal,
      deliveryMode,
      customerName,
      customerPhone,
      customerAddress: resolvedAddress,
      deliveryLat: deliveryMode === 'delivery' && deliveryPin ? deliveryPin.lat : undefined,
      deliveryLng: deliveryMode === 'delivery' && deliveryPin ? deliveryPin.lng : undefined,
      deliveryDistanceKm: deliveryMode === 'delivery' && deliveryPin && effectivePinDistance !== null ? effectivePinDistance : undefined,
      deliveryMapUrl: deliveryMode === 'delivery' && deliveryPin ? deliveryPin.mapUrl : undefined,
      areaLabel,
      pincode: pincode || undefined,
      deliverySlot: finalDeliverySlot,
      paymentMethod,
      paymentStatus: paymentMethod === 'upi' ? 'paid' : 'cod',
      razorpayOrderId: verifiedPayment?.orderId,
      razorpayPaymentId: verifiedPayment?.paymentId,
      orderNotes: combinedNotes || undefined,
      status: 'Confirmed',
      estimatedDelivery: deliveryMode === 'pickup'
        ? `Ready at ${SHOP_INFO.address}${deliverByLabel ? ` · ${deliverByLabel}` : ' (in 30 mins)'}`
        : containsBulk
        ? `Functions & Events delivery across Hyderabad · ${finalDeliverySlot}`
        : `Same-day delivery · ${finalDeliverySlot} · Free within ${DELIVERY_RADIUS_KM} km`
    };

    try {
      localStorage.setItem(
        'az_last_customer',
        JSON.stringify({ name: customerName, phone: customerPhone, address: customerAddress, deliveryPin })
      );
    } catch {
      // ignore storage errors
    }

      onPlaceOrder(newOrder);
      setLastPlacedOrder(newOrder);
      setCheckoutStep('success');
      onClearCart();
    } finally {
      submitLockRef.current = false;
    }
  };

  const handleCloseAndReset = () => {
    setCheckoutStep('cart');
    setValidationError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        onClick={handleCloseAndReset}
        className="absolute inset-0 bg-stone-950/65"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10 w-full justify-end">
        <div className="w-full max-w-md bg-white border-l border-stone-200 shadow-2xl flex flex-col justify-between overflow-hidden">
          
          {/* Header */}
          <div className="px-5 py-4 border-b border-stone-200 bg-[#FAF9F5] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#06281E]" />
                <h2 className="font-serif text-xl font-bold text-stone-900">
                  {checkoutStep === 'payment'
                    ? 'Payment Option'
                    : checkoutStep === 'checkout'
                    ? 'Delivery Details'
                    : checkoutStep === 'success'
                    ? 'Order Confirmed'
                    : 'Your Basket'}
                </h2>
                {checkoutStep === 'cart' && (
                  <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#06281E] text-[#F5E1B5]">
                    {totalItems}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <a
                  href="tel:+917416188179"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-stone-300 hover:border-[#06281E] text-xs font-bold text-[#06281E] transition-colors whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Help</span>
                </a>
                <button
                  onClick={handleCloseAndReset}
                  className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200 transition-colors cursor-pointer"
                  aria-label="Close cart"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {checkoutStep !== 'success' && cart.length > 0 && (
              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    setCheckoutStep('cart');
                  }}
                  className={`flex items-center gap-1.5 cursor-pointer ${
                    checkoutStep === 'cart' ? 'text-[#06281E]' : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full text-xs font-mono flex items-center justify-center ${
                    checkoutStep === 'cart' ? 'bg-[#06281E] text-[#EBC986]' : 'bg-emerald-100 text-emerald-800'
                  }`}>1</span>
                  <span>Items</span>
                </button>
                <span className="flex-1 h-0.5 bg-stone-200" />
                <button
                  type="button"
                  disabled={!meetsMinimum || storeSettings.onlineOrderingPaused}
                  onClick={() => {
                    if (!meetsMinimum || storeSettings.onlineOrderingPaused) return;
                    setValidationError(null);
                    setCheckoutStep('payment');
                  }}
                  className={`flex items-center gap-1.5 ${
                    !meetsMinimum || storeSettings.onlineOrderingPaused ? 'cursor-not-allowed text-stone-400' : 'cursor-pointer'
                  } ${
                    checkoutStep === 'payment'
                      ? 'text-[#06281E]'
                      : checkoutStep === 'checkout'
                      ? 'text-stone-500 hover:text-stone-800'
                      : 'text-stone-400'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full text-xs font-mono flex items-center justify-center ${
                    checkoutStep === 'payment'
                      ? 'bg-[#06281E] text-[#EBC986]'
                      : checkoutStep === 'checkout'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-200 text-stone-500'
                  }`}>2</span>
                  <span>Pay</span>
                </button>
                <span className="flex-1 h-0.5 bg-stone-200" />
                <span className={`flex items-center gap-1.5 ${
                  checkoutStep === 'checkout' ? 'text-[#06281E]' : 'text-stone-400'
                }`}>
                  <span className={`w-6 h-6 rounded-full text-xs font-mono flex items-center justify-center ${
                    checkoutStep === 'checkout' ? 'bg-[#06281E] text-[#EBC986]' : 'bg-stone-200 text-stone-500'
                  }`}>3</span>
                  <span>Address</span>
                </span>
              </div>
            )}
          </div>

          {/* Body Content based on Step */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            
            {/* STEP 3: SUCCESS CONFIRMATION */}
            {checkoutStep === 'success' && lastPlacedOrder ? (
              <div className="py-6 text-center space-y-5">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div>
                  <h3 className="font-serif text-2xl font-bold text-stone-900">
                    {lastPlacedOrder.status === 'Cancelled' ? 'Order Cancelled' : 'Order Confirmed!'}
                  </h3>
                  <p className="text-xs text-stone-500 mt-1">
                    {lastPlacedOrder.status === 'Cancelled'
                      ? 'Your order has been cancelled and will not be packed.'
                      : 'Aziz&co. has received your order and will prepare it shortly.'}
                  </p>
                </div>

                {/* Digital Receipt Card */}
                <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-left text-xs space-y-2.5 font-sans">
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span className="text-stone-500">Order ID:</span>
                    <span className="font-mono font-bold text-emerald-950">{lastPlacedOrder.id}</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span className="text-stone-500">Recipient:</span>
                    <span className="font-semibold text-stone-900">{lastPlacedOrder.customerName}</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span className="text-stone-500">Phone:</span>
                    <span className="font-mono text-stone-900">{lastPlacedOrder.customerPhone}</span>
                  </div>
                  <div className="flex justify-between border-b border-stone-200 pb-2">
                    <span className="text-stone-500">Delivery Window:</span>
                    <span className="font-medium text-stone-800">{lastPlacedOrder.estimatedDelivery}</span>
                  </div>
                  {lastPlacedOrder.discountAmount && lastPlacedOrder.discountAmount > 0 ? (
                    <div className="flex justify-between border-b border-stone-200 pb-2">
                      <span className="text-stone-500">{lastPlacedOrder.discountLabel || 'Discount'}:</span>
                      <span className="font-mono text-emerald-700">-₹{lastPlacedOrder.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-b border-stone-200 pb-2 gap-2">
                    <span className="text-stone-500">Payment:</span>
                    <span className="font-bold font-mono text-stone-900 text-right">
                      ₹{lastPlacedOrder.grandTotal.toLocaleString('en-IN')} · {formatPaymentLabel(lastPlacedOrder.paymentMethod)}
                      {lastPlacedOrder.paymentStatus === 'paid' && (
                        <span className="block text-[10px] text-emerald-700 font-semibold">
                          Paid via Razorpay{lastPlacedOrder.razorpayPaymentId ? ` · ${lastPlacedOrder.razorpayPaymentId}` : ''}
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="text-[10px] text-stone-500 font-mono border-b border-stone-200 pb-2">
                    GSTIN: {SHOP_INFO.gstin} · FSSAI: {SHOP_INFO.fssai}
                  </div>
                  <div className="pt-1">
                    <span className="text-stone-500 block mb-1">Items ({lastPlacedOrder.items.length}):</span>
                    <ul className="text-[11px] text-stone-700 space-y-1 font-mono">
                      {lastPlacedOrder.items.slice(0, 4).map((it, i) => (
                        <li key={i} className="truncate">
                          • {it.quantity}x {it.product.name} ({it.product.packageSize})
                        </li>
                      ))}
                      {lastPlacedOrder.items.length > 4 && (
                        <li className="text-stone-500 italic">
                          + {lastPlacedOrder.items.length - 4} more items...
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                {onCancelOrder && (
                  <OrderCancelControl
                    order={lastPlacedOrder}
                    compact
                    onCancelOrder={async (ord, reason) => {
                      const res = await onCancelOrder(ord, reason);
                      if (res.ok) {
                        setLastPlacedOrder((prev) =>
                          prev && prev.id === ord.id
                            ? {
                                ...prev,
                                status: 'Cancelled',
                                cancelledAt: new Date().toISOString(),
                                cancelledBy: 'customer',
                                cancellationReason: reason,
                              }
                            : prev
                        );
                      }
                      return res;
                    }}
                  />
                )}

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleCloseAndReset();
                      onViewOrders();
                    }}
                    className="w-full py-3 rounded-lg bg-emerald-900 hover:bg-emerald-950 text-white font-bold text-xs sm:text-sm transition-colors shadow-sm cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>See My Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseAndReset}
                    className="w-full py-2.5 text-xs text-stone-600 hover:text-stone-900 font-semibold cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : checkoutStep === 'payment' ? (
              /* STEP 2: CHOOSE PAYMENT MODE FIRST (COD or ONLINE PAYMENT) */
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#06281E]" />
                    <span>How would you like to pay?</span>
                  </div>
                  <p className="text-sm text-stone-600">
                    Tap one option below, then continue to your address.
                  </p>
                </div>

                <div role="radiogroup" aria-label="Payment Option" className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === 'cod'}
                    onClick={() => {
                      setPaymentMethod('cod');
                      setValidationError(null);
                    }}
                    className={`w-full text-left flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-colors ${
                      paymentMethod === 'cod'
                        ? 'bg-[#EBF3EE] border-[#06281E] text-emerald-950 shadow-xs'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        paymentMethod === 'cod' ? 'border-[#06281E] bg-[#06281E]' : 'border-stone-400 bg-white'
                      }`}
                    >
                      {paymentMethod === 'cod' && (
                        <span className="w-2 h-2 rounded-full bg-[#EBC986]" />
                      )}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5 text-[#06281E]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-900 text-base">Cash on Delivery (COD)</span>
                        {paymentMethod === 'cod' && (
                          <span className="text-xs font-bold text-[#06281E]">Selected</span>
                        )}
                      </span>
                      <span className="text-xs sm:text-sm text-stone-600 block leading-snug mt-0.5">
                        Pay cash when delivered or at store pickup
                      </span>
                    </div>
                  </button>

                  <div
                    className={`rounded-2xl border-2 transition-colors ${
                      paymentMethod === 'upi'
                        ? 'bg-[#EBF3EE] border-[#06281E] text-emerald-950 shadow-xs'
                        : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === 'upi'}
                      onClick={() => {
                        setPaymentMethod('upi');
                        setValidationError(null);
                      }}
                      className="w-full text-left flex items-start gap-3 p-4 cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          paymentMethod === 'upi' ? 'border-[#06281E] bg-[#06281E]' : 'border-stone-400 bg-white'
                        }`}
                      >
                        {paymentMethod === 'upi' && (
                          <span className="w-2 h-2 rounded-full bg-[#EBC986]" />
                        )}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center shrink-0">
                        <Smartphone className="w-5 h-5 text-[#06281E]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-bold text-stone-900 text-base">Online Payment</span>
                          {paymentMethod === 'upi' && (
                            <span className="text-xs font-bold text-[#06281E]">Selected</span>
                          )}
                        </span>
                        <span className="text-xs sm:text-sm text-stone-600 block leading-snug mt-0.5">
                          UPI (GPay / PhonePe / Paytm), Card &amp; NetBanking
                        </span>
                      </div>
                    </button>

                    {paymentMethod === 'upi' && (
                      <div className="px-4 pb-4 pl-12 space-y-2.5">
                        <div className="flex flex-wrap gap-2">
                          {(['UPI', 'Card', 'NetBanking'] as const).map((pref) => (
                            <button
                              key={pref}
                              type="button"
                              onClick={() => setOnlinePreference(pref)}
                              className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                                onlinePreference === pref
                                  ? 'bg-[#06281E] border-[#06281E] text-[#F5E1B5]'
                                  : 'bg-white border-stone-300 text-stone-800 hover:border-[#06281E]/50'
                              }`}
                            >
                              {pref === 'UPI' ? 'UPI / GPay / PhonePe' : pref === 'Card' ? 'Debit / Credit Card' : 'NetBanking'}
                            </button>
                          ))}
                        </div>
                        <p className="text-xs text-stone-700 bg-white border border-stone-200 rounded-xl px-3 py-2 leading-snug">
                          Secured by <strong>Razorpay</strong> — opens after your address step.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setValidationError(null);
                      setCheckoutStep('cart');
                    }}
                    className="text-sm font-semibold text-stone-600 hover:text-stone-900 underline cursor-pointer"
                  >
                    &larr; Back to items
                  </button>
                </div>
              </div>
            ) : checkoutStep === 'checkout' ? (
              /* STEP 3: DELIVERY & CUSTOMER DETAILS */
              <form id="in-app-checkout-form" onSubmit={handleConfirmOrder} noValidate className="space-y-4">
                <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {paymentMethod === 'cod' ? (
                      <Banknote className="w-4 h-4 text-[#06281E] shrink-0" />
                    ) : (
                      <Smartphone className="w-4 h-4 text-[#06281E] shrink-0" />
                    )}
                    <span className="truncate font-semibold text-emerald-950">
                      {paymentMethod === 'cod'
                        ? 'Cash on Delivery (COD)'
                        : `Online Payment · ${onlinePreference}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setValidationError(null);
                      setCheckoutStep('payment');
                    }}
                    className="text-[11px] font-bold text-[#06281E] underline shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                {validationError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
                    {validationError}
                  </div>
                )}

                {/* Delivery Mode Toggle */}
                <div className="space-y-2">
                  <label className="text-sm font-bold text-stone-900 block">
                    How do you want it?
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('delivery')}
                      className={`py-3 px-3 rounded-xl text-sm font-bold border-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        deliveryMode === 'delivery'
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E] shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <Truck className="w-4 h-4" />
                      <span>Bring to Home</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryMode('pickup')}
                      className={`py-3 px-3 rounded-xl text-sm font-bold border-2 transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        deliveryMode === 'pickup'
                          ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E] shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>I Will Pick Up</span>
                    </button>
                  </div>
                </div>

                {/* Optional Owner Notice Banner */}
                {storeSettings.noticeBanner.trim() && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950 font-medium leading-snug">
                    {storeSettings.noticeBanner}
                  </div>
                )}

                {/* Outside Free Zone Pincode Info */}
                {pincodeChecked && !pincodeInZone && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-snug flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Pincode <strong>{pincode}</strong> is beyond {DELIVERY_RADIUS_KM} km. We still deliver all over Hyderabad (₹{EXTRA_KM_RATE_RS}/extra km after {DELIVERY_RADIUS_KM} km, min ₹{MIN_OUTSIDE_DELIVERY_FEE_RS}). Drop your exact pin below to see the exact charge.
                    </span>
                  </div>
                )}

                {/* Radius / Store Address Notice */}
                <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 leading-relaxed flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    {deliveryMode === 'delivery' ? (
                      <>
                        <strong>All-Hyderabad Delivery.</strong> <strong>FREE within {DELIVERY_RADIUS_KM} km</strong> of {SHOP_INFO.address}. Beyond {DELIVERY_RADIUS_KM} km: ₹{EXTRA_KM_RATE_RS}/extra km (min ₹{MIN_OUTSIDE_DELIVERY_FEE_RS}, calculated from your map pin below).
                      </>
                    ) : (
                      <>
                        <strong>Pickup counter:</strong> {SHOP_INFO.address} ({SHOP_INFO.hours}). Always FREE pickup. Min online order ₹{MIN_ONLINE_ORDER.toLocaleString('en-IN')}.
                      </>
                    )}
                  </div>
                </div>

                {/* Recipient Details */}
                <div className="space-y-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-stone-500" />
                      <span>Your Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mohd. Abdul Rahman"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-stone-800 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-stone-500" />
                      <span>Phone Number *</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      placeholder="e.g. 98765 43210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-stone-50 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                    />
                  </div>

                  {deliveryMode === 'delivery' && (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-stone-800 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#06281E]" />
                          <span>Exact Delivery Pin (Required) *</span>
                        </label>
                        <Suspense
                          fallback={
                            <div className="h-44 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-center text-xs text-stone-500">
                              Loading map picker…
                            </div>
                          }
                        >
                          <DeliveryMapPicker
                            shopLat={rules.shopLat}
                            shopLng={rules.shopLng}
                            radiusKm={DELIVERY_RADIUS_KM}
                            isBulkOrder={containsBulk}
                            value={deliveryPin}
                            onChange={(pin) => {
                              setDeliveryPin(pin);
                              setValidationError(null);
                            }}
                          />
                        </Suspense>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
                          <span>House / Flat / Landmark (Optional)</span>
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Optional: House/Flat No., Floor, Gate color, Landmark"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none leading-relaxed"
                        />
                      </div>
                    </div>
                  )}

                  {/* Delivery Slot & Cutoff Time */}
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-stone-800 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-stone-500" />
                        <span>{deliveryMode === 'pickup' ? 'Pickup Time Slot' : 'Delivery Time Slot'}</span>
                      </label>
                      <select
                        value={deliverySlot}
                        onChange={(e) => setDeliverySlot(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                      >
                        {availableSlots.map((slot) => (
                          <option key={slot} value={slot}>{slot}</option>
                        ))}
                      </select>
                      {storeSettings.sameDayPaused ? (
                        <p className="text-[11px] text-amber-800">
                          Today slots are full — earliest delivery starts tomorrow morning.
                        </p>
                      ) : (
                        <p className="text-[11px] text-emerald-800">
                          Same-day delivery upon order confirmation.
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-stone-800 block">
                        {deliveryMode === 'pickup'
                          ? 'Till what time will you pick up?'
                          : 'Till what time do you want delivery?'}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {DELIVER_BY_PRESETS.map((preset) => {
                          const isActive = !useCustomDeliverBy && deliverByTime === preset.value;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                setUseCustomDeliverBy(false);
                                setDeliverByTime(preset.value);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-[#06281E] border-[#06281E] text-[#F5E1B5]'
                                  : 'bg-stone-50 border-stone-300 text-stone-700 hover:bg-stone-100'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setUseCustomDeliverBy(true);
                            if (!deliverByTime) setDeliverByTime('18:30');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                            useCustomDeliverBy
                              ? 'bg-[#06281E] border-[#06281E] text-[#F5E1B5]'
                              : 'bg-stone-50 border-stone-300 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          Exact time
                        </button>
                      </div>
                      {useCustomDeliverBy && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="time"
                            value={deliverByTime}
                            onChange={(e) => setDeliverByTime(e.target.value)}
                            aria-label={deliveryMode === 'pickup' ? 'Pickup cutoff time' : 'Delivery cutoff time'}
                            className="px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                          />
                          {formatTime24To12(deliverByTime) && (
                            <span className="text-xs font-semibold text-emerald-900">
                              {deliveryMode === 'pickup' ? 'Pickup by' : 'Deliver by'}{' '}
                              {formatTime24To12(deliverByTime)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Notes / Instructions */}
                  <div className="space-y-1 pt-1">
                    <label className="text-xs font-semibold text-stone-700 block">
                      Extra Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ring bell, call before coming"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-stone-50 border border-stone-300 rounded-xl focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Scrollable Bill Summary inside Delivery Step */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-[#FAF9F5] space-y-1.5 text-xs text-stone-600">
                  {bill.discountAmount > 0 && (
                    <div className="flex justify-between gap-2 text-emerald-800 font-semibold">
                      <span>{bill.discountLabel || 'Discount'}</span>
                      <span className="font-mono tabular-nums">-₹{bill.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span>
                      {deliveryMode === 'pickup'
                        ? 'Store Pickup'
                        : deliveryFee > 0 && effectivePinDistance !== null
                          ? `Delivery (${effectivePinDistance.toFixed(1)} km · after ${DELIVERY_RADIUS_KM} km)`
                          : deliveryPin
                            ? `Delivery (within ${DELIVERY_RADIUS_KM} km)`
                            : `Delivery (Free ≤${DELIVERY_RADIUS_KM} km, charges after)`}
                    </span>
                    <span className={`font-mono font-semibold ${deliveryFee > 0 ? 'text-amber-900' : 'text-emerald-800'}`}>
                      {deliveryFee > 0 ? `₹${deliveryFee.toLocaleString('en-IN')}` : deliveryPin || deliveryMode === 'pickup' ? 'FREE' : 'TBD'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-sm font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                    <span>Total Amount</span>
                    <span className="font-mono text-emerald-950 tabular-nums">
                      ₹{grandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Back button */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setValidationError(null);
                      setCheckoutStep('payment');
                    }}
                    className="text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"
                  >
                    &larr; Back to payment option
                  </button>
                </div>
              </form>
            ) : cart.length === 0 ? (
              /* STEP 1: EMPTY BASKET */
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mx-auto">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="text-base font-semibold text-stone-800">
                  Your cart is empty
                </h3>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Add fresh chakki atta, pure cow ghee, daily spices, or event catering packs to begin.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                  <button
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-950 transition-colors cursor-pointer"
                  >
                    Browse Store
                  </button>
                  <a
                    href="tel:+917416188179"
                    className="px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-800" />
                    <span>Call Shop</span>
                  </a>
                </div>
              </div>
            ) : (
              /* STEP 1: ITEMS REVIEW LIST */
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-3 rounded-xl border border-stone-200 bg-white flex items-center gap-2.5 justify-between shadow-2xs"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg border border-stone-100 bg-stone-50 object-contain p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                        <span className="font-mono">{item.product.packageSize}</span>
                        {item.product.isBulk && (
                          <span className="text-amber-800 font-bold bg-amber-100 px-1 rounded text-[10px]">
                            Event Pack
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-stone-900 line-clamp-2 leading-snug mt-0.5">
                        {item.product.shortName || item.product.name}
                      </h4>

                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span className="text-sm font-mono font-bold text-stone-900 tabular-nums">
                          ₹{item.product.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-stone-500">
                          each
                        </span>
                      </div>
                    </div>

                    {/* Bigger, easy-to-tap Stepper + Total + Remove */}
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className="flex items-center border-2 border-stone-300 rounded-xl bg-stone-50 h-9">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                          aria-label={`Remove one ${item.product.name}`}
                          className="w-9 h-full flex items-center justify-center text-stone-800 hover:bg-stone-200/70 rounded-l-xl transition-colors cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-7 text-center text-sm font-mono font-bold text-stone-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                          aria-label={`Add one more ${item.product.name}`}
                          className="w-9 h-full flex items-center justify-center text-stone-800 hover:bg-stone-200/70 rounded-r-xl transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold font-mono text-emerald-950 tabular-nums">
                          ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id)}
                          aria-label={`Delete ${item.product.name}`}
                          className="text-stone-400 hover:text-red-600 p-1.5 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="text-right pt-1">
                  <button
                    onClick={onClearCart}
                    className="text-xs font-medium text-stone-500 hover:text-stone-800 underline cursor-pointer"
                  >
                    Clear all items
                  </button>
                </div>

                {containsBulk && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Delivery Note:</strong> Large event sacks will be dispatched directly from our store godown via delivery vehicle.
                  </div>
                )}

                {/* Minimum Online Order Progress Bar (scrolls with items, never covers screen) */}
                <div
                  className={`p-3.5 rounded-2xl border-2 text-xs space-y-2 ${
                    meetsMinimum
                      ? 'bg-[#EBF3EE] border-emerald-400 text-[#06281E]'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="min-w-0">
                      {meetsMinimum
                        ? containsBulk
                          ? 'Hyderabad bulk delivery unlocked!'
                          : `Free delivery (≤${DELIVERY_RADIUS_KM} km) unlocked!`
                        : `Add ₹${remainingForMin.toLocaleString('en-IN')} more to order online`}
                    </span>
                    <span className="font-mono text-xs shrink-0 tabular-nums">
                      ₹{subtotal.toLocaleString('en-IN')} / ₹{MIN_ONLINE_ORDER.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <progress
                    value={minProgressPct}
                    max={100}
                    aria-label="Minimum order progress"
                    className={`w-full h-2.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-white ${
                      meetsMinimum
                        ? 'accent-[#06281E] [&::-webkit-progress-value]:bg-[#06281E] [&::-moz-progress-bar]:bg-[#06281E]'
                        : 'accent-amber-500 [&::-webkit-progress-value]:bg-amber-500 [&::-moz-progress-bar]:bg-amber-500'
                    }`}
                  />
                  <p className="text-xs opacity-90 leading-snug">
                    {meetsMinimum
                      ? containsBulk
                        ? 'Functions & Events orders deliver anywhere in Hyderabad.'
                        : `Same-day delivery · Free strictly within ${DELIVERY_RADIUS_KM} km only.`
                      : `Min online order is ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')}. Smaller orders welcome in-store (7 AM – 10 PM).`}
                  </p>
                </div>

                {/* Scrollable Full Bill Breakdown */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-[#FAF9F5] space-y-1.5 text-xs text-stone-600">
                  {bill.discountAmount > 0 && (
                    <div className="flex justify-between gap-2 text-emerald-800 font-semibold">
                      <span>{bill.discountLabel || 'Discount'}</span>
                      <span className="font-mono tabular-nums">-₹{bill.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span>
                      {meetsMinimum
                        ? deliveryMode === 'pickup'
                          ? 'Store Pickup'
                          : deliveryFee > 0
                            ? `Delivery (after ${DELIVERY_RADIUS_KM} km)`
                            : `Delivery (Free ≤${DELIVERY_RADIUS_KM} km · charges after)`
                        : 'Online Order & Delivery'}
                    </span>
                    <span className={`font-mono font-semibold ${!meetsMinimum ? 'text-amber-700' : deliveryFee > 0 ? 'text-amber-900' : 'text-emerald-800'}`}>
                      {!meetsMinimum
                        ? `Min ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')}`
                        : deliveryFee > 0
                          ? `₹${deliveryFee.toLocaleString('en-IN')}`
                          : 'FREE'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 text-sm font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                    <span>Total Amount</span>
                    <span className="font-mono text-emerald-950 text-base tabular-nums">
                      ₹{grandTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Store Trust Details (scrollable, doesn't crowd sticky bar) */}
                <div className="text-center space-y-1 pt-1 pb-2">
                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>GSTIN: {SHOP_INFO.gstin} · FSSAI: {SHOP_INFO.fssai}</span>
                  </div>
                  <p className="text-[10px] text-stone-400">
                    {SHOP_INFO.imageDisclaimer}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Slim Sticky Footer: Only Total + Primary Action Button */}
          {checkoutStep !== 'success' && cart.length > 0 && (
            <div className="px-4 py-3.5 border-t-2 border-stone-200 bg-[#FAF9F5] space-y-2 shrink-0">
              {storeSettings.onlineOrderingPaused && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 font-medium leading-snug">
                  Online ordering is temporarily paused. Please visit {SHOP_INFO.address} or call {SHOP_INFO.phones[0]}.
                </div>
              )}

              {validationError && (
                <div role="alert" className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold leading-snug">
                  {validationError}
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="shrink-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-500 leading-none">
                    Total
                  </div>
                  <div className="text-xl font-bold font-mono text-[#06281E] tabular-nums leading-tight mt-0.5">
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </div>
                  <div className={`text-xs font-bold leading-none mt-0.5 ${meetsMinimum ? (deliveryFee > 0 ? 'text-amber-800' : 'text-emerald-700') : 'text-amber-700'}`}>
                    {meetsMinimum
                      ? deliveryFee > 0
                        ? `+₹${deliveryFee} delivery`
                        : containsBulk
                          ? 'Free ≤5 km'
                          : `Free ≤${DELIVERY_RADIUS_KM} km`
                      : `Min ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')}`}
                  </div>
                </div>

                {checkoutStep === 'cart' ? (
                  <button
                    type="button"
                    disabled={!meetsMinimum || storeSettings.onlineOrderingPaused}
                    onClick={handleProceedToCheckout}
                    className={`flex-1 py-4 px-4 rounded-xl font-bold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 shadow-md whitespace-nowrap ${
                      meetsMinimum && !storeSettings.onlineOrderingPaused
                        ? 'bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] cursor-pointer active:scale-[0.98]'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {storeSettings.onlineOrderingPaused ? (
                      <span>Orders Paused</span>
                    ) : meetsMinimum ? (
                      <>
                        <span>Next: Pay</span>
                        <ArrowRight className="w-5 h-5 text-[#EBC986] shrink-0" />
                      </>
                    ) : (
                      <span>Add ₹{remainingForMin.toLocaleString('en-IN')} More</span>
                    )}
                  </button>
                ) : checkoutStep === 'payment' ? (
                  <button
                    type="button"
                    disabled={!meetsMinimum || storeSettings.onlineOrderingPaused}
                    onClick={() => {
                      setValidationError(null);
                      setCheckoutStep('checkout');
                    }}
                    className={`flex-1 py-4 px-4 rounded-xl font-bold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 shadow-md whitespace-nowrap ${
                      meetsMinimum && !storeSettings.onlineOrderingPaused
                        ? 'bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] cursor-pointer active:scale-[0.98]'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Next: Address</span>
                    <ArrowRight className="w-5 h-5 text-[#EBC986] shrink-0" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="in-app-checkout-form"
                    disabled={!meetsMinimum || storeSettings.onlineOrderingPaused || paymentStage !== 'idle'}
                    className={`relative overflow-hidden flex-1 py-4 px-4 rounded-xl font-bold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 shadow-md whitespace-nowrap ${
                      meetsMinimum && !storeSettings.onlineOrderingPaused && paymentStage === 'idle'
                        ? 'bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] cursor-pointer active:scale-[0.98]'
                        : paymentStage !== 'idle'
                          ? 'bg-[#06281E]/90 text-[#F5E1B5] cursor-wait'
                          : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {paymentStage !== 'idle' && (
                      <span
                        aria-hidden="true"
                        style={{
                          transform: `scaleX(${
                            paymentStage === 'creating'
                              ? 0.38
                              : paymentStage === 'opening'
                                ? 0.68
                                : 0.94
                          })`,
                        }}
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-700 via-emerald-600 to-[#C8A152]/70 origin-left transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center justify-center gap-2">
                      {paymentStage !== 'idle' ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin shrink-0 text-[#F5E1B5]" />
                          <span>
                            {paymentStage === 'creating'
                              ? 'Starting Order...'
                              : paymentStage === 'opening'
                                ? 'Opening Payment...'
                                : 'Confirming Order...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-[#EBC986] shrink-0" />
                          <span>
                            {paymentMethod === 'cod' ? 'Place Order (COD)' : 'Pay Online'}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
