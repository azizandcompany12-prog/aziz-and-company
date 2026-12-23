import React from 'react';
import { X, Heart, PackageCheck, MapPin, ShoppingBag, FileText, Trash2, Shield } from 'lucide-react';
import { Product, Order, WeddingQuoteRecord } from '../types';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: string;
  onOpenLocation: () => void;
  orders: Order[];
  quotes: WeddingQuoteRecord[];
  wishlistProducts: Product[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onOpenOrders: (tab: 'orders' | 'quotes') => void;
  onOpenOwner?: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  location,
  onOpenLocation,
  orders,
  quotes,
  wishlistProducts,
  onToggleWishlist,
  onAddToCart,
  onOpenOrders,
  onOpenOwner
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-stone-200 overflow-hidden max-h-[88vh] flex flex-col">
        <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="px-5 py-4 bg-[#06281E] text-white flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#F5E1B5]">
              My Account &amp; Saved
            </h3>
            <p className="text-[11px] text-emerald-100/75">
              Orders, quotes &amp; favorite dry fruits saved on this device
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-emerald-100 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer"
            aria-label="Close account panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Quick Summary Cards */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOrders('orders');
              }}
              className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-[#06281E] text-left transition-colors cursor-pointer"
            >
              <PackageCheck className="w-4 h-4 text-[#06281E] mb-1.5" />
              <div className="text-lg font-bold font-mono text-stone-900 tabular-nums">
                {orders.length}
              </div>
              <div className="text-[11px] text-stone-500">Placed Orders</div>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOrders('quotes');
              }}
              className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 hover:border-[#06281E] text-left transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#9E6B24] mb-1.5" />
              <div className="text-lg font-bold font-mono text-stone-900 tabular-nums">
                {quotes.length}
              </div>
              <div className="text-[11px] text-stone-500">Wedding Quotes</div>
            </button>
          </div>

          {/* Delivery Location */}
          <div className="p-3.5 rounded-xl bg-[#EBF3EE] border border-emerald-900/15 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#06281E] shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] text-stone-500">Delivery Location</div>
                <div className="text-xs font-bold text-[#06281E] truncate">{location}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLocation();
              }}
              className="text-xs font-semibold text-[#06281E] underline shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>

          {/* Wishlist Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
                <span>Saved Items ({wishlistProducts.length})</span>
              </h4>
            </div>

            {wishlistProducts.length === 0 ? (
              <p className="text-xs text-stone-500 bg-stone-50 border border-dashed border-stone-200 rounded-xl p-4 text-center">
                Tap the heart icon on any Best Seller product to save it here for quick reordering.
              </p>
            ) : (
              <div className="space-y-2.5">
                {wishlistProducts.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-stone-200 flex items-center gap-3 bg-white"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover bg-stone-50 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-stone-900 truncate">
                        {item.shortName || item.name}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {item.packageSize} · <span className="font-mono font-bold text-rose-700">₹{item.price.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAddToCart(item, 1)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#06281E] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(item.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Remove from saved"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {onOpenOwner && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOwner();
              }}
              className="w-full p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-[#EBF3EE] hover:border-[#06281E]/30 flex items-center justify-between text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#06281E]" />
                <span>Store Owner Dashboard</span>
              </span>
              <span className="text-[11px] text-[#06281E]">PIN Login →</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
