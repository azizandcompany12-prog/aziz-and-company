import React, { useEffect } from 'react';
import { Bell, X, PackageCheck, Tag, Megaphone, ArrowRight } from 'lucide-react';
import { Order, StoreSettings } from '../types';
import { SHOP_INFO } from '../lib/deliveryZone';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  storeSettings: StoreSettings;
  orders: Order[];
  onOpenOfferPopup: () => void;
  onOpenOrders: () => void;
}

function formatShortStatus(order: Order): string {
  if (order.status === 'Out for Delivery' && order.deliveryMode === 'pickup') {
    return 'Ready for Pickup';
  }
  if (order.status === 'Delivered' && order.deliveryMode === 'pickup') {
    return 'Picked Up';
  }
  return order.status;
}

function statusDotClass(status: Order['status']): string {
  if (status === 'Delivered') return 'bg-emerald-600';
  if (status === 'Out for Delivery') return 'bg-amber-500';
  if (status === 'Packing at Godown') return 'bg-sky-600';
  if (status === 'Cancelled') return 'bg-rose-500';
  return 'bg-[#06281E]';
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  storeSettings,
  orders,
  onOpenOfferPopup,
  onOpenOrders,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasOffer = Boolean(storeSettings.offerPopupEnabled && storeSettings.offerPopupImage?.trim());
  const noticeText = storeSettings.onlineOrderingPaused
    ? `Online ordering is temporarily paused. Please call ${SHOP_INFO.phones[0]}.`
    : storeSettings.noticeBanner?.trim() || '';
  const recentOrders = orders.slice(0, 5);
  const hasAnything = hasOffer || Boolean(noticeText) || recentOrders.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/60"
      role="dialog"
      aria-modal="true"
      aria-label="Store Updates and Notifications"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-sm bg-white h-full shadow-2xl flex flex-col border-l border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#05231A] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#EBC986]" />
            <h2 className="font-serif text-lg font-bold tracking-wide">Store Updates</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="w-9 h-9 rounded-lg text-emerald-100 hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!hasAnything ? (
            <div className="py-16 px-4 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EBF3EE] text-[#06281E] flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-stone-900">All caught up</p>
              <p className="text-xs text-stone-500 leading-relaxed">
                New store offers, shop notices, and your order status updates will appear here.
              </p>
            </div>
          ) : (
            <>
              {hasOffer && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOfferPopup();
                  }}
                  className="w-full text-left rounded-2xl border-2 border-amber-300 bg-amber-50 p-3.5 hover:bg-amber-100/80 transition-colors cursor-pointer flex items-center gap-3"
                >
                  <img
                    src={storeSettings.offerPopupImage}
                    alt={storeSettings.offerPopupTitle || 'Special offer'}
                    className="w-16 h-16 rounded-xl object-cover border border-amber-200 bg-white shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-amber-900">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Active Offer</span>
                    </div>
                    <p className="text-sm font-bold text-stone-900 line-clamp-2">
                      {storeSettings.offerPopupTitle?.trim() || 'Tap to view current store offer'}
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-amber-900 shrink-0" />
                </button>
              )}

              {noticeText && (
                <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-4 flex items-start gap-3">
                  <Megaphone className="w-5 h-5 text-[#06281E] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Shop Notice
                    </div>
                    <p className="text-sm text-stone-800 leading-relaxed">{noticeText}</p>
                  </div>
                </div>
              )}

              {recentOrders.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                      Your Order Updates
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenOrders();
                      }}
                      className="text-xs font-bold text-[#06281E] hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {recentOrders.map((order) => (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenOrders();
                        }}
                        className="w-full text-left rounded-2xl border border-stone-200 bg-white hover:border-[#06281E] p-3.5 transition-colors cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-sm font-bold text-stone-900">
                            <span className={`w-2.5 h-2.5 rounded-full ${statusDotClass(order.status)}`} />
                            <span>{formatShortStatus(order)}</span>
                          </span>
                          <span className="text-xs font-mono text-stone-500">{order.id}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-stone-600">
                          <span className="inline-flex items-center gap-1.5">
                            <PackageCheck className="w-4 h-4 text-[#06281E]" />
                            <span>{order.items.length} item{order.items.length === 1 ? '' : 's'}</span>
                          </span>
                          <span className="text-sm font-mono font-bold text-[#06281E] tabular-nums">
                            ₹{order.grandTotal.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-4 py-3 border-t border-stone-100 bg-stone-50 text-xs text-stone-600 text-center font-medium">
          {SHOP_INFO.name} · {SHOP_INFO.hours}
        </div>
      </aside>
    </div>
  );
};
