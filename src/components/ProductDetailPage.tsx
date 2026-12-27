import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Zap,
  Truck,
  ShieldCheck,
  Store,
  CreditCard,
  Clock,
  MessageSquareQuote,
  BadgeCheck,
  RotateCcw,
  Package
} from 'lucide-react';
import { Product, StoreSettings } from '../types';
import { SHOP_INFO } from '../lib/deliveryZone';
import { getProductFallbackDescription, getProductGallerySlides } from '../lib/productMedia';
import { getProductBackLabelInfo } from '../data/productBackLabels';
import { buildProductSpecs } from '../lib/productSpecs';
import { VariantOption } from '../lib/productVariants';

interface ProductDetailPageProps {
  product: Product;
  variantOptions?: VariantOption[];
  relatedProducts: Product[];
  isWishlisted: boolean;
  qtyInCart: number;
  storeSettings?: StoreSettings;
  onBack: () => void;
  onSelectProduct: (productId: string) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRequestQuote: (productName: string) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  'dry-fruits': 'Dry Fruits & Nuts',
  'pulses-staples': 'Dals, Pulses & Staples',
  'flour-grains': 'Atta, Rawa, Millets & Rice',
  'oils-ghee': 'Oils & Ghee',
  'spices-masalas': 'Spices & Masalas',
  'pantry-snacks': 'Tea, Breakfast & Pantry',
  'wedding-bulk': 'Functions & Bulk',
  'all': 'All Products'
};

