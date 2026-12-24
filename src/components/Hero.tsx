import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  ShoppingCart,
  Boxes,
  ShieldCheck,
  Truck,
  Layers,
  Heart,
  Plus,
  Minus,
  Sparkles,
  BadgeCheck,
  Camera,
  RotateCcw,
  CreditCard
} from 'lucide-react';
import { Order, Product } from '../types';

interface HeroProps {
  bestSellers: Product[];
  wishlist: string[];
  cartQuantities: Record<string, number>;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onShopDaily: () => void;
  onShopFunctions: () => void;
  onRequestQuote: () => void;
  onOpenPlanner: () => void;
  onOpenScanner: () => void;
  lastOrder?: Order;
  onRepeatOrder?: (order: Order) => void;
  onOpenProduct?: (productId: string) => void;
  deliveryLocation: string;
}

const SLIDES = [
  {
    id: 'dryfruits',
    kicker: 'SINCE 1977',
    title: 'Fresh Kirana, Dry Fruits & Event Supply',
    cta: 'Shop Now',
    image: '/images/hero_dryfruits_emerald.jpg',
    action: 'daily' as const
  },
  {
    id: 'wedding',
    kicker: 'WEDDING & CATERING',
    title: '25kg Basmati Sacks & Pure Desi Ghee Tins',
    cta: 'Plan Event',
    image: '/images/wedding_bulk_supplies.jpg',
    action: 'events' as const
  },
  {
    id: 'daily',
    kicker: 'FRESH DAILY KIRANA',
    title: 'Stone-Milled Flour, Spices & Pure Oils',
    cta: 'Shop Daily',
    image: '/images/hero_grocery_store.jpg',
    action: 'daily' as const
  }
];

