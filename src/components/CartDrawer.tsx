import React, { useState, useEffect } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck, CheckCircle2, Truck, CreditCard, Clock, User, Phone, MapPin, AlertTriangle, Banknote, Smartphone, Loader2 } from 'lucide-react';
import { CartItem, CustomerProfile, Order, StoreSettings } from '../types';
import {
  DEFAULT_STORE_SETTINGS,
  SHOP_INFO,
  calculateCartBill,
  formatPaymentLabel,
  getProductGstRate,
  parseLocationLabel,
  isPincodeWithinFiveKm
} from '../lib/deliveryZone';
import { startRazorpayPayment } from '../lib/razorpay';

import { OrderCancelControl } from './OrderCancelControl';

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
  onCancelOrder?: (order: Order) => Promise<{ ok: boolean; errorMessage?: string }>;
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
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('cod');
  const [onlinePreference, setOnlinePreference] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');
  const [orderNotes, setOrderNotes] = useState('');
  const [withinFiveKm, setWithinFiveKm] = useState<boolean>(Boolean(savedCustomer?.withinFiveKm));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);
  const [paymentStage, setPaymentStage] = useState<'idle' | 'creating' | 'opening' | 'verifying'>('idle');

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

  const MIN_ONLINE_ORDER = SHOP_INFO.minOnlineOrder;
  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
  const bill = calculateCartBill(cart, storeSettings);
  const subtotal = bill.subtotal;
  const containsBulk = cart.some(item => item.product.isBulk);
  const meetsMinimum = subtotal >= MIN_ONLINE_ORDER;
  const remainingForMin = Math.max(0, MIN_ONLINE_ORDER - subtotal);
  const minProgressPct = Math.min(100, Math.round((subtotal / MIN_ONLINE_ORDER) * 100));

  // Delivery is strictly within 5 km of the shop and always FREE (no delivery outside 5 km even paid)
  const deliveryFee = 0;
  const grandTotal = bill.grandTotal;

  const handleProceedToCheckout = () => {
    if (storeSettings.onlineOrderingPaused) {
      setValidationError(`Online ordering is temporarily paused. Please call ${SHOP_INFO.phones[0]} or visit our store at ${SHOP_INFO.address}.`);
      return;
    }
    if (!meetsMinimum) {
      setValidationError(`No online order or delivery below ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')}. Please visit our store at ${SHOP_INFO.address}, or add ₹${remainingForMin.toLocaleString('en-IN')} more.`);
      return;
    }
    if (pincodeChecked && !pincodeInZone) {
      setDeliveryMode('pickup');
    }
    setValidationError(null);
    setCheckoutStep('payment');
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentStage !== 'idle') return;
    if (!meetsMinimum) {
      setValidationError(`Orders below ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')} cannot be placed online. Please visit our store directly.`);
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setValidationError('Please enter your name and contact phone number.');
      return;
    }
    if (deliveryMode === 'delivery' && !customerAddress.trim()) {
      setValidationError('Please enter your delivery street / venue address.');
      return;
    }
    if (deliveryMode === 'delivery' && !withinFiveKm) {
      setValidationError('There is no delivery outside 5 km (even paid). Please confirm your address is within 5 km of Alinagar, Jahanuma Road, or choose Store Pickup.');
      return;
    }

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
      customerAddress: deliveryMode === 'delivery' ? customerAddress : undefined,
      areaLabel,
      pincode: pincode || undefined,
      deliverySlot,
      paymentMethod,
      paymentStatus: paymentMethod === 'upi' ? 'paid' : 'cod',
      razorpayOrderId: verifiedPayment?.orderId,
      razorpayPaymentId: verifiedPayment?.paymentId,
      orderNotes: combinedNotes || undefined,
      status: 'Confirmed',
      estimatedDelivery: deliveryMode === 'pickup'
        ? `Ready in 30 mins at ${SHOP_INFO.address}`
        : `Within 6 hours · ${deliverySlot} · Free within 5 km`
    };

    try {
      localStorage.setItem(
        'az_last_customer',
        JSON.stringify({ name: customerName, phone: customerPhone, address: customerAddress, withinFiveKm })
      );
    } catch {
      // ignore storage errors
    }

    onPlaceOrder(newOrder);
    setLastPlacedOrder(newOrder);
    setCheckoutStep('success');
    onClearCart();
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
                <ShoppingBag className="w-5 h-5 text-emerald-900" />
                <h2 className="font-serif text-lg font-bold text-stone-900">
                  {checkoutStep === 'payment'
                    ? 'Payment Option'
                    : checkoutStep === 'checkout'
                    ? 'Delivery Details'
                    : checkoutStep === 'success'
                    ? 'Order Confirmed'
                    : 'Your Basket'}
                </h2>
                {checkoutStep === 'cart' && (
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                    {totalItems}
                  </span>
                )}
              </div>

              <button
                onClick={handleCloseAndReset}
                className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200 transition-colors cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutStep !== 'success' && cart.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    setCheckoutStep('cart');
                  }}
                  className={`flex items-center gap-1 cursor-pointer ${
                    checkoutStep === 'cart' ? 'text-[#06281E]' : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center ${
                    checkoutStep === 'cart' ? 'bg-[#06281E] text-[#EBC986]' : 'bg-emerald-100 text-emerald-800'
                  }`}>1</span>
                  <span>Basket</span>
                </button>
                <span className="flex-1 h-px bg-stone-200" />
                <button
                  type="button"
                  disabled={!meetsMinimum || storeSettings.onlineOrderingPaused}
                  onClick={() => {
                    if (!meetsMinimum || storeSettings.onlineOrderingPaused) return;
                    setValidationError(null);
                    setCheckoutStep('payment');
                  }}
                  className={`flex items-center gap-1 ${
                    !meetsMinimum || storeSettings.onlineOrderingPaused ? 'cursor-not-allowed text-stone-400' : 'cursor-pointer'
                  } ${
                    checkoutStep === 'payment'
                      ? 'text-[#06281E]'
                      : checkoutStep === 'checkout'
                      ? 'text-stone-500 hover:text-stone-800'
                      : 'text-stone-400'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center ${
                    checkoutStep === 'payment'
                      ? 'bg-[#06281E] text-[#EBC986]'
                      : checkoutStep === 'checkout'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-200 text-stone-500'
                  }`}>2</span>
                  <span>Payment</span>
                </button>
                <span className="flex-1 h-px bg-stone-200" />
                <span className={`flex items-center gap-1 ${
                  checkoutStep === 'checkout' ? 'text-[#06281E]' : 'text-stone-400'
                }`}>
                  <span className={`w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center ${
                    checkoutStep === 'checkout' ? 'bg-[#06281E] text-[#EBC986]' : 'bg-stone-200 text-stone-500'
                  }`}>3</span>
                  <span>Delivery</span>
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
                  {lastPlacedOrder.gstAmount && lastPlacedOrder.gstAmount > 0 ? (
                    <div className="flex justify-between border-b border-stone-200 pb-2">
                      <span className="text-stone-500">GST ({lastPlacedOrder.gstBreakdown?.gstRate ?? 5}% on taxable items):</span>
                      <span className="font-mono text-stone-900">+₹{lastPlacedOrder.gstAmount.toLocaleString('en-IN')}</span>
                    </div>
                  ) : null}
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
                    onCancelOrder={async (ord) => {
                      const res = await onCancelOrder(ord);
                      if (res.ok) {
                        setLastPlacedOrder((prev) =>
                          prev && prev.id === ord.id
                            ? {
                                ...prev,
                                status: 'Cancelled',
                                cancelledAt: new Date().toISOString(),
                                cancelledBy: 'customer',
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
                    <span>View &amp; Track in My Orders Ledger</span>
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
                  <div className="text-sm font-bold text-stone-900 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-800" />
                    <span>How would you like to pay?</span>
                  </div>
                  <p className="text-xs text-stone-500">
                    Choose your payment option first, then enter your delivery or pickup details.
                  </p>
                </div>

                <div role="radiogroup" aria-label="Payment Option" className="grid grid-cols-1 gap-2.5 text-xs">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === 'cod'}
                    onClick={() => {
                      setPaymentMethod('cod');
                      setValidationError(null);
                    }}
                    className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === 'cod'
                        ? 'bg-emerald-50/80 border-[#06281E] text-emerald-950 ring-1 ring-[#06281E]'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        paymentMethod === 'cod' ? 'border-[#06281E]' : 'border-stone-400 bg-white'
                      }`}
                    >
                      {paymentMethod === 'cod' && (
                        <span className="w-2 h-2 rounded-full bg-[#06281E]" />
                      )}
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0">
                      <Banknote className="w-4 h-4 text-[#06281E]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-900 text-sm">Cash on Delivery (COD)</span>
                        {paymentMethod === 'cod' && (
                          <span className="text-[10px] font-semibold text-[#06281E]">Selected</span>
                        )}
                      </span>
                      <span className="text-[11px] text-stone-500 block leading-snug mt-0.5">
                        Pay with cash when your order arrives or at store pickup
                      </span>
                    </div>
                  </button>

                  <div
                    className={`rounded-xl border transition-colors ${
                      paymentMethod === 'upi'
                        ? 'bg-emerald-50/80 border-[#06281E] text-emerald-950 ring-1 ring-[#06281E]'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-white'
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
                      className="w-full text-left flex items-start gap-3 p-3.5 cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          paymentMethod === 'upi' ? 'border-[#06281E]' : 'border-stone-400 bg-white'
                        }`}
                      >
                        {paymentMethod === 'upi' && (
                          <span className="w-2 h-2 rounded-full bg-[#06281E]" />
                        )}
                      </span>
                      <div className="w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4 text-[#06281E]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-bold text-stone-900 text-sm">Online Payment</span>
                          {paymentMethod === 'upi' && (
                            <span className="text-[10px] font-semibold text-[#06281E]">Selected</span>
                          )}
                        </span>
                        <span className="text-[11px] text-stone-500 block leading-snug mt-0.5">
                          UPI (GPay / PhonePe / Paytm), Debit/Credit Card &amp; NetBanking
                        </span>
                      </div>
                    </button>

                    {paymentMethod === 'upi' && (
                      <div className="px-3.5 pb-3.5 pl-10 space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {(['UPI', 'Card', 'NetBanking'] as const).map((pref) => (
                            <button
                              key={pref}
                              type="button"
                              onClick={() => setOnlinePreference(pref)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                onlinePreference === pref
                                  ? 'bg-[#06281E] border-[#06281E] text-[#F5E1B5]'
                                  : 'bg-white border-stone-300 text-stone-700 hover:border-[#06281E]/50'
                              }`}
                            >
                              {pref === 'UPI' ? 'UPI / GPay / PhonePe' : pref === 'Card' ? 'Debit / Credit Card' : 'NetBanking'}
                            </button>
                          ))}
                        </div>
                        <p className="text-[11px] text-stone-600 bg-white/90 border border-stone-200 rounded-lg px-2.5 py-1.5 leading-snug">
                          Secured by <strong>Razorpay</strong>. After you add delivery details, Razorpay opens to confirm your payment.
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
                    className="text-xs text-stone-500 hover:text-stone-800 underline cursor-pointer"
                  >
                    &larr; Back to item review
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
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-800 block">
                    Fulfillment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-stone-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode('delivery')}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        deliveryMode === 'delivery'
                          ? 'bg-white text-emerald-950 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Free Delivery (≤5 km)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryMode('pickup')}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        deliveryMode === 'pickup'
                          ? 'bg-white text-emerald-950 shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Store Pickup (Free)</span>
                    </button>
                  </div>
                </div>

                {/* Optional Owner Notice Banner */}
                {storeSettings.noticeBanner.trim() && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950 font-medium leading-snug">
                    {storeSettings.noticeBanner}
                  </div>
                )}

                {/* Out-of-zone Pincode Warning */}
                {pincodeChecked && !pincodeInZone && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900 leading-snug flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>
                      Selected pincode <strong>{pincode}</strong> appears outside our 5 km delivery zone. We recommend <strong>Store Pickup</strong> (no delivery beyond 5 km, even paid).
                    </span>
                  </div>
                )}

                {/* 5 km Radius / Store Address Notice */}
                <div className="p-2.5 rounded-lg bg-emerald-50/80 border border-emerald-200 text-[11px] text-emerald-950 leading-relaxed flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    {deliveryMode === 'delivery' ? (
                      <>
                        <strong>Delivery will be within 6 hours.</strong> Free delivery only within 5 km of {SHOP_INFO.address} (strictly no delivery beyond 5 km, even paid). Outside 5 km? Choose Store Pickup.
                      </>
                    ) : (
                      <>
                        <strong>Pickup counter:</strong> {SHOP_INFO.address} ({SHOP_INFO.hours}). Min online order ₹2,000.
                      </>
                    )}
                  </div>
                </div>

                {/* Recipient Details */}
                <div className="space-y-2.5 pt-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
                      <User className="w-3 h-3 text-stone-500" />
                      <span>Full Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mohd. Abdul Rahman"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-lg focus:ring-1 focus:ring-emerald-800 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-stone-500" />
                      <span>Mobile Number *</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. +91 74161 88179"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-stone-50 border border-stone-300 rounded-lg focus:ring-1 focus:ring-emerald-800 focus:outline-none"
                    />
                  </div>

                  {deliveryMode === 'delivery' && (
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-stone-500" />
                          <span>Delivery Address (Home, Banquet or Kitchen) *</span>
                        </label>
                        <textarea
                          required
                          rows={2}
                          placeholder="House / Flat No, Street, Landmark, Area Pincode"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-lg focus:ring-1 focus:ring-emerald-800 focus:outline-none leading-relaxed"
                        />
                      </div>

                      <label className="flex items-start gap-2 text-[11px] text-stone-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={withinFiveKm}
                          onChange={(e) => setWithinFiveKm(e.target.checked)}
                          className="mt-0.5 accent-emerald-800"
                        />
                        <span>I confirm this address is within <strong>5 km</strong> of 19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad. (No delivery beyond 5 km, even paid.)</span>
                      </label>
                    </div>
                  )}

                  {/* Delivery Slot */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-stone-700 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-stone-500" />
                      <span>Preferred Delivery Slot</span>
                    </label>
                    <select
                      value={deliverySlot}
                      onChange={(e) => setDeliverySlot(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-300 rounded-lg focus:ring-1 focus:ring-emerald-800 focus:outline-none"
                    >
                      {availableSlots.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                    {storeSettings.sameDayPaused ? (
                      <p className="text-[11px] text-amber-800">
                        Same-day slots are full today — earliest delivery starts tomorrow morning.
                      </p>
                    ) : (
                      <p className="text-[11px] text-emerald-800">
                        Delivery will be within 6 hours of order confirmation.
                      </p>
                    )}
                  </div>

                  {/* Notes / Instructions */}
                  <div className="space-y-1 pt-1">
                    <label className="text-xs text-stone-600 block">
                      Special Delivery Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ring bell, unload near kitchen entrance"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg focus:ring-1 focus:ring-emerald-800 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Scrollable Bill Summary inside Delivery Step */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-[#FAF9F5] space-y-1.5 text-xs text-stone-600">
                  <div className="flex justify-between gap-2">
                    <span>Groceries Subtotal</span>
                    <span className="font-mono font-semibold text-stone-900 tabular-nums">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {bill.gstEnabled ? (
                    <div className="flex justify-between gap-2">
                      <span>GST ({bill.defaultGstRate}% on taxable items)</span>
                      <span className="font-mono font-semibold text-stone-900 tabular-nums">
                        +₹{bill.gstAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ) : null}
                  {bill.discountAmount > 0 && (
                    <div className="flex justify-between gap-2 text-emerald-800 font-semibold">
                      <span>{bill.discountLabel || 'Discount'}</span>
                      <span className="font-mono tabular-nums">-₹{bill.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span>{deliveryMode === 'pickup' ? 'Store Pickup' : 'Delivery (within 5 km)'}</span>
                    <span className="font-mono font-semibold text-emerald-800">FREE</span>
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
                    className="p-3.5 rounded-xl border border-stone-200 bg-white flex items-start gap-3 justify-between shadow-2xs"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                        <span className="font-mono">{item.product.packageSize}</span>
                        {item.product.isBulk && (
                          <span className="text-amber-800 font-bold bg-amber-100 px-1 rounded text-[10px]">
                            Event Pack
                          </span>
                        )}
                      </div>

                      <h4 className="text-xs sm:text-sm font-bold text-stone-900 truncate mt-0.5">
                        {item.product.name}
                      </h4>

                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-xs font-mono font-bold text-stone-900 tabular-nums">
                          ₹{item.product.price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          each
                        </span>
                        {bill.gstEnabled && (
                          <span className="text-[10px] font-mono text-stone-500">
                            · GST {getProductGstRate(item.product, storeSettings)}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stepper + Total + Remove */}
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className="flex items-center border border-stone-200 rounded-md bg-stone-50 h-7">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                          className="w-6 h-full flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-l transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-mono font-bold text-stone-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                          className="w-6 h-full flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 rounded-r transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold font-mono text-emerald-950 tabular-nums">
                          ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id)}
                          className="text-stone-400 hover:text-red-600 p-0.5 transition-colors cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="text-right pt-1">
                  <button
                    onClick={onClearCart}
                    className="text-[11px] text-stone-400 hover:text-stone-700 underline cursor-pointer"
                  >
                    Clear all items
                  </button>
                </div>

                {containsBulk && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                    <strong>Delivery Note:</strong> Large event sacks will be dispatched directly from our store godown via delivery vehicle.
                  </div>
                )}

                {/* Minimum ₹2,000 Online Order Progress Bar (scrolls with items, never covers screen) */}
                <div
                  className={`p-3 rounded-xl border text-[11px] space-y-1.5 ${
                    meetsMinimum
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="min-w-0">
                      {meetsMinimum
                        ? 'Online order & free delivery (≤5 km) unlocked'
                        : `Add ₹${remainingForMin.toLocaleString('en-IN')} more for online order & delivery`}
                    </span>
                    <span className="font-mono text-[10px] shrink-0 tabular-nums">
                      ₹{subtotal.toLocaleString('en-IN')} / ₹{MIN_ONLINE_ORDER.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <progress
                    value={minProgressPct}
                    max={100}
                    aria-label="Minimum order progress"
                    className={`w-full h-1.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-white/80 ${
                      meetsMinimum
                        ? 'accent-emerald-700 [&::-webkit-progress-value]:bg-emerald-700 [&::-moz-progress-bar]:bg-emerald-700'
                        : 'accent-amber-500 [&::-webkit-progress-value]:bg-amber-500 [&::-moz-progress-bar]:bg-amber-500'
                    }`}
                  />
                  <p className="text-[10px] opacity-90 leading-snug">
                    {meetsMinimum
                      ? 'Delivery within 6 hours · Free strictly within 5 km only (no delivery beyond 5 km, even paid).'
                      : 'Orders below ₹2,000 are not accepted online. Please visit our store at 19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad (7:00 AM – 10:00 PM).'}
                  </p>
                </div>

                {/* Scrollable Full Bill Breakdown */}
                <div className="p-3.5 rounded-xl border border-stone-200 bg-[#FAF9F5] space-y-1.5 text-xs text-stone-600">
                  <div className="flex justify-between gap-2">
                    <span>Groceries Subtotal</span>
                    <span className="font-mono font-semibold text-stone-900 tabular-nums">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {bill.gstEnabled ? (
                    <>
                      {bill.zeroRatedSubtotal > 0 && (
                        <div className="flex justify-between gap-2 text-[11px] text-stone-500">
                          <span>Atta &amp; Pulses (0% GST)</span>
                          <span className="font-mono tabular-nums">₹{bill.zeroRatedSubtotal.toLocaleString('en-IN')} · ₹0 GST</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span>GST ({bill.defaultGstRate}% on other items)</span>
                        <span className="font-mono font-semibold text-stone-900 tabular-nums">
                          +₹{bill.gstAmount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between gap-2 text-[11px] text-stone-500">
                      <span>GST</span>
                      <span className="font-mono">Not applied</span>
                    </div>
                  )}
                  {bill.discountAmount > 0 && (
                    <div className="flex justify-between gap-2 text-emerald-800 font-semibold">
                      <span>{bill.discountLabel || 'Discount'}</span>
                      <span className="font-mono tabular-nums">-₹{bill.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span>{meetsMinimum ? (deliveryMode === 'pickup' ? 'Store Pickup' : 'Delivery (within 5 km)') : 'Online Order & Delivery'}</span>
                    <span className={`font-mono font-semibold ${meetsMinimum ? 'text-emerald-800' : 'text-amber-700'}`}>
                      {meetsMinimum ? 'FREE' : 'Min ₹2,000'}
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
            <div className="px-4 py-3 border-t border-stone-200 bg-[#FAF9F5] space-y-2 shrink-0">
              {storeSettings.onlineOrderingPaused && (
                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900 font-medium leading-snug">
                  Online ordering is temporarily paused. Please visit {SHOP_INFO.address} or call {SHOP_INFO.phones[0]}.
                </div>
              )}

              {validationError && (
                <div role="alert" className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[11px] font-medium leading-snug">
                  {validationError}
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="shrink-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500 leading-none">
                    Total
                  </div>
                  <div className="text-base font-bold font-mono text-emerald-950 tabular-nums leading-tight mt-0.5">
                    ₹{grandTotal.toLocaleString('en-IN')}
                  </div>
                  <div className={`text-[10px] font-semibold leading-none mt-0.5 ${meetsMinimum ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {meetsMinimum ? 'Free ≤5 km' : `Min ₹${MIN_ONLINE_ORDER.toLocaleString('en-IN')}`}
                  </div>
                </div>

                {checkoutStep === 'cart' ? (
                  <button
                    type="button"
                    disabled={!meetsMinimum || storeSettings.onlineOrderingPaused}
                    onClick={handleProceedToCheckout}
                    className={`flex-1 py-3 px-3.5 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap ${
                      meetsMinimum && !storeSettings.onlineOrderingPaused
                        ? 'bg-emerald-900 hover:bg-emerald-950 text-white cursor-pointer active:scale-98'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {storeSettings.onlineOrderingPaused ? (
                      <span>Orders Paused</span>
                    ) : meetsMinimum ? (
                      <>
                        <span>Choose Payment</span>
                        <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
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
                    className={`flex-1 py-3 px-3.5 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap ${
                      meetsMinimum && !storeSettings.onlineOrderingPaused
                        ? 'bg-emerald-900 hover:bg-emerald-950 text-white cursor-pointer active:scale-98'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Next: Delivery</span>
                    <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="in-app-checkout-form"
                    disabled={!meetsMinimum || storeSettings.onlineOrderingPaused || paymentStage !== 'idle'}
                    className={`flex-1 py-3 px-3.5 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap ${
                      meetsMinimum && !storeSettings.onlineOrderingPaused && paymentStage === 'idle'
                        ? 'bg-emerald-900 hover:bg-emerald-950 text-white cursor-pointer active:scale-98'
                        : 'bg-stone-200 text-stone-600 cursor-not-allowed'
                    }`}
                  >
                    {paymentStage !== 'idle' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>
                          {paymentStage === 'creating'
                            ? 'Starting...'
                            : paymentStage === 'opening'
                            ? 'Opening...'
                            : 'Verifying...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>
                          {paymentMethod === 'cod' ? 'Place Order (COD)' : 'Pay Online'}
                        </span>
                      </>
                    )}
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
