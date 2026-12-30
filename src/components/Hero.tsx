import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Plus,
  Minus,
  RotateCcw,
  CreditCard,
  Clock,
  Camera,
  Sparkles,
  Boxes,
  CheckCircle2,
  Utensils,
  Package,
  CalendarDays
} from 'lucide-react';
import { Order, Product } from '../types';
import { LiquidHeartButton } from './MicroInteractions';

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
  onOpenScanner: () => void;
  lastOrder?: Order;
  onRepeatOrder?: (order: Order) => void;
  onOpenProduct?: (productId: string) => void;
  deliveryLocation: string;
}

const SLIDES = [
  {
    id: 'wholesale',
    kicker: 'SINCE 1977',
    title: 'Wholesale Kirana & Dry Fruits',
    subtitle: 'Hand-picked pantry staples, nuts, spices and bulk essentials delivered fresh from our Alinagar store.',
    cta: 'Shop Now',
    image: '/images/hero_dryfruits_emerald.jpg',
    action: 'daily' as const
  },
  {
    id: 'events',
    kicker: 'WEDDING & CATERING',
    title: 'Functions & Event Supply',
    subtitle: 'Weddings • Parties • Corporate Events',
    cta: 'Enquire Now',
    image: '/images/hero_functions_banquet.jpg',
    action: 'events' as const
  },
  {
    id: 'daily',
    kicker: 'FRESH DAILY KIRANA',
    title: 'Everyday Kirana Essentials',
    subtitle: 'Stone-milled flour, dals, spices and pure oils packed fresh daily at honest direct store rates.',
    cta: 'Shop Daily',
    image: '/images/hero_grocery_store.jpg',
    action: 'daily' as const
  }
];

