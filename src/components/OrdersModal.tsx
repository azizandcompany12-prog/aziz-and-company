import React, { useState } from 'react';
import { X, PackageCheck, Clock, MapPin, Phone, Receipt, Printer, CheckCircle, Truck, FileText, ChevronRight, RotateCcw, XCircle, ZoomIn, ExternalLink } from 'lucide-react';
import { Order, WeddingQuoteRecord } from '../types';
import { formatPaymentLabel, SHOP_INFO, getBaseProductGstRate } from '../lib/deliveryZone';
import { OrderCancelControl } from './OrderCancelControl';
import { BillPhotoLightbox } from './BillPhotoLightbox';

interface OrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  quotes: WeddingQuoteRecord[];
  activeTabDefault?: 'orders' | 'quotes';
  onRepeatOrder?: (order: Order) => void;
  onCancelOrder?: (order: Order, reason?: string) => Promise<{ ok: boolean; errorMessage?: string }>;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({
  isOpen,
  onClose,
  orders,
  quotes,
  activeTabDefault = 'orders',
  onRepeatOrder,
  onCancelOrder
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'quotes'>(activeTabDefault);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders.length > 0 ? orders[0].id : null
  );
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(
    quotes.length > 0 ? quotes[0].id : null
  );
  const [lightboxQuote, setLightboxQuote] = useState<WeddingQuoteRecord | null>(null);

  if (!isOpen) return null;

  const currentOrder = orders.find(o => o.id === selectedOrderId) || orders[0];
  const currentQuote = quotes.find(q => q.id === selectedQuoteId) || quotes[0];

  const handlePrint = () => {
    window.print();
  };

  const getStatusStep = (status: Order['status']) => {
    switch (status) {
      case 'Confirmed': return 1;
      case 'Packing at Godown': return 2;
      case 'Out for Delivery': return 3;
      case 'Delivered': return 4;
      case 'Cancelled': return 0;
      default: return 1;
    }
  };

  const getOrderPillClass = (status: Order['status']) => {
    if (status === 'Cancelled') return 'bg-rose-100 text-rose-800';
    if (status === 'Delivered') return 'bg-emerald-100 text-emerald-900';
    if (status === 'Out for Delivery') return 'bg-sky-100 text-sky-900';
    if (status === 'Packing at Godown') return 'bg-amber-100 text-amber-900';
    return 'bg-emerald-100 text-emerald-800';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl max-w-4xl w-full border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Top Bar */}
        <div className="px-6 py-4 border-b border-stone-200 bg-[#FAF9F5] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center font-bold">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-stone-900">
                In-App Order &amp; Quotation Ledger
              </h2>
              <p className="text-xs text-stone-500">
                Track live godown fulfillment, view digital invoices, and manage event orders
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-stone-800 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs: Orders vs Quotes */}
        <div className="px-6 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-3.5 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === 'orders'
                  ? 'border-[#06281E] text-[#06281E]'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <PackageCheck className="w-4 h-4" />
              <span>Grocery Orders ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('quotes')}
              className={`py-3.5 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === 'quotes'
                  ? 'border-[#06281E] text-[#06281E]'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Wedding Bulk Quotes ({quotes.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-stone-500" />
            <span>Print / Save Tax Slip</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {activeTab === 'orders' ? (
            orders.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 mx-auto flex items-center justify-center">
                  <PackageCheck className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-lg font-bold text-stone-800">
                  No Orders Placed Yet
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Add items from Daily Essentials or Wedding Bulk to place your order directly in the app.
                </p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-950 transition-colors"
                >
                  Browse Groceries
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Orders List Sidebar (4 cols on lg) */}
                <div className="lg:col-span-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 px-1 font-mono">
                    Recent Placed Orders
                  </h3>
                  {orders.map((o) => {
                    const isSelected = o.id === (currentOrder?.id);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSelectedOrderId(o.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-emerald-50/80 border-emerald-800 shadow-xs ring-1 ring-emerald-800'
                            : 'bg-stone-50 border-stone-200 hover:bg-white hover:border-stone-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-sm text-stone-900">
                              {o.id}
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded font-bold ${getOrderPillClass(o.status)}`}>
                              {o.status}
                            </span>
                          </div>
                          <div className="text-xs text-stone-600 mt-1 flex items-center gap-1.5">
                            <span>{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            <span>·</span>
                            <span>{o.items.length} items</span>
                          </div>
                          <div className="text-base font-bold font-mono text-[#06281E] mt-1 tabular-nums">
                            ₹{o.grandTotal.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <ChevronRight className={`w-5 h-5 shrink-0 ${isSelected ? 'text-[#06281E]' : 'text-stone-400'}`} />
                      </button>
                    );
                  })}
                </div>

                {/* Selected Order Detailed Receipt & Tracking (8 cols) */}
                {currentOrder && (
                  <div className="lg:col-span-8 bg-stone-50 rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-6">
                    
                    {/* Header info */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-stone-500">Order ID:</span>
                          <span className="text-sm font-mono font-bold text-emerald-950">{currentOrder.id}</span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Placed on {new Date(currentOrder.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2">
                        <div className="text-left sm:text-right">
                          <span className="text-xs text-stone-500 block">Total Amount</span>
                          <span className="text-2xl font-bold font-mono text-[#06281E] tabular-nums">
                            ₹{currentOrder.grandTotal.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-emerald-700 block font-bold">
                            {formatPaymentLabel(currentOrder.paymentMethod)}
                            {currentOrder.paymentStatus === 'paid' && ' · Paid'}
                          </span>
                          {currentOrder.razorpayPaymentId && (
                            <span className="text-xs font-mono text-stone-500 block">
                              Ref: {currentOrder.razorpayPaymentId}
                            </span>
                          )}
                        </div>
                        {onRepeatOrder && currentOrder.items.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              onRepeatOrder(currentOrder);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold cursor-pointer active:scale-95 transition-colors shadow-xs"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Order Again</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Order Timeline Progress */}
                    <div className="space-y-3 bg-white p-4 rounded-xl border border-stone-200">
                      <div className="flex items-center justify-between text-sm font-bold text-stone-900">
                        <span className="flex items-center gap-1.5">
                          {currentOrder.status === 'Cancelled' ? (
                            <XCircle className="w-4 h-4 text-rose-600" />
                          ) : (
                            <Truck className="w-4 h-4 text-emerald-700" />
                          )}
                          <span>Order Status</span>
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${getOrderPillClass(currentOrder.status)}`}>
                          {currentOrder.status}
                        </span>
                      </div>

                      {currentOrder.status !== 'Cancelled' && (
                        <>
                          {/* 4-step progress bar */}
                          <div className="grid grid-cols-4 gap-2 pt-2 text-center text-xs font-medium text-stone-600">
                            {[
                              { title: '1. Confirmed', desc: 'Order logged' },
                              { title: '2. Packing', desc: 'Being packed' },
                              { title: currentOrder.deliveryMode === 'pickup' ? '3. Ready' : '3. On the Way', desc: currentOrder.deliveryMode === 'pickup' ? 'Visit store' : 'Van en-route' },
                              { title: currentOrder.deliveryMode === 'pickup' ? '4. Picked Up' : '4. Delivered', desc: 'Completed' },
                            ].map((step, idx) => {
                              const currentStepNum = getStatusStep(currentOrder.status);
                              const isDone = currentStepNum >= idx + 1;
                              const isCurrent = currentStepNum === idx + 1;

                              return (
                                <div key={idx} className="space-y-1">
                                  <div
                                    className={`h-2 rounded-full transition-colors ${
                                      isDone ? 'bg-[#06281E]' : 'bg-stone-200'
                                    }`}
                                  />
                                  <span className={`block leading-tight ${isCurrent ? 'text-[#06281E] font-bold' : isDone ? 'text-stone-800 font-semibold' : 'text-stone-400'}`}>
                                    {step.title}
                                  </span>
                                  <span className="block text-[11px] text-stone-500 hidden sm:block">
                                    {step.desc}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="pt-2 border-t border-stone-100 text-xs sm:text-sm text-stone-600 flex items-center justify-between">
                            <span>Expected Delivery:</span>
                            <span className="font-bold text-stone-900">{currentOrder.estimatedDelivery}</span>
                          </div>
                        </>
                      )}

                      {onCancelOrder && (
                        <div className="pt-2">
                          <OrderCancelControl order={currentOrder} onCancelOrder={onCancelOrder} />
                        </div>
                      )}
                    </div>

                    {/* Itemized Table */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700 font-mono">
                        Itemized Grocery Bill
                      </h4>
                      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-stone-100/80 text-stone-600 border-b border-stone-200 text-[11px] font-mono uppercase">
                            <tr>
                              <th className="py-2.5 px-3">Item Description</th>
                              <th className="py-2.5 px-3">Qty</th>
                              <th className="py-2.5 px-3">Rate</th>
                              <th className="py-2.5 px-3 text-right">Line Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {currentOrder.items.map((item, idx) => (
                              <tr key={idx} className="hover:bg-stone-50">
                                <td className="py-2.5 px-3">
                                  <span className="font-semibold text-stone-900 block">{item.product.name}</span>
                                  <span className="text-[11px] text-stone-500">
                                    {item.product.packageSize}
                                    {(currentOrder.gstAmount !== undefined || currentOrder.gstEnabled !== undefined) &&
                                      ` · GST ${
                                        currentOrder.gstEnabled === false
                                          ? 0
                                          : getBaseProductGstRate(item.product, currentOrder.gstBreakdown?.gstRate ?? 5)
                                      }%`}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-mono font-bold text-stone-800 tabular-nums">
                                  {item.quantity}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-stone-600 tabular-nums">
                                  ₹{item.product.price.toLocaleString('en-IN')}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold text-stone-900 tabular-nums">
                                  ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="bg-stone-50 border-t border-stone-200 text-xs font-semibold">
                            <tr>
                              <td colSpan={3} className="py-2 px-3 text-stone-600">Subtotal</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">₹{currentOrder.subtotal.toLocaleString('en-IN')}</td>
                            </tr>
                            {currentOrder.gstBreakdown && currentOrder.gstBreakdown.zeroRatedSubtotal > 0 && (
                              <tr>
                                <td colSpan={3} className="py-1.5 px-3 text-stone-500 font-normal">Atta &amp; Pulses (0% GST)</td>
                                <td className="py-1.5 px-3 text-right font-mono font-normal text-stone-500 tabular-nums">
                                  ₹{currentOrder.gstBreakdown.zeroRatedSubtotal.toLocaleString('en-IN')}
                                </td>
                              </tr>
                            )}
                            {currentOrder.gstAmount && currentOrder.gstAmount > 0 ? (
                              <tr>
                                <td colSpan={3} className="py-1.5 px-3 text-stone-600">
                                  GST ({currentOrder.gstBreakdown?.gstRate ?? 5}% on taxable items)
                                </td>
                                <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                  +₹{currentOrder.gstAmount.toLocaleString('en-IN')}
                                </td>
                              </tr>
                            ) : null}
                            {currentOrder.discountAmount && currentOrder.discountAmount > 0 ? (
                              <tr className="text-emerald-800">
                                <td colSpan={3} className="py-1.5 px-3">
                                  {currentOrder.discountLabel || 'Discount'}
                                </td>
                                <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                  -₹{currentOrder.discountAmount.toLocaleString('en-IN')}
                                </td>
                              </tr>
                            ) : null}
                            <tr>
                              <td colSpan={3} className="py-2 px-3 text-stone-600">Delivery Logistics</td>
                              <td className="py-2 px-3 text-right font-mono text-emerald-800 tabular-nums">
                                {currentOrder.deliveryFee === 0 ? 'FREE' : `₹${currentOrder.deliveryFee}`}
                              </td>
                            </tr>
                            <tr className="border-t border-stone-300 font-bold text-sm text-stone-900">
                              <td colSpan={3} className="py-2.5 px-3">Grand Total Payable</td>
                              <td className="py-2.5 px-3 text-right font-mono text-emerald-950 tabular-nums">
                                ₹{currentOrder.grandTotal.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>

                    {/* Customer & Delivery Address Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-white p-4 rounded-xl border border-stone-200">
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider font-mono">
                          Recipient Details
                        </span>
                        <div className="font-semibold text-stone-900">{currentOrder.customerName}</div>
                        <div className="font-mono text-stone-600 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-stone-400" />
                          <span>{currentOrder.customerPhone}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider font-mono">
                          Fulfillment Address &amp; Slot
                        </span>
                        <div className="flex items-start gap-1 text-stone-700">
                          <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                          <span>
                            {currentOrder.deliveryMode === 'pickup' 
                              ? 'Self Store Pickup at 19-3-543/1/14, Alinagar, Jahanuma Road, Hyderabad' 
                              : (currentOrder.customerAddress || 'Pinned Map Location')}
                          </span>
                        </div>
                        {currentOrder.deliveryMode === 'delivery' &&
                          currentOrder.deliveryMapUrl &&
                          /^https:\/\/www\.google\.com\/maps/i.test(currentOrder.deliveryMapUrl) && (
                            <a
                              href={currentOrder.deliveryMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06281E] hover:underline pt-0.5"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>
                                Open Delivery Pin
                                {typeof currentOrder.deliveryDistanceKm === 'number'
                                  ? ` (${currentOrder.deliveryDistanceKm.toFixed(1)} km)`
                                  : ''}
                              </span>
                            </a>
                          )}
                        <div className="text-stone-500 flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="w-3 h-3" />
                          <span>Slot: {currentOrder.deliverySlot}</span>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )
          ) : (
            /* Wedding Bulk Quotes Ledger */
            quotes.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 mx-auto flex items-center justify-center">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="font-serif text-lg font-bold text-stone-800">
                  No Wedding Bulk Quotes Requested Yet
                </h3>
                <p className="text-xs text-stone-500 max-w-sm mx-auto">
                  Use the Wedding Bulk section or Estimator to generate an official catering quotation.
                </p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-emerald-900 text-white text-xs font-semibold hover:bg-emerald-950 transition-colors"
                >
                  Create Wedding Quote
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {quotes.map((q) => (
                    <div
                      key={q.id}
                      className="p-5 rounded-2xl border border-stone-200 bg-stone-50 space-y-3 hover:border-emerald-800 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-[#06281E]">
                          {q.id}
                        </span>
                        <span className="text-xs px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold">
                          {q.status}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-serif text-base font-bold text-stone-900">
                          {q.menuType}
                        </h4>
                        <div className="flex items-center gap-2 text-xs text-stone-500 mt-1">
                          <span>{q.guestCount} Guests</span>
                          <span>·</span>
                          <span>Event: {q.eventDate}</span>
                        </div>
                      </div>

                      <div className="p-3 bg-white rounded-lg border border-stone-200 text-xs space-y-2">
                        {q.attachedListPhoto && (
                          <button
                            type="button"
                            onClick={() => setLightboxQuote(q)}
                            className="w-full flex items-center gap-2.5 pb-2 border-b border-stone-100 text-left cursor-pointer group"
                          >
                            <div className="relative w-14 h-14 rounded-md overflow-hidden border border-stone-200 shrink-0">
                              <img
                                src={q.attachedListPhoto}
                                alt="Original scanned paper slip"
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-stone-950/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <ZoomIn className="w-4 h-4 text-white" />
                              </span>
                            </div>
                            <div className="text-[11px] text-stone-600">
                              <span className="font-semibold text-[#06281E] group-hover:underline block">Original bill photo attached (click to view)</span>
                              <span>Saved with this quote for shopkeeper verification</span>
                            </div>
                          </button>
                        )}
                        <span className="text-stone-400 text-[10px] font-mono uppercase block">
                          Grocery Raw Material List:
                        </span>
                        <pre className="font-mono text-[11px] whitespace-pre-wrap max-h-24 overflow-y-auto text-stone-700">
                          {q.customGroceryList}
                        </pre>
                      </div>

                      <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-xs">
                        <span className="text-stone-500">Contact: {q.fullName} ({q.phoneNumber})</span>
                        <span className="font-bold text-emerald-800">
                          Custom Rate on Request
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-stone-200 bg-[#FAF9F5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-[11px] text-stone-500">
            {SHOP_INFO.name} · {SHOP_INFO.address} · <span className="font-mono">GSTIN: {SHOP_INFO.gstin}</span> · <span className="font-mono">FSSAI: {SHOP_INFO.fssai}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer"
          >
            Close Viewer
          </button>
        </div>

      </div>

      {lightboxQuote?.attachedListPhoto && (
        <BillPhotoLightbox
          isOpen={Boolean(lightboxQuote)}
          onClose={() => setLightboxQuote(null)}
          imageUrl={lightboxQuote.attachedListPhoto}
          title={`Bill Photo · ${lightboxQuote.id}`}
          subtitle={`${lightboxQuote.fullName} · ${lightboxQuote.guestCount} guests`}
          digitalBillText={lightboxQuote.customGroceryList}
          downloadName={`azizco-bill-${lightboxQuote.id}.jpg`}
        />
      )}
    </div>
  );
};
