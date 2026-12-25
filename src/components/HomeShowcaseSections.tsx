import React, { useMemo } from 'react';
import {
  ArrowRight,
  Camera,
  Clock,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  MessageSquareQuote,
  Wallet
} from 'lucide-react';
import { Product } from '../types';
import { SHOP_INFO } from '../lib/deliveryZone';
import {
  CatalogFilter,
  isRetailRiceItem,
  isTeaItem,
  sortFunctionProducts
} from '../lib/productSorting';

interface HomeShowcaseSectionsProps {
  products: Product[];
  cartQuantities: Record<string, number>;
  onSelectCategory: (category: CatalogFilter) => void;
  onOpenProduct: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onShopDaily: () => void;
  onShopFunctions: () => void;
  onOpenScanner: () => void;
  onOpenBudget: () => void;
  onRequestQuote: (productName: string) => void;
  onOpenContact: () => void;
}

const CATEGORY_CARDS: { value: CatalogFilter; label: string; tagline: string; fallbackImg: string }[] = [
  {
    value: 'rice',
    label: 'Rice',
    tagline: 'Basmati, Golden Grain & Abida',
    fallbackImg: '/images/hero_grocery_store.jpg'
  },
  {
    value: 'pulses-staples',
    label: 'Dals & Staples',
    tagline: 'Fresh dals, sugar & salts',
    fallbackImg: '/images/hero_grocery_store.jpg'
  },
  {
    value: 'flour-grains',
    label: 'Atta & Grains',
    tagline: 'Aashirvaad, rawa & millets',
    fallbackImg: '/images/hero_grocery_store.jpg'
  },
  {
    value: 'dry-fruits',
    label: 'Dry Fruits & Nuts',
    tagline: 'Kaju, badam, pista & dates',
    fallbackImg: '/images/hero_dryfruits_emerald.jpg'
  },
  {
    value: 'pantry-snacks',
    label: 'Tea & Pantry',
    tagline: 'Tea, breakfast & sauces',
    fallbackImg: '/images/hero_grocery_store.jpg'
  },
  {
    value: 'oils-ghee',
    label: 'Oils & Ghee',
    tagline: 'Gold Drop, ghee & Dalda',
    fallbackImg: '/images/hero_grocery_store.jpg'
  },
  {
    value: 'spices-masalas',
    label: 'Spices & Masalas',
    tagline: 'Whole garam & powders',
    fallbackImg: '/images/hero_dryfruits_emerald.jpg'
  }
];