const HeroBannerCarousel: React.FC<{
  onShopDaily: () => void;
  onRequestQuote: () => void;
  onOpenScanner: () => void;
}> = React.memo(({ onShopDaily, onRequestQuote, onOpenScanner }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [mountAllSlides, setMountAllSlides] = useState(false);

  useEffect(() => {
    const idleTimer = window.setTimeout(() => {
      setMountAllSlides(true);
    }, 3500);
    const timer = setInterval(() => {
      if (document.hidden) return;
      setMountAllSlides(true);
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => {
      window.clearTimeout(idleTimer);
      clearInterval(timer);
    };
  }, []);

  const currentSlide = SLIDES[activeSlide];
  const isEventsSlide = currentSlide.id === 'events';

  const handleSlideAction = () => {
    if (currentSlide.action === 'events') onRequestQuote();
    else onShopDaily();
  };

  return (
    <div className="lg:max-w-7xl lg:mx-auto lg:px-8 lg:pt-6">
      <div
        className={`relative overflow-hidden lg:rounded-2xl min-h-[260px] sm:min-h-[310px] lg:min-h-[360px] flex items-center shadow-sm transition-colors duration-500 ${
          isEventsSlide ? 'bg-[#3D0B14]' : 'bg-[#042118]'
        }`}
      >
        {SLIDES.map((slide, idx) => {
          if (!mountAllSlides && idx !== activeSlide) return null;
          return (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.title}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding="async"
              width={1200}
              height={675}
              referrerPolicy="no-referrer"
              aria-hidden={idx !== activeSlide}
              className={`absolute inset-0 w-full h-full object-cover object-right transition-opacity duration-500 ${
                idx === activeSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (!target.dataset.fallback) {
                  target.dataset.fallback = 'true';
                  target.src =
                    slide.id === 'events'
                      ? '/images/wedding_bulk_supplies.jpg'
                      : '/images/hero_grocery_store.jpg';
                }
              }}
            />
          );
        })}

        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            isEventsSlide
              ? 'bg-gradient-to-r from-[#3D0B14] via-[#3D0B14]/82 to-[#3D0B14]/15 sm:from-[#3D0B14] sm:via-[#3D0B14]/60 sm:to-transparent'
              : activeSlide === 0
                ? 'bg-gradient-to-r from-[#042118]/95 via-[#042118]/65 to-transparent sm:from-[#042118]/88 sm:via-[#042118]/42'
                : 'bg-gradient-to-r from-[#042118]/96 via-[#042118]/82 to-[#042118]/30'
          }`}
        />

        {isEventsSlide ? (
          <div className="relative z-10 w-full px-5 sm:px-9 lg:px-12 py-7 sm:py-9 max-w-[92%] sm:max-w-md lg:max-w-lg space-y-3 sm:space-y-4">
            <h1 className="font-serif text-[28px] sm:text-4xl lg:text-[46px] font-bold text-[#F5DDA3] leading-[1.08] tracking-tight">
              Functions &amp;
              <br />
              Event Supply
            </h1>

            <p className="text-xs sm:text-[15px] lg:text-base font-medium text-white/95 tracking-wide">
              {currentSlide.subtitle}
            </p>

            <div className="flex items-start gap-5 sm:gap-7 pt-1">
              <div className="flex flex-col items-center text-center gap-1.5">
                <Utensils className="w-6 h-6 sm:w-7 sm:h-7 text-[#F4CA69] stroke-[1.9]" />
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  Catering
                  <br />
                  Supply
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5">
                <Package className="w-6 h-6 sm:w-7 sm:h-7 text-[#F4CA69] stroke-[1.9]" />
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  Bulk
                  <br />
                  Orders
                </span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5">
                <CalendarDays className="w-6 h-6 sm:w-7 sm:h-7 text-[#F4CA69] stroke-[1.9]" />
                <span className="text-[11px] sm:text-xs font-semibold text-white leading-tight">
                  On-Time
                  <br />
                  Delivery
                </span>
              </div>
            </div>

            <div className="pt-1.5">
              <button
                type="button"
                onClick={handleSlideAction}
                className="inline-flex items-center gap-2 px-7 py-2.5 sm:py-3 rounded-full bg-gradient-to-b from-[#FAE4A8] via-[#F2CA6E] to-[#E1AF4A] hover:from-[#fcebb8] hover:to-[#e9bc5b] text-[#2B070D] text-sm sm:text-base font-bold shadow-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <span>{currentSlide.cta}</span>
                <ArrowRight className="w-4 h-4 stroke-[2.4]" />
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-10 w-full px-5 sm:px-9 lg:px-12 py-7 sm:py-10 max-w-[82%] sm:max-w-xl lg:max-w-2xl space-y-3 sm:space-y-4">
            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold tracking-[0.24em] text-[#EBC986] uppercase">
              <Sparkles className="w-3.5 h-3.5 text-[#EBC986]" />
              <span>{currentSlide.kicker}</span>
            </div>

            <h1 className="font-serif text-[23px] sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.14] tracking-tight text-balance">
              {currentSlide.title}
            </h1>

            <p className="hidden sm:block text-sm text-emerald-50/90 max-w-lg leading-relaxed">
              {currentSlide.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={handleSlideAction}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#F6DDA0] to-[#DFB05C] hover:from-[#fae5b0] hover:to-[#e5ba6b] text-[#05231A] text-sm sm:text-[15px] font-bold shadow-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <span>{currentSlide.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-[#EBC986]/60 bg-[#042118]/80 hover:bg-[#073628] text-[#F6DDA0] text-sm sm:text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-4 h-4" />
                <span>Photo / Voice List</span>
              </button>
            </div>

            {/* Clean single-line trust summary (keeps all 3 facts, less visual noise) */}
            <p className="pt-1.5 text-xs sm:text-sm font-semibold text-amber-100/95 tracking-wide">
              Trusted Since 1977 · Free ≤5 km · All Hyderabad Delivery (Charges After 5 km)
            </p>
          </div>
        )}

        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-0.5">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Show slide ${idx + 1}: ${s.title}`}
              className="min-w-[28px] min-h-[28px] flex items-center justify-center cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 rounded-full transition-colors block ${
                  idx === activeSlide
                    ? 'w-5 bg-white'
                    : 'w-1.5 bg-white/55 hover:bg-white/85'
                }`}
              />
            </button>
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
}> = React.memo(({ product, isWishlisted, qtyInCart, onToggleWishlist, onQuickAdd, onUpdateQuantity, onOpenProduct }) => {
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  return (
    <div className="w-[144px] sm:w-[190px] lg:w-auto shrink-0 snap-start bg-white rounded-2xl border border-stone-200/90 p-2.5 sm:p-4 flex flex-col justify-between shadow-2xs hover:shadow-md hover:border-stone-300 transition-colors">
      <div>
        <div className="relative aspect-square rounded-xl bg-white overflow-hidden mb-2.5">
          {discountPct > 0 && (
            <span className="absolute top-1 left-1 z-10 px-1.5 py-0.5 rounded bg-[#D91F26] text-white text-[9px] sm:text-[10px] font-bold">
              {discountPct}% OFF
            </span>
          )}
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
              width={240}
              height={240}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-1.5"
            />
          </button>
          <LiquidHeartButton
            active={isWishlisted}
            onClick={() => onToggleWishlist(product.id)}
            ariaLabel={isWishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            className="absolute top-0.5 right-0.5 w-9 h-9 flex items-center justify-center rounded-full bg-white/95 border border-stone-100 hover:bg-stone-50"
            iconClassName="w-4 h-4"
          />
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct?.(product.id)}
          className="w-full text-left cursor-pointer focus:outline-none group"
        >
          <h3 className="text-sm sm:text-[15px] font-bold text-stone-900 group-hover:text-[#06281E] leading-snug line-clamp-1">
            {product.shortName || product.name}
          </h3>
        </button>
        {product.subtitle && (
          <p className="text-xs text-stone-600 line-clamp-1 mt-0.5">
            {product.subtitle}
          </p>
        )}
        <p className="text-xs sm:text-sm font-medium text-stone-600 mt-0.5">
          {product.packageSize}
        </p>
      </div>

      <div className="pt-2.5 space-y-2">
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-base sm:text-lg font-bold text-[#D91F26] font-mono tabular-nums">
            ₹{product.price.toLocaleString('en-IN')}
          </span>
          {product.mrp > product.price && (
            <span className="text-xs text-stone-500 line-through font-mono tabular-nums">
              ₹{product.mrp.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        {!product.inStock ? (
          <button
            type="button"
            disabled
            className="w-full h-8 sm:h-9 rounded-full bg-stone-100 text-stone-400 border border-stone-200 text-xs font-bold flex items-center justify-center cursor-not-allowed"
          >
            Out of Stock
          </button>
        ) : qtyInCart > 0 ? (
          <div className="w-full h-10 rounded-full bg-[#06281E] text-white flex items-center justify-between px-1 shadow-xs">
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
              aria-label={`Remove one ${product.name}`}
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <Minus className="w-4 h-4 text-[#EBC986]" />
            </button>
            <span className="text-sm font-bold font-mono tabular-nums">{qtyInCart}</span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
              aria-label={`Add one more ${product.name}`}
              className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <Plus className="w-4 h-4 text-[#EBC986]" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            className="w-full h-10 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-white text-sm font-bold flex items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        )}
      </div>
    </div>
  );
});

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
  onOpenScanner,
  lastOrder,
  onRepeatOrder,
  onOpenProduct,
  deliveryLocation
}) => {
  const handleQuickAdd = useCallback((product: Product) => {
    onAddToCart(product, 1);
  }, [onAddToCart]);

  return (
    <section id="hero" className="bg-white">
      {/* 1. HERO BANNER CAROUSEL */}
      <HeroBannerCarousel
        onShopDaily={onShopDaily}
        onRequestQuote={onRequestQuote}
        onOpenScanner={onOpenScanner}
      />

      {/* 2. RETAIL & FUNCTIONS MODE CARDS (Compact height, zero dead gap) */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-2 sm:pb-3">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
          <button
            type="button"
            onClick={onShopDaily}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#08523c] via-[#063829] to-[#031c14] text-white p-3.5 sm:p-5 flex flex-col justify-between min-h-[138px] sm:min-h-[168px] shadow-sm hover:shadow-md transition-shadow active:scale-[0.99] cursor-pointer text-left border border-emerald-700/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-[#EBC986] stroke-[1.8]" />
              </div>
              <span className="hidden sm:inline-block px-3 py-1 rounded-md bg-white/10 text-xs font-bold tracking-wider uppercase text-[#F6DDA0]">
                Daily Needs
              </span>
            </div>
            <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-serif text-base sm:text-2xl font-bold text-white leading-tight">
                  Retail Shopping
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 leading-snug line-clamp-2">
                  Daily groceries, dals, oils &amp; dry fruits.
                </p>
              </div>
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#EBC986] text-[#05231A] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onShopFunctions}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#881624] via-[#66101B] to-[#3d060d] text-white p-3.5 sm:p-5 flex flex-col justify-between min-h-[138px] sm:min-h-[168px] shadow-sm hover:shadow-md transition-shadow active:scale-[0.99] cursor-pointer text-left border border-rose-700/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 40 32" className="w-5 h-4 sm:w-7 sm:h-6" fill="none" aria-hidden="true">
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
              <span className="hidden sm:inline-block px-3 py-1 rounded-md bg-white/10 text-xs font-bold tracking-wider uppercase text-[#F6DDA0]">
                All Hyderabad
              </span>
            </div>
            <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-serif text-base sm:text-2xl font-bold text-white leading-tight">
                  Functions &amp; Events
                </h2>
                <p className="text-xs sm:text-sm text-rose-100/90 mt-1 leading-snug line-clamp-2">
                  Weddings, dawat &amp; bulk packs.
                </p>
              </div>
              <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#EBC986] text-[#490811] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        </div>

        {/* Repeat Last Order Strip (shown only for returning buyers) */}
        {lastOrder && lastOrder.items.length > 0 && onRepeatOrder && (
          <div className="mt-3 rounded-xl bg-[#FAF6ED] border border-[#E5D3B3] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-stone-900 truncate">
                  Reorder last basket ({lastOrder.items.length} items) · ₹{lastOrder.grandTotal.toLocaleString('en-IN')}
                </div>
                <div className="text-xs text-stone-600 truncate">
                  Order #{lastOrder.id} · Delivered to {deliveryLocation || 'your address'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRepeatOrder(lastOrder)}
              className="px-4 py-2 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer active:scale-95 transition-colors shrink-0"
            >
              Repeat
            </button>
          </div>
        )}
      </div>

      {/* 3. BEST SELLERS */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-7 sm:pt-5 sm:pb-9">
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7A5415]">
              Customer Favourites
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-0.5">
              Best Sellers
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRequestQuote}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-[#06281E] cursor-pointer"
            >
              <span>Bulk Quote</span>
            </button>
            <button
              type="button"
              onClick={onShopDaily}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#06281E] hover:underline cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex lg:grid lg:grid-cols-4 gap-3 sm:gap-5 overflow-x-auto lg:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 lg:mx-0 lg:px-0">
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

      {/* 4. TRUST STRIP (Strict vertical icon-under-icon alignment) */}
      <div className="bg-[#EBF3EE] border-y border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-4 sm:gap-x-6 lg:gap-y-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">Free Delivery</div>
                <div className="text-xs text-stone-600 leading-tight mt-0.5">≤5 km · Same-day delivery</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">Easy Payment</div>
                <div className="text-xs text-stone-600 leading-tight mt-0.5">COD &amp; Online Payment</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <Boxes className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">Event &amp; Family Packs</div>
                <div className="text-xs text-stone-600 leading-tight mt-0.5">Best Direct Rates</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-stone-900 leading-tight">Quality</div>
                <div className="text-xs text-stone-600 leading-tight mt-0.5">Assured</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
