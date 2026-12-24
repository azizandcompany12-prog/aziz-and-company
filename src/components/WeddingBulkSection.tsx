import React, { useState, useMemo } from 'react';
import { Package, ShieldAlert, ShoppingBag, Plus, Minus, ArrowRight, Truck, Sparkles } from 'lucide-react';
import { Product, StoreSettings } from '../types';
import { DEFAULT_STORE_SETTINGS, SHOP_INFO, getProductGstRate } from '../lib/deliveryZone';

interface WeddingBulkSectionProps {
  products: Product[];
  cartQuantities?: Record<string, number>;
  storeSettings?: StoreSettings;
  onAddToCart: (product: Product, quantity: number) => void;
  onUpdateQuantity?: (productId: string, quantity: number) => void;
  onSelectForQuote: (productName: string) => void;
  onNavigateToEstimator: () => void;
  onOpenProduct?: (productId: string) => void;
}

type FunctionFilter = 'all' | 'spices' | 'rice' | 'dry-fruits' | 'oil-ghee' | 'fruits-drinks' | 'kitchen';

function getFunctionGroup(p: Product): Exclude<FunctionFilter, 'all'> {
  const id = p.id.toLowerCase();
  if (id.includes('zeera') || id.includes('dalchini') || id.includes('elaichi') || id.includes('laung')) return 'spices';
  if (id.includes('grain') || id.includes('abida') || id.includes('basmati')) return 'rice';
  if (id.includes('kaju') || id.includes('badam') || id.includes('qurbani') || id.includes('pista')) return 'dry-fruits';
  if (id.includes('oil') || id.includes('ghee')) return 'oil-ghee';
  if (id.includes('fruit') || id.includes('pineapple') || id.includes('mango') || id.includes('crush')) return 'fruits-drinks';
  return 'kitchen';
}

const FUNCTION_TABS: { id: FunctionFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'spices', label: 'Spices' },
  { id: 'rice', label: 'Rice' },
  { id: 'dry-fruits', label: 'Dry Fruits' },
  { id: 'oil-ghee', label: 'Oil & Ghee' },
  { id: 'fruits-drinks', label: 'Fruits & Drinks' },
  { id: 'kitchen', label: 'Kitchen' }
];

