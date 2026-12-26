import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Heart,
  Plus,
  Minus,
  RotateCcw,
  CreditCard,
  Clock,
  Camera,
  Sparkles,
  Boxes,
  CheckCircle2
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
    subtitle: 'Hand-picked pantry staples, nuts, spices and bulk wedding essentials delivered straight from our Alinagar store.',
    cta: 'Shop Now',
    image: '/images/hero_dryfruits_emerald.jpg',
    action: 'daily' as const
  },
  {
    id: 'wedding',
    kicker: 'WEDDING & CATERING',
    title: '25kg Basmati Sacks & Pure Desi Ghee Tins',
    subtitle: 'Wholesale-grade packs for weddings, dawat, and family functions at direct store rates.',
    cta: 'Plan Event',
    image: '/images/wedding_bulk_supplies.jpg',
    action: 'events' as const
  },
  {
    id: 'daily',
    kicker: 'FRESH DAILY KIRANA',
    title: 'Stone-Milled Flour, Spices & Pure Oils',
    subtitle: 'Everyday household essentials packed fresh daily with honest pricing and quick dispatch.',
    cta: 'Shop Daily',
    image: '/images/hero_grocery_store.jpg',
    action: 'daily' as const
  }
];

const HeroBannerCarousel: React.FC<{
  onShopDaily: () => void;
  onShopFunctions: () => void;
  onOpenScanner: () => void;
}> = React.memo(({ onShopDaily, onShopFunctions, onOpenScanner }) => {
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
    <div className="lg:max-w-7xl lg:mx-auto lg:px-8 lg:pt-6">
      <div className="relative overflow-hidden bg-[#042118] lg:rounded-2xl min-h-[260px] sm:min-h-[310px] lg:min-h-[360px] flex items-center shadow-sm">
        {SLIDES.map((slide, idx) => (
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
                target.src = '/images/hero_grocery_store.jpg';
              }
            }}
          />
        ))}

        <div
          aria-hidden="true"
          className={`absolute inset-0 ${
            activeSlide === 0
              ? 'bg-gradient-to-r from-[#042118]/95 via-[#042118]/65 to-transparent sm:from-[#042118]/88 sm:via-[#042118]/42'
              : 'bg-gradient-to-r from-[#042118]/96 via-[#042118]/82 to-[#042118]/30'
          }`}
        />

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

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-1">
            <button
              type="button"
              onClick={handleSlideAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F6DDA0] to-[#DFB05C] hover:from-[#fae5b0] hover:to-[#e5ba6b] text-[#05231A] text-xs sm:text-sm font-bold shadow-md transition-transform active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <span>{currentSlide.cta}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#EBC986]/50 bg-[#042118]/75 hover:bg-[#073628] text-[#F6DDA0] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Scan List</span>
            </button>
          </div>

          {/* 3 Mini Trust Badges inside Hero Banner */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/12 border border-white/20 text-[10px] sm:text-[11px] font-semibold text-amber-50">
              <ShieldCheck className="w-3.5 h-3.5 text-[#EBC986] shrink-0" />
              <span>Trusted Since 1977</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/12 border border-white/20 text-[10px] sm:text-[11px] font-semibold text-amber-50">
              <Truck className="w-3.5 h-3.5 text-[#EBC986] shrink-0" />
              <span>Free Delivery ≤5 km</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/12 border border-white/20 text-[10px] sm:text-[11px] font-semibold text-amber-50">
              <Clock className="w-3.5 h-3.5 text-[#EBC986] shrink-0" />
              <span>Same-Day Delivery</span>
            </span>
          </div>
        </div>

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
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={isWishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
            className="absolute top-0.5 right-0.5 w-9 h-9 flex items-center justify-center rounded-full bg-white/95 border border-stone-100 hover:bg-stone-50 transition-colors cursor-pointer"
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
          <h3 className="text-xs sm:text-sm font-bold text-stone-900 group-hover:text-[#06281E] leading-snug line-clamp-1">
            {product.shortName || product.name}
          </h3>
        </button>
        {product.subtitle && (
          <p className="text-[10px] sm:text-[11px] text-stone-500 line-clamp-1 mt-0.5">
            {product.subtitle}
          </p>
        )}
        <p className="text-[10px] sm:text-xs font-medium text-stone-600 mt-0.5">
          {product.packageSize}
        </p>
      </div>

      <div className="pt-2.5 space-y-2">
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span className="text-sm sm:text-base font-bold text-[#D91F26] font-mono tabular-nums">
            ₹{product.price.toLocaleString('en-IN')}
          </span>
          {product.mrp > product.price && (
            <span className="text-[10px] sm:text-xs text-stone-500 line-through font-mono tabular-nums">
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
          <div className="w-full h-9 rounded-full bg-[#06281E] text-white flex items-center justify-between px-1 shadow-xs">
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
              aria-label={`Remove one ${product.name}`}
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <Minus className="w-3.5 h-3.5 text-[#EBC986]" />
            </button>
            <span className="text-xs font-bold font-mono tabular-nums">{qtyInCart}</span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
              aria-label={`Add one more ${product.name}`}
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <Plus className="w-3.5 h-3.5 text-[#EBC986]" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onQuickAdd(product)}
            className="w-full h-8 sm:h-9 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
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
        onShopFunctions={onShopFunctions}
        onOpenScanner={onOpenScanner}
      />

      {/* 2. TALL RETAIL & FUNCTIONS MODE CARDS */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-6">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
          <button
            type="button"
            onClick={onShopDaily}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#08523c] via-[#063829] to-[#031c14] text-white p-3.5 sm:p-6 flex flex-col justify-between min-h-[138px] sm:min-h-[172px] shadow-sm hover:shadow-md transition-shadow active:scale-[0.99] cursor-pointer text-left border border-emerald-700/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-[#EBC986] stroke-[1.8]" />
              </div>
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-md bg-white/10 text-[10px] font-bold tracking-wider uppercase text-[#F6DDA0]">
                Daily Needs
              </span>
            </div>
            <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-serif text-[15px] sm:text-xl font-bold text-white leading-tight">
                  Retail Shopping
                </h2>
                <p className="text-[11px] sm:text-sm text-emerald-100/85 mt-1 leading-snug line-clamp-2">
                  Daily groceries, dals, oils &amp; dry fruits.
                </p>
              </div>
              <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#EBC986] text-[#05231A] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onShopFunctions}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#881624] via-[#66101B] to-[#3d060d] text-white p-3.5 sm:p-6 flex flex-col justify-between min-h-[138px] sm:min-h-[172px] shadow-sm hover:shadow-md transition-shadow active:scale-[0.99] cursor-pointer text-left border border-rose-700/40"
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
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-md bg-white/10 text-[10px] font-bold tracking-wider uppercase text-[#F6DDA0]">
                Bulk &amp; Events
              </span>
            </div>
            <div className="mt-3 sm:mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-serif text-[15px] sm:text-xl font-bold text-white leading-tight">
                  Functions &amp; Events
                </h2>
                <p className="text-[11px] sm:text-sm text-rose-100/85 mt-1 leading-snug line-clamp-2">
                  Weddings, dawat &amp; bulk packs.
                </p>
              </div>
              <span className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#EBC986] text-[#490811] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
          </button>
        </div>

        {/* Repeat Last Order Strip (shown only for returning buyers) */}
        {lastOrder && lastOrder.items.length > 0 && onRepeatOrder && (
          <div className="mt-4 rounded-xl bg-[#FAF6ED] border border-[#E5D3B3] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#06281E] text-[#EBC986] flex items-center justify-center shrink-0">
                <RotateCcw className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900 truncate">
                  Reorder last basket ({lastOrder.items.length} items) · ₹{lastOrder.grandTotal.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-stone-500 truncate">
                  Order #{lastOrder.id} · Delivered to {deliveryLocation || 'your address'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRepeatOrder(lastOrder)}
              className="px-3.5 py-1.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold whitespace-nowrap cursor-pointer active:scale-95 transition-colors shrink-0"
            >
              Repeat
            </button>
          </div>
        )}
      </div>

      {/* 3. BEST SELLERS */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7A5415]">
              Customer Favourites
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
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
                <div className="text-xs font-bold text-stone-900 leading-tight">Free Delivery</div>
                <div className="text-[11px] text-stone-600 leading-tight mt-0.5">≤5 km · Same-day delivery</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900 leading-tight">Easy Payment</div>
                <div className="text-[11px] text-stone-600 leading-tight mt-0.5">COD &amp; Online Payment</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <Boxes className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900 leading-tight">Event &amp; Family Packs</div>
                <div className="text-[11px] text-stone-600 leading-tight mt-0.5">Best Direct Rates</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-[#06281E] stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900 leading-tight">Quality</div>
                <div className="text-[11px] text-stone-600 leading-tight mt-0.5">Assured</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
