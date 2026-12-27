import React, { useState, useMemo, useCallback, useDeferredValue } from 'react';
import { Search, Plus, Minus, Heart, MessageSquareQuote, ArrowRight, Mic, MicOff, X } from 'lucide-react';
import { Product, ProductCategory, StoreSettings } from '../types';
import { SHOP_INFO } from '../lib/deliveryZone';
import { useVoiceSearch } from '../lib/useVoiceSearch';
import {
  CatalogFilter,
  isRetailRiceItem,
  sortPantryWithTeaFirst,
  sortPulsesWithDalFirst
} from '../lib/productSorting';
import {
  GroupedProductEntry,
  VariantOption,
  groupProductsByVariant
} from '../lib/productVariants';
import { rankSearchResults } from '../utils/matchProduct';

interface DailyNeedsGridProps {
  products: Product[];
  wishlist?: string[];
  cartQuantities?: Record<string, number>;
  storeSettings?: StoreSettings;
  onToggleWishlist?: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onUpdateQuantity?: (productId: string, quantity: number) => void;
  onSelectForQuote?: (productName: string) => void;
  onOpenProduct?: (productId: string) => void;
  selectedCategory?: CatalogFilter;
  onSelectCategory?: (cat: CatalogFilter) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

const SHELF_ORDER: { value: CatalogFilter; title: string; subtitle: string }[] = [
  {
    value: 'rice',
    title: 'Rice',
    subtitle: 'Basmati No. 1, Golden Grain & Abida rice varieties'
  },
  {
    value: 'pulses-staples',
    title: 'Dals, Pulses & Daily Staples',
    subtitle: 'Fresh-stock dals, chana, rajma, dry coconut, sugar & salts'
  },
  {
    value: 'flour-grains',
    title: 'Atta, Rawa & Millets',
    subtitle: 'Aashirvaad, RAR, maida, besan, jawari & bajra'
  },
  {
    value: 'dry-fruits',
    title: 'Dry Fruits & Nuts',
    subtitle: 'Hand-graded kaju, badam, pista, khajoor, anjeer & saffron'
  },
  {
    value: 'pantry-snacks',
    title: 'Tea, Breakfast & Pantry',
    subtitle: 'Teas, oats, jam, Nutella, noodles, pastas, pickles & sauces'
  },
  {
    value: 'oils-ghee',
    title: 'Oils & Ghee',
    subtitle: 'Gold Drop, Healthy Heart, Dalda & Parachute packs'
  },
  {
    value: 'spices-masalas',
    title: 'Spices, Whole Garam & Masalas',
    subtitle: 'Whole spices, powders, Badshah boxes, pastes & food colors'
  }
];

interface BestSellerStyleCardProps {
  product: Product;
  displayTitle: string;
  variants: VariantOption[];
  onSelectVariant: (productId: string) => void;
  isWishlisted: boolean;
  qtyInCart: number;
  onToggleWishlist?: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
  onUpdateQuantity?: (productId: string, quantity: number) => void;
  onSelectForQuote?: (productName: string) => void;
  onOpenProduct?: (productId: string) => void;
}

const POPULAR_CHIPS = ['Kaju', 'Badam', 'Rice', 'Dal', 'Atta', 'Oil', 'Sugar', 'Ghee', 'Tea', 'Elaichi'];

const BestSellerStyleCard: React.FC<BestSellerStyleCardProps> = React.memo(({
  product,
  displayTitle,
  variants,
  onSelectVariant,
  isWishlisted,
  qtyInCart,
  onToggleWishlist,
  onQuickAdd,
  onUpdateQuantity,
  onSelectForQuote,
  onOpenProduct
}) => {
  const hasMultipleSizes = variants.length > 1;
  return (
    <div className="bg-white rounded-xl border border-stone-200 p-2.5 sm:p-3 flex flex-col justify-between shadow-2xs hover:shadow-md transition-shadow">
      <div>
        {/* Square Image + Wishlist Heart (matching Best Sellers) */}
        <div className="relative aspect-square rounded-lg bg-white overflow-hidden mb-2 border border-stone-100">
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
              className={`w-full h-full ${
                product.image.includes('brand_') ||
                product.image.includes('func_') ||
                (product.image.includes('bowl_') && !product.image.includes('item_')) ||
                (product.image.includes('item_') &&
                  !/item_(whole_black_urad|desi_chana|ajwain_seeds|kabab_chini|sont_powder|shah_zeera|lal_lobha|msg_crystals|barley_grains|batana_peas|murkul_chudwa|munakka|cinnamon_only|cloves_only|khopra_halves|khopra_powder)\.jpg/.test(
                    product.image
                  ))
                  ? 'object-contain p-1'
                  : 'object-cover'
              }`}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (!target.dataset.triedFallback) {
                  target.dataset.triedFallback = 'true';
                  target.src = '/images/hero_grocery_store.jpg';
                }
              }}
            />
          </button>

          {product.packBadge && (
            <span className="absolute top-1.5 left-1.5 bg-[#06281E]/95 text-[#F5DEAB] text-[11px] font-bold px-2 py-0.5 rounded shadow-2xs tracking-tight leading-none pointer-events-none">
              {product.packBadge}
            </span>
          )}

          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isWishlisted ? `Remove ${product.name} from saved` : `Save ${product.name}`}
              className="absolute top-1 right-1 w-7 h-7 flex items-center justify-center rounded-full bg-white/95 hover:bg-stone-50 shadow-2xs transition-colors cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isWishlisted ? 'text-rose-600 fill-rose-600' : 'text-rose-500'
                }`}
              />
            </button>
          )}
        </div>

        {/* Clean Metadata */}
        <button
          type="button"
          onClick={() => onOpenProduct?.(product.id)}
          className="w-full text-left cursor-pointer focus:outline-none group"
        >
          <h3 className="text-sm font-bold text-stone-900 group-hover:text-[#06281E] leading-snug line-clamp-2 min-h-[2.4rem]">
            {hasMultipleSizes ? displayTitle : (product.shortName || product.name)}
          </h3>
        </button>
        {(product.subtitle || product.regionalName) && (
          <p className="text-xs text-stone-600 leading-tight truncate mt-0.5">
            {product.subtitle || product.regionalName}
          </p>
        )}
        {hasMultipleSizes ? (
          <div className="flex flex-wrap items-center gap-1 mt-1.5" role="group" aria-label={`Select pack size for ${displayTitle}`}>
            {variants.map((v) => {
              const active = v.product.id === product.id;
              return (
                <button
                  key={v.product.id}
                  type="button"
                  onClick={() => onSelectVariant(v.product.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E]'
                      : 'bg-stone-50 text-stone-700 border-stone-300 hover:border-[#06281E]'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-stone-600 mt-0.5 truncate">
            {product.packageSize}
          </p>
        )}
      </div>

      {/* Price + Rounded Emerald + Add Button */}
      <div className="pt-2 space-y-1.5">
        {product.pricePending ? (
          <p className="text-xs font-bold text-amber-800">
            Rate on request
          </p>
        ) : (
          <div className="flex items-baseline justify-between gap-1 flex-wrap">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-[#D91F26] font-mono tabular-nums">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.mrp > product.price && (
                <span className="text-xs text-stone-400 line-through font-mono tabular-nums">
                  ₹{product.mrp.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>
        )}

        {!product.inStock ? (
          <button
            type="button"
            disabled
            className="w-full h-10 rounded-full bg-stone-100 text-stone-500 border border-stone-200 text-xs sm:text-sm font-bold flex items-center justify-center cursor-not-allowed"
          >
            Out of Stock
          </button>
        ) : product.pricePending ? (
          <button
            type="button"
            onClick={() => onSelectForQuote?.(`${product.name} (${product.packageSize})`)}
            className="w-full h-10 rounded-full bg-[#FBF2E4] hover:bg-[#f2e2c8] text-[#05231A] border border-[#E0C7A0] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors active:scale-95 cursor-pointer"
          >
            <MessageSquareQuote className="w-4 h-4 text-[#9A6533]" />
            <span>Ask Rate</span>
          </button>
        ) : qtyInCart > 0 && onUpdateQuantity ? (
          <div className="w-full h-9 rounded-full bg-[#06281E] text-white flex items-center justify-between px-1 shadow-xs">
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, qtyInCart - 1)}
              aria-label={`Remove one ${product.name}`}
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
            >
              <Minus className="w-4 h-4 text-[#EBC986]" />
            </button>
            <span className="text-sm font-bold font-mono tabular-nums">{qtyInCart}</span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, qtyInCart + 1)}
              aria-label={`Add one more ${product.name}`}
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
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

export const DailyNeedsGrid: React.FC<DailyNeedsGridProps> = React.memo(({
  products,
  wishlist = [],
  cartQuantities = {},
  onToggleWishlist,
  onAddToCart,
  onUpdateQuantity,
  onSelectForQuote,
  onOpenProduct,
  selectedCategory: controlledCategory,
  onSelectCategory,
  searchQuery: controlledSearch,
  onSearchChange
}) => {
  const [internalCategory, setInternalCategory] = useState<CatalogFilter>('all');
  const [internalSearch, setInternalSearch] = useState('');
  const [expandedShelves, setExpandedShelves] = useState<Record<string, boolean>>({});
  const [selectedVariantByGroup, setSelectedVariantByGroup] = useState<Record<string, string>>({});

  const selectedCategory = controlledCategory ?? internalCategory;
  const setSelectedCategory = onSelectCategory ?? setInternalCategory;
  const searchQuery = controlledSearch ?? internalSearch;
  const setSearchQuery = onSearchChange ?? setInternalSearch;

  const { supported: voiceSupported, isListening, errorMessage: voiceError, toggleListening } = useVoiceSearch((spoken) => {
    setSelectedCategory('all');
    setSearchQuery(spoken);
  });

  const dailyProducts = useMemo(() => {
    return products.filter(p => !p.isBulk);
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0, rice: 0 };
    const buckets: Partial<Record<CatalogFilter, Product[]>> = { rice: [] };
    for (const p of dailyProducts) {
      if (isRetailRiceItem(p)) {
        buckets.rice!.push(p);
      } else {
        const list = buckets[p.category];
        if (list) list.push(p);
        else buckets[p.category] = [p];
      }
    }
    let total = 0;
    for (const [k, list] of Object.entries(buckets)) {
      if (!list) continue;
      const gCount = groupProductsByVariant(list).length;
      counts[k] = gCount;
      total += gCount;
    }
    counts.all = total;
    return counts;
  }, [dailyProducts]);

  const deferredSearch = useDeferredValue(searchQuery);

  const filteredProducts = useMemo(() => {
    const q = deferredSearch.trim();
    if (q) {
      // Search across the entire catalog (retail + bulk packs) so "25kg basmati" or "15L oil" are found,
      // and keep exact relevance ranking instead of overwriting order with category defaults.
      const basePool =
        selectedCategory === 'all'
          ? products
          : products.filter(p =>
              selectedCategory === 'rice'
                ? isRetailRiceItem(p)
                : selectedCategory === 'flour-grains'
                ? p.category === 'flour-grains' && !isRetailRiceItem(p)
                : p.category === selectedCategory
            );
      const rankedInCategory = rankSearchResults(basePool, q);
      // If a category tab had zero matches for the typed query, automatically fall back to the full store
      return rankedInCategory.length > 0 ? rankedInCategory : rankSearchResults(products, q);
    }

    const matched = dailyProducts.filter(p => {
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'rice') return isRetailRiceItem(p);
      if (selectedCategory === 'flour-grains') {
        return p.category === 'flour-grains' && !isRetailRiceItem(p);
      }
      return p.category === selectedCategory;
    });
    if (selectedCategory === 'pantry-snacks') return sortPantryWithTeaFirst(matched);
    if (selectedCategory === 'pulses-staples') return sortPulsesWithDalFirst(matched);
    return matched;
  }, [products, dailyProducts, selectedCategory, deferredSearch]);

  const handleQuickAdd = useCallback((product: Product) => {
    onAddToCart(product, 1);
  }, [onAddToCart]);

  const categoryOptions: { label: string; value: CatalogFilter }[] = [
    { label: 'All Items', value: 'all' },
    { label: 'Rice', value: 'rice' },
    { label: 'Dals & Staples', value: 'pulses-staples' },
    { label: 'Atta & Grains', value: 'flour-grains' },
    { label: 'Dry Fruits', value: 'dry-fruits' },
    { label: 'Tea & Pantry', value: 'pantry-snacks' },
    { label: 'Oils & Ghee', value: 'oils-ghee' },
    { label: 'Spices & Masalas', value: 'spices-masalas' }
  ];

  const groupedFiltered = useMemo(
    () => groupProductsByVariant(filteredProducts),
    [filteredProducts]
  );

  const groupedByShelf = useMemo(() => {
    const map: Partial<Record<CatalogFilter, Product[]>> = { rice: [] };
    for (const p of dailyProducts) {
      if (isRetailRiceItem(p)) {
        map.rice!.push(p);
      } else {
        const list = map[p.category];
        if (list) list.push(p);
        else map[p.category] = [p];
      }
    }
    if (map['pulses-staples']) map['pulses-staples'] = sortPulsesWithDalFirst(map['pulses-staples']);
    if (map['pantry-snacks']) map['pantry-snacks'] = sortPantryWithTeaFirst(map['pantry-snacks']);

    const grouped: Partial<Record<CatalogFilter, GroupedProductEntry[]>> = {};
    for (const [k, list] of Object.entries(map)) {
      if (list) grouped[k as CatalogFilter] = groupProductsByVariant(list);
    }
    return grouped;
  }, [dailyProducts]);

  const isGroupedMode = selectedCategory === 'all' && searchQuery.trim().length === 0;

  return (
    <section id="daily-groceries" className="py-8 sm:py-12 bg-white border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider mb-1">
              Aziz&amp;co. Full Store · {categoryCounts.all} Items
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              Shop All Everyday Essentials
            </h2>
          </div>

          <div className="relative w-full md:w-96">
            <Search className="w-5 h-5 text-[#06281E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder={isListening ? 'Listening... say item name' : 'Search badam, rice, oil, dal...'}
              value={searchQuery}
              onChange={(e) => {
                setSelectedCategory('all');
                setSearchQuery(e.target.value);
              }}
              className="w-full h-12 pl-11 pr-24 text-sm sm:text-[15px] font-medium bg-white border-2 border-[#06281E]/35 focus:border-[#06281E] rounded-full focus:outline-none focus:ring-2 focus:ring-[#EBC986] text-stone-900 placeholder:text-stone-500 shadow-xs"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {voiceSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
                  title={isListening ? 'Stop listening' : 'Speak item name'}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-emerald-100 hover:bg-emerald-200 text-[#06281E]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              )}
            </div>
          </div>
        </div>

        {searchQuery.trim().length > 0 && (
          <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#EBF3EE] border border-emerald-900/15 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[#06281E]">
              {groupedFiltered.length > 0
                ? `Showing ${groupedFiltered.length} matching ${groupedFiltered.length === 1 ? 'item' : 'items'} for "${searchQuery.trim()}"`
                : `No exact match found for "${searchQuery.trim()}"`}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="text-xs sm:text-sm font-bold text-[#06281E] hover:underline whitespace-nowrap cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        )}

        {(isListening || voiceError) && (
          <div
            role={voiceError ? 'alert' : 'status'}
            className={`mt-2.5 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              isListening
                ? 'bg-emerald-50 text-[#06281E] border border-emerald-200'
                : 'bg-amber-50 text-amber-950 border border-amber-300'
            }`}
          >
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isListening
                ? 'Listening... say item name now (like kaju, rice, sugar)'
                : voiceError}
            </span>
          </div>
        )}

        {/* One-Tap Quick Search Chips */}
        <div className="pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-xs font-semibold text-stone-500 shrink-0 mr-0.5">Quick:</span>
          {POPULAR_CHIPS.map((chip) => {
            const active = searchQuery.toLowerCase() === chip.toLowerCase();
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery(active ? '' : chip);
                }}
                className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-full whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-900 text-[#F5E1B5] border-emerald-900'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-emerald-700 hover:text-emerald-900'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {/* Category Filter Tabs */}
        <div className="pt-3 pb-6 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categoryOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSelectedCategory(opt.value)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-bold rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                selectedCategory === opt.value
                  ? 'bg-[#06281E] text-white shadow-xs'
                  : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
              }`}
            >
              <span>{opt.label}</span>
              <span
                className={`text-xs font-mono ${
                  selectedCategory === opt.value ? 'text-[#EBC986]' : 'text-stone-500'
                }`}
              >
                {categoryCounts[opt.value] || 0}
              </span>
            </button>
          ))}
        </div>

        {/* Products */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-14 px-4 bg-stone-50 rounded-2xl border-2 border-dashed border-stone-300 space-y-3">
            <p className="text-stone-800 text-base font-bold">
              No items found for &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-stone-600 text-sm">
              Try a simpler word like <span className="font-semibold">badam, kaju, rice, dal, oil, sugar</span> or use the mic to speak it.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-2 px-5 py-2.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold cursor-pointer"
            >
              Show All Items
            </button>
          </div>
        ) : isGroupedMode ? (
          /* ALL ITEMS ORGANIZED IN BEST-SELLER STYLE CATEGORY SECTIONS */
          <div className="space-y-10 sm:space-y-12">
            {SHELF_ORDER.map((shelf) => {
              const shelfItems = groupedByShelf[shelf.value] || [];
              if (shelfItems.length === 0) return null;
              const isExpanded = Boolean(expandedShelves[shelf.value]);
              const visibleItems = isExpanded ? shelfItems : shelfItems.slice(0, 10);
              const hiddenCount = shelfItems.length - visibleItems.length;

              return (
                <div key={shelf.value}>
                  <div className="flex items-end justify-between gap-2 mb-3.5">
                    <div>
                      <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                        {shelf.title}
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5 hidden sm:block">
                        {shelf.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(shelf.value);
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-stone-800 hover:text-[#06281E] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>View {shelfItems.length}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3.5">
                    {visibleItems.map((entry) => {
                      const activeId = selectedVariantByGroup[entry.groupKey];
                      const activeProduct =
                        entry.variants.find((v) => v.product.id === activeId)?.product ||
                        entry.variants[0].product;
                      return (
                        <BestSellerStyleCard
                          key={entry.groupKey}
                          product={activeProduct}
                          displayTitle={entry.displayTitle}
                          variants={entry.variants}
                          onSelectVariant={(pid) =>
                            setSelectedVariantByGroup((prev) => ({ ...prev, [entry.groupKey]: pid }))
                          }
                          isWishlisted={wishlist.includes(activeProduct.id)}
                          qtyInCart={cartQuantities[activeProduct.id] || 0}
                          onToggleWishlist={onToggleWishlist}
                          onQuickAdd={handleQuickAdd}
                          onUpdateQuantity={onUpdateQuantity}
                          onSelectForQuote={onSelectForQuote}
                          onOpenProduct={onOpenProduct}
                        />
                      );
                    })}
                  </div>

                  {hiddenCount > 0 && (
                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={() => setExpandedShelves(prev => ({ ...prev, [shelf.value]: true }))}
                        className="px-4 py-2 rounded-full border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-800 cursor-pointer transition-colors"
                      >
                        Show {hiddenCount} more in {shelf.title}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* FILTERED CATEGORY OR SEARCH GRID */
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3.5">
            {groupedFiltered.map((entry) => {
              const activeId = selectedVariantByGroup[entry.groupKey];
              const activeProduct =
                entry.variants.find((v) => v.product.id === activeId)?.product ||
                entry.variants[0].product;
              return (
                <BestSellerStyleCard
                  key={entry.groupKey}
                  product={activeProduct}
                  displayTitle={entry.displayTitle}
                  variants={entry.variants}
                  onSelectVariant={(pid) =>
                    setSelectedVariantByGroup((prev) => ({ ...prev, [entry.groupKey]: pid }))
                  }
                  isWishlisted={wishlist.includes(activeProduct.id)}
                  qtyInCart={cartQuantities[activeProduct.id] || 0}
                  onToggleWishlist={onToggleWishlist}
                  onQuickAdd={handleQuickAdd}
                  onUpdateQuantity={onUpdateQuantity}
                  onSelectForQuote={onSelectForQuote}
                  onOpenProduct={onOpenProduct}
                />
              );
            })}
          </div>
        )}

        <p className="text-xs text-stone-400 text-center mt-8">
          {SHOP_INFO.imageDisclaimer}
        </p>
      </div>
    </section>
  );
});