export const WeddingBulkSection: React.FC<WeddingBulkSectionProps> = React.memo(({
  products,
  cartQuantities = {},
  storeSettings = DEFAULT_STORE_SETTINGS,
  onAddToCart,
  onUpdateQuantity,
  onSelectForQuote,
  onNavigateToEstimator,
  onOpenProduct
}) => {
  const [activeFilter, setActiveFilter] = useState<FunctionFilter>('all');

  const bulkProducts = useMemo(() => products.filter(p => p.isBulk), [products]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: bulkProducts.length };
    for (const p of bulkProducts) {
      const grp = getFunctionGroup(p);
      counts[grp] = (counts[grp] || 0) + 1;
    }
    return counts;
  }, [bulkProducts]);

  const visibleProducts = useMemo(() => {
    if (activeFilter === 'all') return bulkProducts;
    return bulkProducts.filter(p => getFunctionGroup(p) === activeFilter);
  }, [bulkProducts, activeFilter]);

  return (
    <section
      id="wedding-bulk"
      className="py-10 sm:py-16 bg-[#052e24] text-white relative overflow-hidden border-b border-emerald-900"
    >

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Functions &amp; Events · {bulkProducts.length} Items</span>
          </div>

          <h2 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-amber-50 tracking-tight text-balance">
            Function Essentials
          </h2>

          <p className="text-emerald-100/80 text-xs sm:text-base leading-relaxed">
            Dedicated function &amp; catering essentials at direct store rates—tap any filter below to jump straight to what you need.
          </p>

          <div className="pt-1 flex flex-wrap justify-center gap-3 text-[11px] sm:text-xs text-amber-200/90 font-medium">
            <span className="flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-amber-400" /> Free Delivery ≤5 km (Min ₹2,500)
            </span>
            <span className="hidden sm:inline">·</span>
            <span className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-amber-400" /> Fresh Graded Spices &amp; Sealed Tins
            </span>
            <span className="hidden sm:inline">·</span>
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Store Pickup Available
            </span>
          </div>
        </div>

        {/* Feature Banner: Quick Estimator CTA */}
        <div className="mb-6 sm:mb-8 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-emerald-900/90 to-emerald-950/80 border border-amber-500/40 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-0.5 text-center sm:text-left">
            <div className="text-amber-400 font-serif font-bold text-base sm:text-lg">
              Planning a Feast for 100 to 2,000 Guests?
            </div>
            <p className="text-xs text-stone-300 max-w-xl">
              Enter your guest count &amp; menu to calculate exact function quantities automatically.
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateToEstimator}
            className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs sm:text-sm font-bold shadow-md transition-colors active:scale-95 cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>Open Planner</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Quick One-Tap Filter Tabs */}
        <div className="mb-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FUNCTION_TABS.map((tab) => {
            const count = tabCounts[tab.id] || 0;
            if (tab.id !== 'all' && count === 0) return null;
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 border ${
                  active
                    ? 'bg-amber-400 text-stone-950 border-amber-300 shadow-sm'
                    : 'bg-emerald-950/70 text-emerald-100 border-emerald-800 hover:border-amber-400/50'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`font-mono text-[10px] ${active ? 'text-stone-800' : 'text-amber-300/80'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] sm:text-xs text-emerald-100/70 mb-4">
          {SHOP_INFO.imageDisclaimer}
        </p>

        {/* Function Products Grid (2-col mobile, 3-col desktop — FSSAI card after every 2nd product gives full rows) */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5 lg:gap-6">
          {visibleProducts.map((product, idx) => {
            const qtyInCart = cartQuantities[product.id] || 0;
            const gstRate = getProductGstRate(product, storeSettings);
            const isEdgeToEdgePhoto =
              product.image.includes('item_shah_zeera') ||
              product.image.includes('item_cinnamon_only') ||
              product.image.includes('item_cloves_only');

            return (
              <React.Fragment key={product.id}>
              <div
                className="rounded-xl sm:rounded-2xl bg-[#032019] border border-emerald-800/80 overflow-hidden hover:border-amber-400/60 transition-colors duration-200 flex flex-col justify-between group shadow-md"
              >
                {/* Visual Image */}
                <button
                  type="button"
                  onClick={() => onOpenProduct?.(product.id)}
                  aria-label={`View details for ${product.name}`}
                  className={`relative block w-full text-left aspect-square sm:aspect-16/10 overflow-hidden cursor-pointer focus:outline-none ${
                    isEdgeToEdgePhoto ? 'bg-emerald-950/50' : 'bg-white'
                  }`}
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full md:group-hover:scale-[1.03] transition-transform duration-200 ease-out ${
                      isEdgeToEdgePhoto
                        ? 'object-cover opacity-95 group-hover:opacity-100'
                        : 'object-contain p-2 sm:p-3'
                    }`}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      if (!target.dataset.triedFallback) {
                        target.dataset.triedFallback = 'true';
                        target.src = '/images/wedding_bulk_supplies.jpg';
                      }
                    }}
                  />

                  <span className="absolute top-2 left-2 bg-stone-950/90 text-amber-300 text-[9px] sm:text-xs font-semibold px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded border border-amber-500/30 font-mono leading-tight">
                    {product.packBadge || product.packageSize}
                  </span>
                </button>

                {/* Content */}
                <div className="p-2.5 sm:p-5 flex-1 flex flex-col justify-between space-y-2.5 sm:space-y-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenProduct?.(product.id)}
                      className="w-full text-left cursor-pointer focus:outline-none"
                    >
                      <h3 className="font-serif text-xs sm:text-lg font-bold text-amber-50 group-hover:text-amber-300 leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                    </button>

                    {product.regionalName && (
                      <p className="text-[10px] sm:text-xs text-amber-400/85 font-medium mt-0.5 truncate">
                        {product.regionalName}
                      </p>
                    )}

                    <p className="hidden sm:block text-xs text-emerald-100/70 mt-2 leading-relaxed line-clamp-2">
                      {product.description}
                    </p>
                  </div>

                  {/* Pricing & Instant One-Tap Controls */}
                  <div className="pt-2 border-t border-emerald-900/80 space-y-2">
                    {product.pricePending ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="text-xs sm:text-sm font-bold text-amber-300">Rate on request</div>
                        <button
                          type="button"
                          onClick={() => onSelectForQuote(product.name)}
                          className="h-8 sm:h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] sm:text-xs font-bold transition-colors cursor-pointer"
                        >
                          Ask Rate
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-baseline justify-between gap-1">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-sm sm:text-xl font-bold text-amber-400 font-mono tabular-nums">
                              ₹{product.price.toLocaleString('en-IN')}
                            </span>
                            {product.mrp > product.price && (
                              <span className="text-[10px] sm:text-xs text-emerald-400/60 line-through font-mono tabular-nums">
                                ₹{product.mrp.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-emerald-300/80 font-mono whitespace-nowrap">
                            /{product.unit}{storeSettings.gstEnabled ? ` · ${gstRate === 0 ? '0%' : `+${gstRate}%`} GST` : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {!product.inStock ? (
                            <button
                              type="button"
                              disabled
                              className="flex-1 h-8 sm:h-9 rounded-lg bg-stone-700 text-stone-300 text-[11px] sm:text-xs font-bold cursor-not-allowed"
                            >
                              Out of Stock
                            </button>
                          ) : qtyInCart > 0 && onUpdateQuantity ? (
                            <div className="flex-1 h-8 sm:h-9 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-between px-1 shadow-xs font-bold">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
                                aria-label={`Remove one ${product.name}`}
                                className="w-7 h-7 rounded-md hover:bg-black/10 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs sm:text-sm font-mono tabular-nums">{qtyInCart}</span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
                                aria-label={`Add one more ${product.name}`}
                                className="w-7 h-7 rounded-md hover:bg-black/10 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToCart(product, 1)}
                              className="flex-1 h-8 sm:h-9 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 shadow-xs active:scale-95 transition-colors cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onSelectForQuote(product.name)}
                            title="Add to custom quote list"
                            className="hidden sm:inline-flex items-center h-9 px-2.5 rounded-lg border border-emerald-700 bg-emerald-900/60 hover:bg-emerald-800 text-amber-300 text-xs font-medium transition-colors cursor-pointer"
                          >
                            + Quote
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              {(idx + 1) % 2 === 0 && (
                <div className="col-span-2 lg:col-span-1 rounded-xl sm:rounded-2xl bg-[#FFFDF7] border border-amber-400/40 p-3 sm:p-5 flex lg:flex-col items-center justify-center gap-3 sm:gap-3 shadow-md">
                  <img
                    src={SHOP_INFO.fssaiImage}
                    alt={`FSSAI Registration Number ${SHOP_INFO.fssai}`}
                    loading="lazy"
                    decoding="async"
                    className="w-20 h-20 lg:w-full lg:max-w-[210px] lg:h-auto lg:aspect-square object-contain rounded-lg shrink-0"
                  />
                  <div className="text-left lg:text-center leading-snug text-stone-900">
                    <div className="text-xs sm:text-sm font-bold text-[#06281E]">FSSAI Registered Store</div>
                    <div className="text-[11px] font-mono text-stone-700 tabular-nums mt-0.5">
                      Reg. No: {SHOP_INFO.fssai}
                    </div>
                    <div className="text-[10px] text-stone-500 mt-0.5">
                      GSTIN: {SHOP_INFO.gstin} · Quality Assured
                    </div>
                  </div>
                </div>
              )}
              </React.Fragment>
            );
          })}
        </div>

      </div>
    </section>
  );
});
