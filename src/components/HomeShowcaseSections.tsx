import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardList,
  Film,
  LayoutGrid,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareQuote,
  Mic,
  Minus,
  Phone,
  PhoneCall,
  Play,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  Wallet,
  X
} from 'lucide-react';
import { Product, ReelVideoItem } from '../types';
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
  reelVideos?: ReelVideoItem[];
}

function getInstagramReelEmbedUrl(url: string): string | null {
  const match = url.match(/instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/i);
  if (!match?.[1]) return null;
  return `https://www.instagram.com/reel/${match[1]}/embed/`;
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
  onOpenContact,
  reelVideos = []
}) => {
  const [activeReel, setActiveReel] = useState<ReelVideoItem | null>(null);
  const visibleReels = useMemo(
    () => (reelVideos || []).filter((r) => r && typeof r.url === 'string' && r.url.trim().length > 0).slice(0, 3),
    [reelVideos]
  );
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
      {/* 4B. AI CALL TO ORDER (in the upper Home slot where 3 Easy Steps used to be) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        <div className="rounded-2xl border-2 border-[#06281E]/25 bg-gradient-to-r from-[#06281E] via-[#09382a] to-[#06281E] text-white p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#EBC986] text-[#05231A] flex items-center justify-center shrink-0 shadow-sm">
              <PhoneCall className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-[#EBC986]">
                <Mic className="w-3.5 h-3.5" />
                <span>Speak &amp; Order Automatically</span>
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-white leading-tight mt-0.5">
                AI Call to Order
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50/90 mt-1 leading-snug max-w-xl">
                Tap to open your phone call app and order by voice. Give your items, payment mode &amp; address — then review your cart and confirm to place your order.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
            <a
              href={`tel:${SHOP_INFO.aiOrderPhoneTel}`}
              className="flex-1 sm:flex-none px-6 py-3 rounded-full bg-gradient-to-r from-[#F6DDA0] to-[#DFB05C] hover:from-[#fae5b0] hover:to-[#e5ba6b] text-[#05231A] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
            >
              <PhoneCall className="w-4 h-4" />
              <span>AI Call to Order</span>
            </a>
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
                <h3 className="text-sm font-bold text-stone-900 group-hover:text-[#06281E] leading-snug line-clamp-1">
                  {cat.label}
                </h3>
                <p className="text-xs font-semibold text-[#06281E]/80 mt-0.5 leading-none inline-flex items-center gap-0.5">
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
                        <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-[#052e24] text-amber-300 text-xs font-bold">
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
                          <h3 className="font-serif text-sm sm:text-base font-bold text-amber-50 hover:text-amber-300 leading-snug line-clamp-2">
                            {product.name}
                          </h3>
                        </button>
                        {product.regionalName && (
                          <p className="text-xs text-amber-200/90 mt-1 truncate">
                            {product.regionalName}
                          </p>
                        )}
                        <p className="text-xs text-emerald-200/80 mt-0.5 truncate">
                          {product.packageSize}
                        </p>
                      </div>

                      {product.pricePending ? (
                        <button
                          type="button"
                          onClick={() => onRequestQuote(`${product.name} (${product.packageSize})`)}
                          className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <MessageSquareQuote className="w-4 h-4" />
                          <span>Ask Rate</span>
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-base sm:text-lg font-bold text-amber-300 font-mono tabular-nums">
                              ₹{product.price.toLocaleString('en-IN')}
                            </span>
                            <span className="text-xs text-emerald-200/80 font-mono truncate">
                              /{product.unit}
                            </span>
                          </div>

                          {!product.inStock ? (
                            <button
                              type="button"
                              disabled
                              className="w-full h-10 rounded-xl bg-stone-700 text-stone-300 text-sm font-bold cursor-not-allowed"
                            >
                              Out of Stock
                            </button>
                          ) : qtyInCart > 0 ? (
                            <div className="w-full h-10 rounded-xl bg-amber-400 text-stone-950 flex items-center justify-between px-1 font-bold">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
                                aria-label={`Remove one ${product.name}`}
                                className="w-8 h-8 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="text-sm font-mono tabular-nums">{qtyInCart}</span>
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
                                aria-label={`Add one more ${product.name}`}
                                className="w-8 h-8 rounded-lg hover:bg-black/10 flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAddToCart(product, 1)}
                              className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <ShoppingBag className="w-4 h-4" />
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
                Share your guest count or grocery list to receive personal wholesale rates directly from {SHOP_INFO.name}. Delivery available anywhere in Hyderabad for functions &amp; events.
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

      {/* 10. HOW TO ORDER IN 3 EASY STEPS (moved here from upper Home slot) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <div className="rounded-2xl border-2 border-stone-200 bg-[#FAF9F5] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7A5415]">
                Simple Ordering
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-0.5">
                How to Order in 3 Easy Steps
              </h2>
            </div>
            <a
              href="tel:+917416188179"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border-2 border-stone-300 hover:border-[#06281E] text-xs sm:text-sm font-bold text-[#06281E] transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-[#06281E]" />
              <span>Need Help? Call Shop</span>
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3.5 bg-white rounded-2xl border-2 border-stone-200/80 p-4">
              <span className="w-9 h-9 rounded-full bg-[#06281E] text-[#EBC986] font-mono text-sm font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold text-stone-900 leading-tight">
                  Pick Items
                </p>
                <p className="text-sm text-stone-600 mt-1 leading-snug">
                  Tap <strong>+ Add</strong>, speak with the Mic / AI Call, or scan a photo list.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 bg-white rounded-2xl border-2 border-stone-200/80 p-4">
              <span className="w-9 h-9 rounded-full bg-[#06281E] text-[#EBC986] font-mono text-sm font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold text-stone-900 leading-tight">
                  Check Your Basket
                </p>
                <p className="text-sm text-stone-600 mt-1 leading-snug">
                  Tap the green bar at bottom to review items and weights (min ₹{SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')}).
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5 bg-white rounded-2xl border-2 border-stone-200/80 p-4">
              <span className="w-9 h-9 rounded-full bg-[#06281E] text-[#EBC986] font-mono text-sm font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold text-stone-900 leading-tight">
                  Choose Pay &amp; Done
                </p>
                <p className="text-sm text-stone-600 mt-1 leading-snug">
                  Cash on Delivery or Online Pay. Free ≤5 km · All Hyderabad (charges after 5 km).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10B. STORE REELS VIDEOS (auto-appears as soon as owner uploads 1-3 videos) */}
      {visibleReels.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-8 sm:pt-10">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7A5415] inline-flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5" />
                <span>Watch &amp; Explore</span>
              </p>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
                Store Reels &amp; Highlights
              </h2>
            </div>
            <a
              href={SHOP_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-900 text-xs font-bold whitespace-nowrap transition-colors shrink-0"
            >
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <circle cx="12" cy="12" r="4" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>@{SHOP_INFO.instagramHandle}</span>
            </a>
          </div>

          <div
            className={`grid gap-3.5 sm:gap-5 ${
              visibleReels.length === 1
                ? 'grid-cols-1 max-w-xs mx-auto'
                : visibleReels.length === 2
                ? 'grid-cols-2 max-w-xl mx-auto'
                : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {visibleReels.map((reel, idx) => {
              const isIgReel = Boolean(getInstagramReelEmbedUrl(reel.url));
              return (
                <button
                  key={reel.id || `reel-${idx}`}
                  type="button"
                  onClick={() => setActiveReel(reel)}
                  aria-label={`Play reel ${reel.caption || idx + 1}`}
                  className="group relative aspect-[9/14] rounded-2xl overflow-hidden bg-[#06281E] border-2 border-stone-200 hover:border-[#06281E] shadow-sm cursor-pointer text-left"
                >
                  {isIgReel ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-b from-[#0b3e2f] via-[#06281E] to-[#031912]">
                      <svg className="w-10 h-10 text-[#EBC986] mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <circle cx="12" cy="12" r="4" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                      <span className="font-serif text-lg font-bold text-white">
                        Aziz&amp;co. Reel
                      </span>
                      <span className="text-xs text-emerald-100/80 mt-1">
                        Tap to watch
                      </span>
                    </div>
                  ) : (
                    <video
                      src={reel.url}
                      poster={reel.posterUrl || undefined}
                      preload="metadata"
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-between p-3.5">
                    <span className="self-end w-10 h-10 rounded-full bg-white/95 text-[#06281E] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                      <Play className="w-4 h-4 fill-[#06281E] ml-0.5" />
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-white line-clamp-2 leading-snug">
                        {reel.caption?.trim() || `Store Reel ${idx + 1}`}
                      </p>
                      <span className="text-[11px] font-semibold text-[#EBC986]">
                        Tap to play video
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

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
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-900">
              <ShieldCheck className="w-4 h-4 text-emerald-800" />
              <span>Trusted Since 1977</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              {SHOP_INFO.name} — Alinagar, Hyderabad
            </h2>
            <p className="text-sm text-stone-700 flex items-center justify-center md:justify-start gap-1.5">
              <MapPin className="w-4 h-4 text-[#06281E] shrink-0" />
              <span>{SHOP_INFO.address} · {SHOP_INFO.hours}</span>
            </p>
            <p className="text-sm text-stone-600 flex items-center justify-center md:justify-start gap-1.5">
              <Mail className="w-4 h-4 text-[#06281E] shrink-0" />
              <span className="truncate">{SHOP_INFO.email}</span>
            </p>
            <div className="text-xs font-mono text-stone-600 tabular-nums pt-0.5">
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
              href={SHOP_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>
            {SHOP_INFO.instagramUrl && (
              <a
                href={SHOP_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Instagram</span>
              </a>
            )}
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

      {/* REEL VIDEO PLAYER LIGHTBOX */}
      {activeReel && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActiveReel(null)}
        >
          <div
            className="relative w-full max-w-sm bg-stone-950 rounded-3xl overflow-hidden shadow-2xl border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 bg-stone-900 text-white">
              <p className="text-sm font-bold truncate">
                {activeReel.caption?.trim() || 'Aziz&co. Store Reel'}
              </p>
              <button
                type="button"
                onClick={() => setActiveReel(null)}
                aria-label="Close video"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {getInstagramReelEmbedUrl(activeReel.url) ? (
              <div className="bg-black">
                <iframe
                  src={getInstagramReelEmbedUrl(activeReel.url) || ''}
                  title={activeReel.caption || 'Aziz&co. Instagram Reel'}
                  className="w-full h-[70vh] max-h-[580px] border-0"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
                <div className="p-3 bg-stone-900 text-center">
                  <a
                    href={activeReel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold"
                  >
                    <span>Open on Instagram</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-black">
                <video
                  src={activeReel.url}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[75vh] object-contain bg-black"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