const HeroBannerCarousel: React.FC<{
  onShopDaily: () => void;
  onShopFunctions: () => void;
}> = React.memo(({ onShopDaily, onShopFunctions }) => {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden) return;
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = SLIDES[activeSlide];

  const handleSlideAction = () => {
    if (currentSlide.action === 'events') onShopFunctions();
    else onShopDaily();
  };

  return (
    <div className="lg:max-w-7xl lg:mx-auto lg:px-8 lg:pt-5">
      <div className="relative overflow-hidden bg-[#042118] lg:rounded-2xl min-h-[250px] sm:min-h-[300px] lg:min-h-[340px] flex items-center shadow-sm">
        {/* Pre-rendered stacked slide images for zero-flicker GPU opacity crossfade */}
        {SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.title}
            fetchPriority={idx === 0 ? 'high' : 'low'}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            aria-hidden={idx !== activeSlide}
            className={`absolute inset-0 w-full h-full object-cover object-right transition-opacity duration-500 ${
              idx === activeSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (!target.dataset.fallback) {
                target.dataset.fallback = 'true';
                target.src = '/images/hero_grocery_store.jpg';
              }
            }}
          />
        ))}

        {/* Left readability scrim */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            activeSlide === 0
              ? 'bg-gradient-to-r from-[#042118]/92 via-[#042118]/55 to-transparent sm:from-[#042118]/80 sm:via-[#042118]/30'
              : 'bg-gradient-to-r from-[#042118]/95 via-[#042118]/78 to-[#042118]/25'
          }`}
        />

        {/* Content */}
        <div className="relative z-10 w-full px-5 sm:px-8 lg:px-12 py-7 sm:py-9 max-w-[66%] sm:max-w-lg lg:max-w-xl space-y-3.5 sm:space-y-4">
          <p className="text-[10px] sm:text-xs font-semibold tracking-[0.26em] text-[#EBC986] uppercase">
            {currentSlide.kicker}
          </p>

          <h1 className="font-serif text-[22px] sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.14] tracking-tight text-balance">
            {currentSlide.title}
          </h1>

          {/* 3 inline value icons matching mockup */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 text-[10px] sm:text-xs text-emerald-50/90">
            <div className="flex flex-col items-start gap-1">
              <Layers className="w-4 h-4 text-[#EBC986]" />
              <span className="leading-none whitespace-nowrap">Fair Pricing</span>
            </div>
            <div className="flex flex-col items-start gap-1">
              <ShieldCheck className="w-4 h-4 text-[#EBC986]" />
              <span className="leading-none whitespace-nowrap">Trusted Quality</span>
            </div>
            <div className="flex flex-col items-start gap-1">
              <Truck className="w-4 h-4 text-[#EBC986]" />
              <span className="leading-none whitespace-nowrap">Free ≤5 km Only</span>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={handleSlideAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F6DDA0] to-[#DFB05C] hover:from-[#fae5b0] hover:to-[#e5ba6b] text-[#05231A] text-xs sm:text-sm font-bold shadow-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <span>{currentSlide.cta}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        </div>

        {/* Carousel Dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Show slide ${idx + 1}: ${s.title}`}
              className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                idx === activeSlide
                  ? 'w-5 bg-white'
                  : 'w-1.5 bg-white/45 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
});

const HeroBestSellerCard: React.FC<{
  product: Product;
  isWishlisted: boolean;
  qtyInCart: number;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onOpenProduct?: (productId: string) => void;
}> = React.memo(({ product, isWishlisted, qtyInCart, onToggleWishlist, onQuickAdd, onUpdateQuantity, onOpenProduct }) => (
  <div className="w-[128px] xs:w-[140px] sm:w-[175px] lg:w-auto shrink-0 snap-start bg-white rounded-xl border border-stone-200 p-2 sm:p-3 flex flex-col justify-between shadow-2xs hover:shadow-md transition-shadow">
    <div>
      <div className="relative aspect-square rounded-lg bg-white overflow-hidden mb-2">
        <button
          type="button"
          onClick={() => onOpenProduct?.(product.id)}
          aria-label={`View details for ${product.name}`}
          className="w-full h-full block cursor-pointer focus:outline-none"
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain p-1"
          />
        </button>
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
          className="absolute top-0.5 right-0.5 w-7 h-7 flex items-center justify-center rounded-full bg-white/90 hover:bg-stone-50 transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isWishlisted ? 'text-rose-600 fill-rose-600' : 'text-rose-500'
            }`}
          />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpenProduct?.(product.id)}
        className="w-full text-left cursor-pointer focus:outline-none group"
      >
        <h3 className="text-[11px] sm:text-sm font-bold text-stone-900 group-hover:text-[#06281E] leading-tight truncate">
          {product.shortName || product.name}
        </h3>
      </button>
      <p className="text-[10px] sm:text-xs text-stone-600 leading-tight truncate mt-0.5">
        {product.subtitle || product.origin}
      </p>
      <p className="text-[10px] sm:text-xs text-stone-500 mt-0.5">
        {product.packageSize}
      </p>
    </div>

    <div className="pt-2 space-y-1.5">
      <div className="flex items-baseline gap-1.5 flex-wrap">
        <span className="text-xs sm:text-sm font-bold text-[#D91F26] font-mono tabular-nums">
          ₹{product.price.toLocaleString('en-IN')}
        </span>
        {product.mrp > product.price && (
          <span className="text-[10px] sm:text-xs text-stone-400 line-through font-mono tabular-nums">
            ₹{product.mrp.toLocaleString('en-IN')}
          </span>
        )}
      </div>

      {!product.inStock ? (
        <button
          type="button"
          disabled
          className="w-full h-8 sm:h-9 rounded-full bg-stone-100 text-stone-400 border border-stone-200 text-[11px] sm:text-xs font-bold flex items-center justify-center cursor-not-allowed"
        >
          Out of Stock
        </button>
      ) : qtyInCart > 0 ? (
        <div className="w-full h-8 sm:h-9 rounded-full bg-[#06281E] text-white flex items-center justify-between px-1 shadow-xs">
          <button
            type="button"
            onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
            aria-label={`Remove one ${product.name}`}
            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <Minus className="w-3.5 h-3.5 text-[#EBC986]" />
          </button>
          <span className="text-xs font-bold font-mono tabular-nums">{qtyInCart}</span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
            aria-label={`Add one more ${product.name}`}
            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
          >
            <Plus className="w-3.5 h-3.5 text-[#EBC986]" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onQuickAdd(product)}
          className="w-full h-8 sm:h-9 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-white text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      )}
    </div>
  </div>
));

export const Hero: React.FC<HeroProps> = React.memo(({
  bestSellers,
  wishlist,
  cartQuantities,
  onToggleWishlist,
  onAddToCart,
  onUpdateQuantity,
  onShopDaily,
  onShopFunctions,
  onRequestQuote,
  onOpenPlanner,
  onOpenScanner,
  lastOrder,
  onRepeatOrder,
  onOpenProduct
}) => {
  const handleQuickAdd = useCallback((product: Product) => {
    onAddToCart(product, 1);
  }, [onAddToCart]);

  return (
    <section id="hero" className="bg-white">
      {/* 1. HERO PROMOTIONAL BANNER */}
      <HeroBannerCarousel
        onShopDaily={onShopDaily}
        onShopFunctions={onShopFunctions}
      />

      {/* 2. TWO SHOPPING MODE CARDS */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-3.5">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
          {/* Card 1: Retail Shopping (Deep Emerald) */}
          <button
            type="button"
            onClick={onShopDaily}
            className="group rounded-2xl bg-gradient-to-b from-[#074230] to-[#042118] text-white p-4 sm:p-5 flex flex-col items-center justify-between text-center gap-2 sm:gap-2.5 shadow-sm hover:shadow-md transition-shadow active:scale-[0.98] cursor-pointer"
          >
            <div className="w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center">
              <ShoppingCart className="w-7 h-7 sm:w-9 sm:h-9 text-[#EBC986] stroke-[1.7]" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm lg:text-base font-bold leading-tight text-white">
                Retail Shopping
              </div>
              <div className="text-[10px] sm:text-xs text-emerald-100/80 leading-tight">
                Everyday essentials &amp; dry fruits
              </div>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#EBC986] text-[#05231A] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Card 2: Functions & Events (Royal Burgundy) */}
          <button
            type="button"
            onClick={onShopFunctions}
            className="group rounded-2xl bg-gradient-to-b from-[#73131F] to-[#490811] text-white p-3 sm:p-5 flex flex-col items-center justify-between text-center gap-2 sm:gap-2.5 shadow-sm hover:shadow-md transition-shadow active:scale-[0.98] cursor-pointer"
          >
            <div className="w-9 h-9 sm:w-12 sm:h-12 flex items-center justify-center">
              {/* Serving Cloche SVG matching mockup */}
              <svg viewBox="0 0 40 32" className="w-8 h-7 sm:w-10 sm:h-8" fill="none" aria-hidden="true">
                <circle cx="20" cy="6" r="2.6" fill="#F2CF84" />
                <path d="M6 23C6 15.268 12.268 9 20 9C27.732 9 34 15.268 34 23H6Z" fill="url(#clocheGold)" />
                <rect x="3" y="24.5" width="34" height="3" rx="1.5" fill="#F2CF84" />
                <defs>
                  <linearGradient id="clocheGold" x1="20" y1="9" x2="20" y2="23" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#FAE5B0" />
                    <stop offset="1" stopColor="#C8933A" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div className="space-y-0.5">
              <div className="text-[11px] sm:text-sm lg:text-base font-bold leading-tight text-white">
                Functions &amp; Events
              </div>
              <div className="text-[9px] sm:text-xs text-rose-100/85 leading-tight">
                Catering &amp; event supplies
              </div>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#EBC986] text-[#490811] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </div>

      {/* 3. PLAN YOUR EVENT ORDER BANNER */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-5">
        <div className="relative overflow-hidden rounded-2xl bg-[#FBF2E4] border border-[#EAD5B7] min-h-[104px] sm:min-h-[124px] flex items-center justify-between gap-3 px-4 sm:px-7 py-4 shadow-xs">
          {/* Banquet hall faded photo on right */}
          <img
            src="/images/banner_banquet_hall.jpg"
            alt="Luxury wedding banquet hall"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute right-0 top-0 bottom-0 w-3/5 sm:w-1/2 h-full object-cover opacity-55 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#FBF2E4] via-[#FBF2E4]/90 to-[#FBF2E4]/25 pointer-events-none"
          />

          <div className="relative z-10 flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#F5E1BE] border border-[#E6C892] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-[#C48A2D]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base sm:text-xl font-bold text-stone-900 leading-tight">
                Plan Your Event Order
              </h2>
              <p className="text-[11px] sm:text-sm text-stone-700 leading-snug mt-0.5 max-w-md">
                Enter guest count &amp; menu, get exact item list &amp; quantities.
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenScanner}
              className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-white/95 hover:bg-white text-[#06281E] border border-[#DFC7A0] text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#9A6533]" />
              <span>Scan Paper List</span>
            </button>

            <button
              type="button"
              onClick={onOpenPlanner}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#06281E] hover:bg-[#0a3c2d] text-[#F5E1B5] text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <span>Order Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. BEST SELLERS HORIZONTAL STRIP (Mobile) / 4-COL GRID (Desktop) */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
            Best Sellers
          </h2>
          <button
            type="button"
            onClick={onShopDaily}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-stone-800 hover:text-[#06281E] transition-colors cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex lg:grid lg:grid-cols-4 gap-3 sm:gap-4 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 lg:mx-0 lg:px-0">
          {bestSellers.map((product) => (
            <HeroBestSellerCard
              key={product.id}
              product={product}
              isWishlisted={wishlist.includes(product.id)}
              qtyInCart={cartQuantities[product.id] || 0}
              onToggleWishlist={onToggleWishlist}
              onQuickAdd={handleQuickAdd}
              onUpdateQuantity={onUpdateQuantity}
              onOpenProduct={onOpenProduct}
            />
          ))}
        </div>
      </div>

      {/* 5. TRUST ASSURANCE BAR */}
      <div className="bg-[#EBF3EE] border-y border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-2.5 sm:gap-y-0 sm:divide-x divide-emerald-900/15 text-stone-800">
            <div className="flex items-center justify-center gap-2 px-2 sm:px-3">
              <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#06281E] shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="text-[11px] sm:text-xs font-bold truncate">Free Delivery</div>
                <div className="text-[10px] sm:text-[11px] text-stone-600 truncate">≤5 km · Min ₹2,500</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 px-2 sm:px-3">
              <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-[#06281E] shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="text-[11px] sm:text-xs font-bold truncate">Easy Payment</div>
                <div className="text-[10px] sm:text-[11px] text-stone-600 truncate">COD &amp; Online Payment</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 px-2 sm:px-3">
              <Boxes className="w-4 h-4 sm:w-5 sm:h-5 text-[#06281E] shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="text-[11px] sm:text-xs font-bold truncate">Event &amp; Family Packs</div>
                <div className="text-[10px] sm:text-[11px] text-stone-600 truncate">Best Direct Rates</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 px-2 sm:px-3">
              <BadgeCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#06281E] shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="text-[11px] sm:text-xs font-bold truncate">Quality</div>
                <div className="text-[10px] sm:text-[11px] text-stone-600 truncate">Assured</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 6. ONE-TAP REPEAT LAST ORDER STRIP */}
      {lastOrder && lastOrder.items.length > 0 && onRepeatOrder && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4">
          <div className="rounded-xl bg-[#FAF6ED] border border-[#E5D3B3] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900 truncate">
                  Order again in 1 tap ({lastOrder.items.length} items)
                </div>
                <div className="text-[11px] text-stone-600 truncate">
                  {lastOrder.items.map(it => it.product.shortName || it.product.name).slice(0, 2).join(', ')}
                  {lastOrder.items.length > 2 ? ` +${lastOrder.items.length - 2} more` : ''} · ₹{lastOrder.grandTotal.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onRequestQuote}
                className="hidden sm:inline-flex px-2.5 py-1.5 rounded-full border border-[#D8C19B] bg-white text-[11px] font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Bulk Quote
              </button>
              <button
                type="button"
                onClick={() => onRepeatOrder(lastOrder)}
                className="px-3.5 py-1.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer active:scale-95 transition-colors"
              >
                Repeat Order
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
});