export const HomeShowcaseSections: React.FC<HomeShowcaseSectionsProps> = React.memo(({
  products,
  cartQuantities,
  onSelectCategory,
  onOpenProduct,
  onAddToCart,
  onUpdateQuantity,
  onShopDaily,
  onShopFunctions,
  onOpenScanner,
  onOpenBudget,
  onRequestQuote,
  onOpenContact
}) => {
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = { rice: 0 };
    const sampleImg: Record<string, string> = {};
    for (const p of products) {
      if (p.isBulk) continue;
      if (isRetailRiceItem(p)) {
        counts.rice += 1;
        if (!sampleImg.rice && p.image) sampleImg.rice = p.image;
      } else {
        counts[p.category] = (counts[p.category] || 0) + 1;
        if (p.category === 'pantry-snacks' && isTeaItem(p) && p.image) {
          sampleImg['pantry-snacks'] = p.image;
        } else if (!sampleImg[p.category] && p.image) {
          sampleImg[p.category] = p.image;
        }
      }
    }
    return CATEGORY_CARDS.map((card) => ({
      ...card,
      count: counts[card.value] || 0,
      image: sampleImg[card.value] || card.fallbackImg
    }));
  }, [products]);

  const featuredBulk = useMemo(() => {
    return sortFunctionProducts(products.filter((p) => p.isBulk)).slice(0, 4);
  }, [products]);

  return (
    <div className="bg-white">
      {/* 1. SHOP BY CATEGORY GRID */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 border-t border-stone-100">
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 font-mono">
              Browse Shelves
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={onShopDaily}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#06281E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>All Items</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3">
          {categoryData.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => onSelectCategory(cat.value)}
              className="group text-left rounded-2xl border border-stone-200 bg-[#FAF9F5] hover:bg-white hover:border-[#06281E] hover:shadow-md p-2.5 sm:p-3 transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div className="aspect-square rounded-xl bg-white border border-stone-100 overflow-hidden mb-2.5">
                <img
                  src={cat.image}
                  alt={cat.label}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1.5 group-hover:scale-[1.04] transition-transform duration-200"
                />
              </div>
              <div className="leading-tight">
                <h3 className="text-xs sm:text-sm font-bold text-stone-900 group-hover:text-[#06281E] truncate">
                  {cat.label}
                </h3>
                <p className="text-[10px] sm:text-[11px] text-stone-500 mt-0.5 truncate">
                  {cat.tagline}
                </p>
                <span className="inline-block mt-1.5 text-[10px] font-mono font-bold text-emerald-800">
                  {cat.count} items →
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Family Budget Grocery List Banner */}
        <div className="mt-6 rounded-2xl border border-[#E5D3B3] bg-[#FBF2E4] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#9A6533]">
                Monthly Ration Builder
              </div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-tight mt-0.5">
                Build Your Grocery List by Budget &amp; Family Size
              </h3>
              <p className="text-xs text-stone-700 mt-1">
                Enter your budget (e.g. ₹3,500 or ₹5,000) and family members — get a ready rice, dal, atta, oil, tea &amp; spice list matched to live Aziz&amp;co. prices.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBudget}
            className="shrink-0 px-5 py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap transition-colors"
          >
            <span>Make Budget List</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 2. FUNCTION & WEDDING ESSENTIALS PREVIEW */}
      {featuredBulk.length > 0 && (
        <section className="bg-[#052e24] text-white py-8 sm:py-12 border-y border-emerald-900">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 font-mono mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Weddings, Catering &amp; Dawat</span>
                </div>
                <h2 className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-amber-50">
                  Function &amp; Bulk Essentials
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/80 mt-0.5">
                  Handpicked event supplies — submit your list for personal custom rates (no auto-pricing).
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onShopFunctions}
                  className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {featuredBulk.map((product) => {
                const qtyInCart = cartQuantities[product.id] || 0;
                return (
                  <div
                    key={product.id}
                    className="rounded-xl bg-[#032019] border border-emerald-800/80 hover:border-amber-400/60 overflow-hidden flex flex-col justify-between transition-colors shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product.id)}
                      aria-label={`View details for ${product.name}`}
                      className="block w-full aspect-square sm:aspect-4/3 bg-white overflow-hidden relative cursor-pointer focus:outline-none"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-2"
                      />
                      <span className="absolute top-2 left-2 bg-stone-950/90 text-amber-300 text-[9px] sm:text-[10px] font-bold font-mono px-1.5 py-0.5 rounded border border-amber-500/30">
                        {product.packBadge || product.packageSize}
                      </span>
                    </button>

                    <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product.id)}
                          className="w-full text-left cursor-pointer focus:outline-none"
                        >
                          <h3 className="font-serif text-xs sm:text-sm font-bold text-amber-50 hover:text-amber-300 leading-snug line-clamp-2">
                            {product.name}
                          </h3>
                        </button>
                        {product.regionalName && (
                          <p className="text-[10px] sm:text-[11px] text-amber-300/80 mt-0.5 truncate">
                            {product.regionalName}
                          </p>
                        )}
                      </div>

                      {product.pricePending ? (
                        <button
                          type="button"
                          onClick={() => onRequestQuote(`${product.name} (${product.packageSize})`)}
                          className="w-full h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                        >
                          <MessageSquareQuote className="w-3.5 h-3.5" />
                          <span>Ask Rate</span>
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-sm sm:text-base font-bold text-amber-400 font-mono tabular-nums">
                              ₹{product.price.toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] text-emerald-200/75 font-mono truncate">
                              /{product.unit}
                            </span>
                          </div>

                          {!product.inStock ? (
                            <button
                              type="button"
                              disabled
                              className="w-full h-8 rounded-lg bg-stone-700 text-stone-300 text-[11px] font-bold cursor-not-allowed"
                            >
                              Out of Stock
                            </button>
                          ) : qtyInCart > 0 ? (
                            <div className="w-full h-8 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-between px-1 font-bold">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
                                aria-label={`Remove one ${product.name}`}
                                className="w-7 h-7 rounded hover:bg-black/10 flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-mono tabular-nums">{qtyInCart}</span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
                                aria-label={`Add one more ${product.name}`}
                                className="w-7 h-7 rounded hover:bg-black/10 flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToCart(product, 1)}
                              className="w-full h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 3. HOW ORDERING WORKS (3 LAZY STEPS) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="text-center max-w-xl mx-auto mb-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 font-mono">
            Quick &amp; Easy
          </p>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
            Order in 3 Simple Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onOpenScanner}
            className="text-left p-4 sm:p-5 rounded-2xl border border-stone-200 bg-[#FAF9F5] hover:border-[#06281E] hover:bg-white transition-colors cursor-pointer flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-800">Step 1</div>
              <h3 className="text-sm font-bold text-stone-900 mt-0.5">Browse or Scan Paper List</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Pick items from Retail or snap your handwritten slip to send directly to Aziz&amp;co.
              </p>
            </div>
          </button>

          <div className="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-[#FAF9F5] flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-800">Step 2</div>
              <h3 className="text-sm font-bold text-stone-900 mt-0.5">Free Delivery Within 6 Hours</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Free within 5 km (min ₹{SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')}). Delivery within 6 hours · COD or Online Payment.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl border border-stone-200 bg-[#FAF9F5] flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-800">Step 3</div>
              <h3 className="text-sm font-bold text-stone-900 mt-0.5">15-Min Easy Cancel</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Track packing status live in Orders. Cancel anytime online within 15 minutes of ordering.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. TRUSTED STORE & FSSAI CARD (SINCE 1977) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-10 sm:pb-12">
        <div className="rounded-2xl border border-[#E5D3B3] bg-[#FBF2E4] p-4 sm:p-6 flex flex-col md:flex-row items-center gap-5 shadow-xs">
          <img
            src={SHOP_INFO.fssaiImage}
            alt={`FSSAI Registration Number ${SHOP_INFO.fssai}`}
            loading="lazy"
            decoding="async"
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain rounded-xl bg-white border border-stone-200 p-1.5 shrink-0"
          />

          <div className="flex-1 text-center md:text-left space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#06281E]">
              <ShieldCheck className="w-4 h-4 text-emerald-800" />
              <span>Trusted Since 1977</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              {SHOP_INFO.name} — Alinagar, Hyderabad
            </h2>
            <p className="text-xs sm:text-sm text-stone-700 flex items-center justify-center md:justify-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#06281E] shrink-0" />
              <span>{SHOP_INFO.address} · {SHOP_INFO.hours}</span>
            </p>
            <div className="text-[11px] font-mono text-stone-600 tabular-nums">
              FSSAI Reg: {SHOP_INFO.fssai} · GSTIN: {SHOP_INFO.gstin}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0 w-full md:w-auto">
            <a
              href={`tel:${SHOP_INFO.phones[0].replace(/\s+/g, '')}`}
              className="px-4 py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="font-mono">{SHOP_INFO.phones[0]}</span>
            </a>
            <button
              type="button"
              onClick={onOpenContact}
              className="px-4 py-2.5 rounded-xl border border-[#D8C19B] bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <span>Store Info &amp; Hours</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
});