export const ProductDetailPage: React.FC<ProductDetailPageProps> = React.memo(({
  product,
  variantOptions = [],
  relatedProducts,
  isWishlisted,
  qtyInCart,
  onBack,
  onSelectProduct,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onUpdateQuantity,
  onRequestQuote
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedQty, setSelectedQty] = useState(1);
  const [detailsTab, setDetailsTab] = useState<'specs' | 'manufacturer'>('specs');
  const galleryRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveSlide(0);
    setSelectedQty(1);
    setDetailsTab('specs');
    if (galleryRef.current) {
      galleryRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [product.id]);

  const slides = getProductGallerySlides(product);
  const fssaiSlideIndex = slides.length - 1;
  const fullDescription = getProductFallbackDescription(product);
  const backLabelInfo = getProductBackLabelInfo(product.id, {
    name: product.name,
    packageSize: product.packageSize,
    category: product.category,
  });
  const specs = buildProductSpecs(product, backLabelInfo ?? undefined);

  const goToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    setActiveSlide(clamped);
    const el = galleryRef.current;
    if (el) {
      el.scrollTo({ left: el.clientWidth * clamped, behavior: 'smooth' });
    }
  };

  const handleGalleryScroll = () => {
    const el = galleryRef.current;
    if (!el || el.clientWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeSlide && idx >= 0 && idx < slides.length) {
      setActiveSlide(idx);
    }
  };

  const discountPct =
    !product.pricePending && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const savings =
    !product.pricePending && product.mrp > product.price
      ? product.mrp - product.price
      : 0;

  return (
    <section className="bg-white min-h-[70vh] border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Top Breadcrumb / Back Navigation */}
        <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-stone-200">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#06281E] hover:text-emerald-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-stone-500 truncate min-w-0">
            <span className="hidden sm:inline">Aziz&amp;co.</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="truncate">{CATEGORY_LABELS[product.category] || 'Store'}</span>
            <span aria-hidden="true">/</span>
            <span className="text-stone-900 font-semibold truncate">{product.shortName || product.name}</span>
          </div>
        </div>

        {/* Main 2-Column Amazon / Flipkart Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* LEFT: 2-Slide Swipeable Image Gallery (Slide 1 = Product, Slide 2 = FSSAI License) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-3">
            <div className="relative rounded-2xl border border-stone-200 bg-[#FFFDF9] overflow-hidden shadow-xs">
              {/* Slide track */}
              <div
                ref={galleryRef}
                onScroll={handleGalleryScroll}
                className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
              >
                {slides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="w-full shrink-0 snap-center aspect-square flex flex-col items-center justify-center p-4 sm:p-6 bg-white relative"
                  >
                    {slide.kind === 'back' && !slide.src ? (
                      backLabelInfo ? (
                        <div className="w-full h-full rounded-xl border border-stone-200 bg-[#FAF9F5] p-4 sm:p-6 flex flex-col justify-between text-left overflow-y-auto">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#06281E]">
                                Slide 2 · Pack Label Info
                              </span>
                              <span className="text-[10px] font-mono text-stone-500">
                                {product.packageSize}
                              </span>
                            </div>

                            <div>
                              <h3 className="font-serif text-base font-bold text-stone-900 leading-snug">
                                {product.name}
                              </h3>
                              <p className="text-[11px] font-semibold text-stone-700 mt-2">
                                Typical Ingredients
                              </p>
                              <p className="text-[11px] text-stone-600 leading-relaxed mt-0.5">
                                {backLabelInfo.ingredients}
                              </p>
                            </div>

                            {backLabelInfo.highlights && backLabelInfo.highlights.length > 0 && (
                              <div className="space-y-1">
                                <p className="text-[11px] font-semibold text-stone-700">
                                  Nutrition Highlights
                                </p>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {backLabelInfo.highlights.map((row) => (
                                    <div
                                      key={row.label}
                                      className="rounded-lg bg-white border border-stone-200 px-2.5 py-1.5"
                                    >
                                      <div className="text-[10px] text-stone-500">{row.label}</div>
                                      <div className="text-[11px] font-mono font-bold text-stone-900">
                                        {row.value}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {backLabelInfo.storage && (
                              <div>
                                <p className="text-[11px] font-semibold text-stone-700">Storage</p>
                                <p className="text-[11px] text-stone-600 leading-relaxed mt-0.5">
                                  {backLabelInfo.storage}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="pt-3 mt-2 border-t border-stone-200 flex items-center justify-between gap-2">
                            <span className="text-[10px] text-stone-500 leading-tight">
                              {backLabelInfo.note || 'Typical pack / food info · actual batch label may vary slightly'}
                            </span>
                            <button
                              type="button"
                              onClick={() => goToSlide(fssaiSlideIndex)}
                              className="px-2.5 py-1 rounded-lg bg-[#06281E] text-[#F5E1B5] text-[10px] font-bold shrink-0 cursor-pointer hover:bg-[#0b3e2f] transition-colors"
                            >
                              FSSAI &rarr;
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full rounded-xl border-2 border-dashed border-stone-200 bg-[#FAF9F5] p-5 sm:p-8 flex flex-col items-center justify-center text-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-[#EBF3EE] text-[#06281E] flex items-center justify-center">
                            <Package className="w-6 h-6" />
                          </div>
                          <div className="space-y-1 max-w-xs">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-900">
                              Slide 2 · Back Photo &amp; Label
                            </div>
                            <h3 className="font-serif text-lg font-bold text-stone-900 leading-snug">
                              {product.name}
                            </h3>
                            <p className="text-xs text-stone-600 font-mono">
                              Pack Size: {product.packageSize}
                            </p>
                          </div>
                          <p className="text-xs text-stone-500 max-w-xs leading-relaxed">
                            Back-of-pack photo can be uploaded from the Owner Dashboard. All stock is fresh and sealed from {SHOP_INFO.name} (Est. 1977).
                          </p>
                          <button
                            type="button"
                            onClick={() => goToSlide(fssaiSlideIndex)}
                            className="mt-1 px-3.5 py-1.5 rounded-lg bg-[#06281E] text-[#F5E1B5] text-[11px] font-bold cursor-pointer hover:bg-[#0b3e2f] transition-colors"
                          >
                            View Slide 3: FSSAI License &rarr;
                          </button>
                        </div>
                      )
                    ) : (
                      <img
                        src={slide.src}
                        alt={slide.alt}
                        fetchPriority={idx === 0 ? 'high' : 'low'}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (!target.dataset.triedFallback && idx === 0) {
                            target.dataset.triedFallback = 'true';
                            target.src = '/images/hero_grocery_store.jpg';
                          }
                        }}
                      />
                    )}
                    {slide.kind === 'back' && slide.src && (
                      <div className="absolute bottom-3 left-3 rounded-lg bg-stone-900/80 text-white px-2.5 py-1 text-[11px] font-semibold">
                        Back Photo · Ingredients / Pack Label
                      </div>
                    )}
                    {slide.kind === 'fssai' && (
                      <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-[#06281E]/95 text-[#F5E1B5] px-3 py-1.5 text-center text-[11px] font-medium">
                        <span className="font-bold">FSSAI Registered</span> · Reg: <span className="font-mono tabular-nums">{SHOP_INFO.fssai}</span> · GSTIN: <span className="font-mono">{SHOP_INFO.gstin}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Left / Right Slide Arrows */}
              {activeSlide > 0 && (
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide - 1)}
                  aria-label="Previous image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-stone-200 shadow-md flex items-center justify-center text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {activeSlide < slides.length - 1 && (
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide + 1)}
                  aria-label="Next image (FSSAI License)"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white border border-stone-200 shadow-md flex items-center justify-center text-stone-800 hover:bg-stone-50 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {/* Wishlist heart */}
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white border border-stone-200 shadow-sm flex items-center justify-center hover:bg-stone-50 cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? 'text-rose-600 fill-rose-600' : 'text-rose-500'
                  }`}
                />
              </button>

              {/* Top-left badge */}
              {activeSlide === 0 && (product.packBadge || discountPct > 0) && (
                <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
                  {product.packBadge && (
                    <span className="bg-[#06281E] text-[#F5DEAB] text-[11px] font-bold px-2.5 py-1 rounded shadow-xs">
                      {product.packBadge}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="bg-[#D91F26] text-white text-[11px] font-bold px-2.5 py-1 rounded shadow-xs font-mono tabular-nums">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
              )}

              {/* Counter 1 / 2 */}
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-stone-900/80 text-white text-[11px] font-mono font-bold tabular-nums pointer-events-none">
                {activeSlide + 1} / {slides.length}
              </div>
            </div>

            {/* Thumbnail Strip (Front, Back, Extra Photos, FSSAI License) */}
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`flex items-center gap-2 p-2 rounded-xl border-2 cursor-pointer transition-colors shrink-0 text-left ${
                    slides.length <= 2 ? 'flex-1' : 'min-w-[132px]'
                  } ${
                    activeSlide === idx
                      ? 'border-[#06281E] bg-[#EBF3EE]/60'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  {slide.src ? (
                    <img
                      src={slide.src}
                      alt={slide.label}
                      loading="lazy"
                      decoding="async"
                      className="w-11 h-11 rounded-lg object-contain bg-white border border-stone-100 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-stone-100 border border-dashed border-stone-300 flex items-center justify-center text-stone-500 shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-bold text-stone-900 truncate">{slide.label}</div>
                    <div className="text-[10px] text-stone-500 truncate">{slide.sublabel}</div>
                  </div>
                </button>
              ))}
            </div>

            <p className="text-[11px] text-stone-500 text-center sm:text-left">
              {SHOP_INFO.imageDisclaimer}
            </p>
          </div>

          {/* RIGHT: Details, Price, Quantity, Actions & Specs */}
          <div className="lg:col-span-7 space-y-5">
            {/* Title & Origin */}
            <div className="space-y-1.5 pb-4 border-b border-stone-200">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800">
                <span>{CATEGORY_LABELS[product.category] || 'Store Essential'}</span>
                {product.isBulk && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#73131F]">Function / Bulk Pack</span>
                  </>
                )}
                {product.inStock ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-bold">In Stock</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-rose-700 font-bold">Out of Stock</span>
                  </>
                )}
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 leading-tight">
                {product.name}
              </h1>

              {(product.regionalName || product.subtitle) && (
                <p className="text-sm text-stone-600">
                  {[product.regionalName, product.subtitle].filter(Boolean).join(' · ')}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-stone-600">
                <span>Pack Size: <strong className="text-stone-900">{product.packageSize}</strong></span>
                {product.origin && (
                  <span>Origin / Brand: <strong className="text-stone-900">{product.origin}</strong></span>
                )}
              </div>

              {variantOptions.length > 1 && (
                <div className="pt-3 space-y-2.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-700">
                    Choose Pack Size
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {variantOptions.map((opt) => {
                      const active = opt.product.id === product.id;
                      return (
                        <button
                          key={opt.product.id}
                          type="button"
                          onClick={() => onSelectProduct(opt.product.id)}
                          className={`px-4 py-2.5 rounded-xl border-2 text-left transition-colors cursor-pointer min-w-[96px] ${
                            active
                              ? 'border-[#06281E] bg-[#06281E] text-[#F5E1B5] shadow-sm'
                              : 'border-stone-300 bg-white text-stone-900 hover:border-[#06281E]/60'
                          }`}
                        >
                          <div className="text-sm font-bold leading-tight">{opt.label}</div>
                          {!opt.product.pricePending && (
                            <div className={`text-xs font-mono font-semibold tabular-nums mt-0.5 ${active ? 'text-[#EBC986]' : 'text-stone-600'}`}>
                              ₹{opt.product.price.toLocaleString('en-IN')}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Price Box */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF9F5] border-2 border-stone-200 space-y-2">
              {product.pricePending ? (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-amber-900">
                    Custom Rate on Request
                  </div>
                  <p className="text-sm text-stone-600">
                    Prices for this item are quoted personally by Aziz&amp;co. based on your order quantity and daily stock rate.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="text-3xl sm:text-4xl font-bold text-[#D91F26] font-mono tabular-nums">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    {product.mrp > product.price && (
                      <span className="text-lg text-stone-400 line-through font-mono tabular-nums">
                        ₹{product.mrp.toLocaleString('en-IN')}
                      </span>
                    )}
                    {discountPct > 0 && (
                      <span className="text-xs sm:text-sm font-bold text-emerald-900 bg-emerald-100 px-2.5 py-1 rounded-lg font-mono tabular-nums">
                        Save ₹{savings.toLocaleString('en-IN')} ({discountPct}%)
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600">
                    <span>Per <strong className="text-stone-900">{product.unit}</strong> ({product.packageSize})</span>
                  </div>
                </>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1.5 rounded-2xl border border-stone-200/80 bg-[#FFFEFB] p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 font-mono">
                Product Description
              </h2>
              <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                {fullDescription}
              </p>
            </div>

            {/* Action Controls (Quantity + Add to Cart + Buy Now / Ask Rate) */}
            <div className="space-y-3 pt-1">
              {!product.inStock ? (
                <button
                  type="button"
                  disabled
                  className="w-full h-12 rounded-xl bg-stone-100 text-stone-400 border border-stone-200 text-sm font-bold cursor-not-allowed"
                >
                  Currently Out of Stock
                </button>
              ) : product.pricePending ? (
                <button
                  type="button"
                  onClick={() => onRequestQuote(`${product.name} (${product.packageSize})`)}
                  className="w-full h-12 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                >
                  <MessageSquareQuote className="w-4 h-4" />
                  <span>Request Custom Rate Quote</span>
                </button>
              ) : (
                <>
                  {/* Quantity Selector */}
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-sm font-bold text-stone-800">
                      Quantity:
                    </span>
                    <div className="inline-flex items-center rounded-xl border-2 border-stone-300 bg-stone-50 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-11 h-11 flex items-center justify-center hover:bg-stone-200 text-stone-900 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-12 text-center font-mono font-bold text-base tabular-nums text-stone-900">
                        {selectedQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedQty((q) => Math.min(50, q + 1))}
                        aria-label="Increase quantity"
                        className="w-11 h-11 flex items-center justify-center hover:bg-stone-200 text-stone-900 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    {qtyInCart > 0 && (
                      <div className="flex items-center gap-2 text-sm text-emerald-800 font-bold">
                        <span>{qtyInCart} in cart</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(product.id, 0)}
                          className="text-stone-500 hover:text-rose-600 underline cursor-pointer font-semibold"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Primary Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onAddToCart(product, selectedQty)}
                      className="h-14 px-6 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-base font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors active:scale-[0.98]"
                    >
                      <ShoppingCart className="w-5 h-5 text-[#EBC986]" />
                      <span>Add to Cart</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onBuyNow(product, selectedQty)}
                      className="h-14 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-base font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors active:scale-[0.98]"
                    >
                      <Zap className="w-5 h-5" />
                      <span>Buy Now</span>
                    </button>
                  </div>

                  {product.isBulk && (
                    <button
                      type="button"
                      onClick={() => onRequestQuote(`${product.name} (${product.packageSize})`)}
                      className="w-full h-11 rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <MessageSquareQuote className="w-4 h-4 text-[#06281E]" />
                      <span>Need Function Quantity? Ask Custom Quote</span>
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Delivery & Trust Info Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EBF3EE]/70 border border-emerald-900/10 text-xs">
                <Truck className="w-4 h-4 text-[#06281E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-stone-900">Same-Day Delivery</div>
                  <div className="text-stone-600 mt-0.5">
                    {product.isBulk
                      ? 'Delivery available anywhere in Hyderabad for Functions & Events orders.'
                      : `Free ≤5 km only (min ₹${SHOP_INFO.minOnlineOrder.toLocaleString('en-IN')}). No delivery beyond 5 km.`}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EBF3EE]/70 border border-emerald-900/10 text-xs">
                <Store className="w-4 h-4 text-[#06281E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-stone-900">Free Store Pickup</div>
                  <div className="text-stone-600 mt-0.5">Alinagar, Jahanuma Rd · 7 AM – 10 PM daily.</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF9F5] border border-stone-200 text-xs">
                <CreditCard className="w-4 h-4 text-[#06281E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-stone-900">2 Easy Payment Options</div>
                  <div className="text-stone-600 mt-0.5">Cash on Delivery (COD) &amp; Online Payment.</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF9F5] border border-stone-200 text-xs">
                <Clock className="w-4 h-4 text-[#06281E] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-stone-900">15-Minute Easy Cancel</div>
                  <div className="text-stone-600 mt-0.5">Cancel anytime within 15 minutes of ordering.</div>
                </div>
              </div>
            </div>

            {/* All Details: Specifications / Manufacturer info Tabs */}
            <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
              <div className="px-4 pt-3.5 pb-3 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-stone-900">All details</h2>
                <button
                  type="button"
                  onClick={() => goToSlide(fssaiSlideIndex)}
                  className="text-xs font-bold text-[#06281E] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <BadgeCheck className="w-4 h-4" />
                  <span>View FSSAI Photo</span>
                </button>
              </div>

              <div className="px-4 pt-3 flex items-center gap-2" role="tablist" aria-label="Product details tabs">
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailsTab === 'specs'}
                  onClick={() => setDetailsTab('specs')}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    detailsTab === 'specs'
                      ? 'bg-[#06281E] text-[#F5E1B5]'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  Specifications
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={detailsTab === 'manufacturer'}
                  onClick={() => setDetailsTab('manufacturer')}
                  className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    detailsTab === 'manufacturer'
                      ? 'bg-[#06281E] text-[#F5E1B5]'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  Manufacturer info
                </button>
              </div>

              {detailsTab === 'specs' ? (
                <div className="p-4 space-y-5 text-sm">
                  {/* In the Box */}
                  <div className="pb-4 border-b border-stone-100 space-y-1.5">
                    <div className="font-bold text-stone-900">In the Box</div>
                    <div>
                      <div className="text-xs text-stone-500">Pack of</div>
                      <div className="text-stone-900 font-medium mt-0.5">{specs.inTheBox.replace(/^Pack of\s+/i, '')}</div>
                    </div>
                  </div>

                  {/* General 2-Column Grid */}
                  <div className="space-y-3">
                    <div className="font-bold text-stone-900">General</div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                      <div>
                        <div className="text-xs text-stone-500">Brand</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.brand}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Type</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.type}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Quantity</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.quantity}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Form</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.form}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">FSSAI Number</div>
                        <div className="text-stone-900 font-mono tabular-nums mt-0.5">{specs.fssaiNumber}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Common Name</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.commonName}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Organic</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.organic}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Container Type</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.containerType}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Maximum Shelf Life</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.maxShelfLife}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Nutrient Content</div>
                        <div className="text-stone-900 font-medium mt-0.5 leading-snug">{specs.nutrientContent}</div>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <div className="text-xs text-stone-500">Model Name</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.modelName}</div>
                      </div>
                      <div>
                        <div className="text-xs text-stone-500">Net Quantity</div>
                        <div className="text-stone-900 font-medium mt-0.5">{specs.netQuantity}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-xs text-stone-500">Ingredients</div>
                        <div className="text-stone-900 font-medium mt-0.5 leading-relaxed">{specs.ingredients}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-xs text-stone-500">Storage</div>
                        <div className="text-stone-900 font-medium mt-0.5 leading-relaxed">{specs.storage}</div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 space-y-3.5 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                    <div>
                      <div className="text-xs text-stone-500">Packed &amp; Sold By</div>
                      <div className="text-stone-900 font-semibold mt-0.5">{SHOP_INFO.name} (Est. 1977)</div>
                    </div>
                    <div>
                      <div className="text-xs text-stone-500">Country of Origin</div>
                      <div className="text-stone-900 font-medium mt-0.5">{specs.countryOfOrigin}</div>
                    </div>
                    <div>
                      <div className="text-xs text-stone-500">FSSAI Reg. No.</div>
                      <div className="text-stone-900 font-mono tabular-nums mt-0.5">{SHOP_INFO.fssai}</div>
                    </div>
                    <div>
                      <div className="text-xs text-stone-500">GSTIN</div>
                      <div className="text-stone-900 font-mono mt-0.5">{SHOP_INFO.gstin}</div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-xs text-stone-500">Registered Address</div>
                      <div className="text-stone-900 font-medium mt-0.5 leading-relaxed">{SHOP_INFO.registeredAddress}</div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-xs text-stone-500">Customer Care</div>
                      <div className="text-stone-900 font-medium mt-0.5">
                        {SHOP_INFO.phones[0]} / {SHOP_INFO.phones[1]} · {SHOP_INFO.email}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-stone-500 pt-2 border-t border-stone-100 leading-relaxed">
                    Batch details, shelf life, and printed manufacturer markings may vary slightly by pack — please check the physical label upon delivery.
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-stone-500">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Quality assured by Aziz&amp;co., Alinagar, Jahanuma Road, Hyderabad. Need help? Call {SHOP_INFO.phones[0]}.</span>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-12 pt-8 border-t border-stone-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                More From This Category
              </h2>
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-bold text-[#06281E] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Browse More</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {relatedProducts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProduct(item.id)}
                  className="text-left bg-white rounded-xl border border-stone-200 p-2.5 hover:border-[#06281E] hover:shadow-md transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-square rounded-lg bg-white overflow-hidden mb-2 border border-stone-100">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-1"
                      />
                    </div>
                    <div className="text-sm font-bold text-stone-900 line-clamp-2 leading-tight">
                      {item.shortName || item.name}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5 truncate">
                      {item.packageSize}
                    </div>
                  </div>
                  <div className="pt-2">
                    {item.pricePending ? (
                      <span className="text-xs font-bold text-amber-800">Rate on request</span>
                    ) : (
                      <span className="text-sm font-bold text-[#D91F26] font-mono tabular-nums">
                        ₹{item.price.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
});
