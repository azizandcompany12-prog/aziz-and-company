import React, { useMemo } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  LayoutGrid,
  Mail,
  MapPin,
  MessageSquareQuote,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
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

const CATEGORY_CARDS: { value: CatalogFilter; label: string; fallbackImg: string }[] = [
  { value: 'rice', label: 'Rice', fallbackImg: '/images/hero_grocery_store.jpg' },
  { value: 'pulses-staples', label: 'Dals & Staples', fallbackImg: '/images/hero_grocery_store.jpg' },
  { value: 'flour-grains', label: 'Atta & Grains', fallbackImg: '/images/hero_grocery_store.jpg' },
  { value: 'dry-fruits', label: 'Dry Fruits & Nuts', fallbackImg: '/images/hero_dryfruits_emerald.jpg' },
  { value: 'pantry-snacks', label: 'Tea & Pantry', fallbackImg: '/images/hero_grocery_store.jpg' },
  { value: 'oils-ghee', label: 'Oils & Ghee', fallbackImg: '/images/hero_grocery_store.jpg' },
  { value: 'spices-masalas', label: 'Spices & Masalas', fallbackImg: '/images/hero_dryfruits_emerald.jpg' }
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
  const { categoryData, totalRetailCount } = useMemo(() => {
    const sampleImg: Record<string, string> = {};
    const counts: Record<string, number> = {};
    let total = 0;

    for (const p of products) {
      if (p.isBulk) continue;
      total += 1;
      if (isRetailRiceItem(p)) {
        counts.rice = (counts.rice || 0) + 1;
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
    return {
      categoryData: CATEGORY_CARDS.map((card) => ({
        ...card,
        count: counts[card.value] || 0,
        image: sampleImg[card.value] || card.fallbackImg
      })),
      totalRetailCount: total
    };
  }, [products]);

  const featuredBulk = useMemo(() => {
    return sortFunctionProducts(products.filter((p) => p.isBulk)).slice(0, 4);
  }, [products]);

  return (
    <div className="bg-white">
      {/* 4B. SIMPLE 3-STEP HOW TO ORDER GUIDE (easy for elders & kids) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <h2 className="font-serif text-base sm:text-lg font-bold text-stone-900">
              How to Order in 3 Easy Steps
            </h2>
            <a
              href="tel:+917416188179"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-stone-300 hover:border-[#06281E] text-[11px] sm:text-xs font-bold text-[#06281E] transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#06281E]" />
              <span>Need Help? Call Shop</span>
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
            <div className="flex items-start gap-3 bg-white rounded-xl border border-stone-200/80 p-3">
              <span className="w-7 h-7 rounded-full bg-[#06281E] text-[#EBC986] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">
                  Pick Items
                </p>
                <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">
                  Tap <strong>+ Add</strong>, speak using the Mic, or take a photo of your list.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-white rounded-xl border border-stone-200/80 p-3">
              <span className="w-7 h-7 rounded-full bg-[#06281E] text-[#EBC986] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">
                  Check Your Basket
                </p>
                <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">
                  Tap the green bar at the bottom to check items and weight (250 g, 500 g, 1 kg).
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-white rounded-xl border border-stone-200/80 p-3">
              <span className="w-7 h-7 rounded-full bg-[#06281E] text-[#EBC986] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">
                  Choose Pay &amp; Done
                </p>
                <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">
                  Pick Cash on Delivery or Online Pay. Same-day delivery!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SHOP BY CATEGORY (Balanced 2x4 mobile / 4x2 desktop with 8th 'See More' card) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7A5415]">
              Browse Shelves
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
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

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {categoryData.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => onSelectCategory(cat.value)}
              className="group rounded-2xl border border-stone-200/90 bg-[#FAF9F5] hover:bg-white hover:border-[#06281E] hover:shadow-sm p-2.5 sm:p-3 lg:p-2.5 transition-colors cursor-pointer flex flex-col justify-between gap-2 text-left sm:text-center"
            >
              <div className="w-full aspect-square rounded-xl bg-white border border-stone-100 overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.label}
                  loading="lazy"
                  decoding="async"
                  width={200}
                  height={200}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-2"
                />
              </div>
              <div className="w-full">
                <h3 className="text-xs font-bold text-stone-900 group-hover:text-[#06281E] leading-snug line-clamp-1">
                  {cat.label}
                </h3>
                <p className="text-[11px] font-semibold text-[#06281E]/80 mt-0.5 leading-none inline-flex items-center gap-0.5">
                  <span>{cat.count} items</span>
                  <ArrowRight className="w-3 h-3 sm:hidden lg:hidden" />
                </p>
              </div>
            </button>
          ))}

          {/* 8th Card: See More (all 8 shown as vertical square cards in 2x4 on phone & 4x2 on tablet; hidden on desktop so all 7 sit neatly in 1 row) */}
          <button
            type="button"
            onClick={onShopDaily}
            className="lg:hidden group rounded-2xl border border-[#06281E]/25 bg-[#EBF3EE] hover:bg-[#E0ECE4] hover:border-[#06281E] hover:shadow-sm p-2.5 sm:p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2 text-left sm:text-center"
          >
            <div className="w-full aspect-square rounded-xl bg-white/85 border border-emerald-900/10 flex flex-col items-center justify-center gap-2 p-2">
              <div className="w-12 h-12 rounded-2xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <LayoutGrid className="w-6 h-6 stroke-[1.8]" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#06281E]">
                All Shelves
              </span>
            </div>
            <div className="w-full">
              <h3 className="text-xs font-bold text-[#06281E] leading-snug flex items-center sm:justify-center gap-1">
                <span>See More</span>
                <ArrowRight className="w-3 h-3 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </h3>
              <p className="text-[11px] font-semibold text-stone-600 mt-0.5 leading-none">
                {totalRetailCount} items
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* 6. PROMO BANNER 1: SCAN PAPER LIST */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-6 sm:pb-8">
        <div className="rounded-2xl border border-[#E5D3B3] bg-[#FBF2E4] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Camera className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-tight">
                Have a Handwritten Grocery Slip?
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 mt-1 leading-relaxed">
                Take a photo of your monthly paper list and add matching items to your basket quickly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenScanner}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>Scan Paper List</span>
          </button>
        </div>
      </section>

      {/* 7. PROMO BANNER 2: FAMILY BUDGET LIST */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-8 sm:pb-10">
        <div className="rounded-2xl border border-[#E5D3B3] bg-[#FBF2E4] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-tight">
                Plan Your Monthly Family Ration Budget
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 mt-1 leading-relaxed">
                Pick your household size and target spend to auto-build a balanced grocery list with Aziz&amp;co. staples.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBudget}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors shrink-0"
          >
            <Wallet className="w-4 h-4" />
            <span>Open Budget List</span>
          </button>
        </div>
      </section>

      {/* 8. FUNCTION & BULK ESSENTIALS */}
      {featuredBulk.length > 0 && (
        <section className="bg-[#052e24] text-white py-10 sm:py-12 border-y border-emerald-900">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                  Wholesale &amp; Event Supply
                </p>
                <h2 className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-amber-50 mt-0.5">
                  Function &amp; Bulk Essentials
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/80 mt-1">
                  Weddings, catering &amp; dawat packs at direct store rates.
                </p>
              </div>
              <button
                type="button"
                onClick={onShopFunctions}
                className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {featuredBulk.map((product) => {
                const qtyInCart = cartQuantities[product.id] || 0;
                return (
                  <div
                    key={product.id}
                    className="rounded-2xl bg-[#032019] border border-emerald-800/80 hover:border-amber-400/60 overflow-hidden flex flex-col justify-between transition-colors shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product.id)}
                      aria-label={`View details for ${product.name}`}
                      className="block w-full aspect-square sm:aspect-4/3 bg-white overflow-hidden relative cursor-pointer focus:outline-none"
                    >
                      {product.packBadge && (
                        <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-[#052e24] text-amber-300 text-[10px] font-bold">
                          {product.packBadge}
                        </span>
                      )}
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        width={320}
                        height={240}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-2.5"
                      />
                    </button>

                    <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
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
                          <p className="text-[11px] text-amber-200/85 mt-1 truncate">
                            {product.regionalName}
                          </p>
                        )}
                        <p className="text-[11px] text-emerald-200/75 mt-0.5 truncate">
                          {product.packageSize}
                        </p>
                      </div>

                      {product.pricePending ? (
                        <button
                          type="button"
                          onClick={() => onRequestQuote(`${product.name} (${product.packageSize})`)}
                          className="w-full h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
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
                              className="w-full h-9 rounded-lg bg-stone-700 text-stone-300 text-xs font-bold cursor-not-allowed"
                            >
                              Out of Stock
                            </button>
                          ) : qtyInCart > 0 ? (
                            <div className="w-full h-9 rounded-lg bg-amber-500 text-stone-950 flex items-center justify-between px-1 font-bold">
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
                              className="w-full h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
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

      {/* 9. PROMO BANNER 3: EVENT & FUNCTION QUOTE */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <div className="rounded-2xl border border-[#E5D3B3] bg-[#FBF2E4] p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900 leading-tight">
                Need Custom Rates for a Wedding or Dawat?
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 mt-1 leading-relaxed">
                Share your guest count or grocery list to receive personal wholesale rates directly from {SHOP_INFO.name}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onRequestQuote('')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors shrink-0"
          >
            <MessageSquareQuote className="w-4 h-4" />
            <span>Request Quote</span>
          </button>
        </div>
      </section>

      {/* 10. ORDER IN 3 SIMPLE STEPS */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <div className="text-center mb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7A5415]">
            Simple Ordering
          </p>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
            Order in 3 Simple Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5415]">Step 1</div>
              <h3 className="text-sm font-bold text-stone-900 mt-0.5">Browse or Scan List</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Pick items by category, use the Budget List, or snap your handwritten slip.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5415]">Step 2</div>
              <h3 className="text-sm font-bold text-stone-900 mt-0.5">Choose Payment</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Pay via Cash on Delivery (COD) or Online Payment (min ₹{SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')}).
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-5 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A5415]">Step 3</div>
              <h3 className="text-sm font-bold text-stone-900 mt-0.5">Free Same-Day Delivery</h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Free doorstep delivery strictly within 5 km of our Alinagar shop, or free store pickup.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STORE & FSSAI TRUST CARD (SINCE 1977) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="rounded-2xl border border-stone-200 bg-[#FAF9F5] p-5 sm:p-7 flex flex-col md:flex-row items-center gap-6">
          <img
            src={SHOP_INFO.fssaiImage}
            alt={`FSSAI Registration Number ${SHOP_INFO.fssai}`}
            loading="lazy"
            decoding="async"
            width={112}
            height={112}
            className="w-24 h-24 sm:w-28 sm:h-28 object-contain rounded-xl bg-white border border-stone-200 p-1.5 shrink-0"
          />

          <div className="flex-1 text-center md:text-left space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-800" />
              <span>Trusted Since 1977</span>
            </div>
            <h2 className="font-serif text-lg sm:text-2xl font-bold text-stone-900">
              {SHOP_INFO.name} — Alinagar, Hyderabad
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 flex items-center justify-center md:justify-start gap-1.5">
              <MapPin className="w-4 h-4 text-[#06281E] shrink-0" />
              <span>{SHOP_INFO.address} · {SHOP_INFO.hours}</span>
            </p>
            <p className="text-xs text-stone-600 flex items-center justify-center md:justify-start gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#06281E] shrink-0" />
              <span className="truncate">{SHOP_INFO.email}</span>
            </p>
            <div className="text-[11px] font-mono text-stone-500 tabular-nums pt-0.5">
              FSSAI Reg: {SHOP_INFO.fssai} · GSTIN: {SHOP_INFO.gstin}
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0 w-full md:w-auto">
            <a
              href={`tel:${SHOP_INFO.phones[0].replace(/\s+/g, '')}`}
              className="px-4 py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="font-mono">{SHOP_INFO.phones[0]}</span>
            </a>
            <a
              href={`tel:${SHOP_INFO.phones[1].replace(/\s+/g, '')}`}
              className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#06281E]" />
              <span className="font-mono">{SHOP_INFO.phones[1]}</span>
            </a>
            <a
              href={SHOP_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#EBF3EE] hover:bg-[#dfece4] border border-emerald-900/15 text-[#06281E] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
            <button
              type="button"
              onClick={onOpenContact}
              className="px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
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
