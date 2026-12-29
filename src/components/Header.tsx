import React, { useState, useMemo, useRef, useEffect, useDeferredValue } from 'react';
import {
  ShoppingCart,
  Menu,
  X,
  Search,
  MapPin,
  ChevronDown,
  PackageCheck,
  ShoppingBag,
  UtensilsCrossed,
  User,
  Camera,
  Wallet,
  Bell,
  Mic,
  MicOff,
  Phone,
  Home,
  LayoutGrid,
  ArrowRight
} from 'lucide-react';
import { CartItem, Product } from '../types';
import { CatalogFilter } from '../lib/productSorting';
import { useVoiceSearch } from '../lib/useVoiceSearch';
import { rankSearchResults } from '../utils/matchProduct';

export type HeaderPage = 'home' | 'daily' | 'functions' | 'budget' | 'quote' | 'product' | 'contact' | 'terms' | 'privacy' | 'owner';

interface HeaderProps {
  cart: CartItem[];
  activePage: HeaderPage;
  onOpenCart: () => void;
  onNavigate: (page: HeaderPage) => void;
  onSelectCategory: (cat: CatalogFilter) => void;
  ordersCount: number;
  onOpenOrders: () => void;
  onOpenAccount: () => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  deliveryLocation: string;
  onOpenLocation: () => void;
  onOpenScanner: () => void;
  onOpenNotifications?: () => void;
  hasUnreadNotifications?: boolean;
  accountLabel?: string | null;
  products?: Product[];
  onOpenProduct?: (productId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  cart,
  activePage,
  onOpenCart,
  onNavigate,
  onSelectCategory,
  ordersCount,
  onOpenOrders,
  onOpenAccount,
  searchQuery,
  onSearchChange,
  deliveryLocation,
  onOpenLocation,
  onOpenScanner,
  onOpenNotifications,
  hasUnreadNotifications = false,
  accountLabel,
  products = [],
  onOpenProduct
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const liveMatches = useMemo(() => {
    const trimmed = deferredSearchQuery.trim();
    if (!trimmed || products.length === 0) return [];
    return rankSearchResults(products, trimmed);
  }, [products, deferredSearchQuery]);

  const showDropdown = searchFocused && searchQuery.trim().length > 0 && activePage !== 'daily';

  const {
    supported: voiceSupported,
    isListening,
    errorMessage: voiceError,
    toggleListening
  } = useVoiceSearch((spoken) => {
    onSelectCategory('all');
    onSearchChange(spoken);
    setSearchFocused(false);
    onNavigate('daily');
  });

  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleNavClick = (page: HeaderPage) => {
    onNavigate(page);
    setDrawerOpen(false);
  };

  const handleCategoryJump = (cat: CatalogFilter) => {
    onSelectCategory(cat);
    onNavigate('daily');
    setDrawerOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSelectCategory('all');
      setSearchFocused(false);
      onNavigate('daily');
    }
  };

  const desktopLinkClass = (page: HeaderPage) =>
    `whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
      activePage === page
        ? 'text-[#EBC986] font-bold underline underline-offset-8 decoration-2'
        : 'text-emerald-50/90 hover:text-[#EBC986]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#05231A] text-white shadow-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Top Row: Hamburger | Centered Brand Wordmark | Desktop Nav | Cart */}
        <div className="relative h-14 lg:h-16 flex items-center justify-between gap-4">
          {/* Left: Hamburger (mobile) / Brand (desktop) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden -ml-1 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-emerald-50 hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="hidden lg:flex items-center gap-2.5 group focus:outline-none cursor-pointer shrink-0 whitespace-nowrap"
              aria-label="Aziz&co. Home"
            >
              <span className="font-serif text-[28px] leading-none font-bold tracking-wide text-white group-hover:text-[#F5E1B5] transition-colors inline-flex items-start">
                Aziz&amp;co.
                <sup
                  aria-hidden="true"
                  className="font-sans text-[11px] font-semibold leading-none text-[#EBC986] ml-0.5 mt-0.5"
                >
                  ™
                </sup>
              </span>
            </button>
          </div>

          {/* Center: Mobile Brand Wordmark (Dead-Center) */}
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="lg:hidden absolute left-1/2 -translate-x-1/2 flex items-center justify-center focus:outline-none cursor-pointer shrink-0 whitespace-nowrap"
            aria-label="Aziz&co. Home"
          >
            <span className="font-serif text-[26px] sm:text-[28px] leading-none font-bold tracking-[0.03em] text-white inline-flex items-start">
              Aziz&amp;co.
              <sup
                aria-hidden="true"
                className="font-sans text-[10px] sm:text-[11px] font-semibold leading-none text-[#EBC986] ml-0.5 mt-0.5"
              >
                ™
              </sup>
            </span>
          </button>

          {/* Center: Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-[15px] font-semibold">
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className={desktopLinkClass('home')}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('daily')}
              className={desktopLinkClass('daily')}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('functions')}
              className={desktopLinkClass('functions')}
            >
              Weddings
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('budget')}
              className={desktopLinkClass('budget')}
            >
              Monthly List
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('quote')}
              className={desktopLinkClass('quote')}
            >
              Ask Price
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className={desktopLinkClass('contact')}
            >
              Contact
            </button>
          </nav>

          {/* Right: Orders (desktop) + Account (desktop) + Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenOrders}
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-emerald-50 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              <PackageCheck className="w-4 h-4 text-[#EBC986]" />
              <span>Orders{ordersCount > 0 ? ` (${ordersCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-semibold text-emerald-50 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              aria-label={accountLabel ? `Account signed in as ${accountLabel}` : 'Sign in or view account'}
            >
              <User className={`w-4 h-4 ${accountLabel ? 'text-[#EBC986]' : 'text-emerald-100/90'}`} />
              {accountLabel ? (
                <span className="max-w-[100px] truncate text-[#F5E1B5]">{accountLabel}</span>
              ) : (
                <span>Sign In</span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={`Open shopping cart with ${totalItems} items`}
            >
              <ShoppingCart className="w-6 h-6" />
              {totalItems > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EBC986] text-[#05231A] text-[10px] font-bold font-mono flex items-center justify-center shadow-xs">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search Bar + Location Selector Row */}
        <div className="pb-3 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4">
          <form ref={searchBoxRef} onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-5 h-5 text-[#06281E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={isListening ? 'Listening... say item name' : 'Search badam, rice, oil, dal, sugar...'}
              className={`w-full h-12 sm:h-[52px] pl-11 rounded-full bg-white text-stone-900 placeholder:text-stone-500 font-medium text-sm sm:text-base border-2 border-[#EBC986] focus:outline-none focus:ring-2 focus:ring-[#F5E1B5] shadow-md ${
                voiceSupported ? 'pr-[152px] sm:pr-[218px]' : 'pr-[98px] sm:pr-[128px]'
              }`}
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 z-10">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              {voiceSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  title={isListening ? 'Stop listening' : 'Speak item name to search'}
                  aria-label={isListening ? 'Stop voice search' : 'Search by voice'}
                  className={`h-9 px-3 rounded-full inline-flex items-center gap-1 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-emerald-100 hover:bg-emerald-200 text-[#06281E]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0" />}
                  <span className="hidden sm:inline">{isListening ? 'Stop' : 'Speak'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenScanner}
                title="Scan handwritten grocery list photo"
                aria-label="Scan handwritten grocery list photo"
                className="h-9 px-3.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#EBC986] text-xs sm:text-sm font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Scan</span>
              </button>
            </div>

            {showDropdown && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white text-stone-900 rounded-2xl border-2 border-[#06281E]/20 shadow-2xl overflow-hidden">
                {liveMatches.length === 0 ? (
                  <div className="p-4 text-center space-y-1">
                    <p className="text-sm font-bold text-stone-800">
                      No exact match for &ldquo;{searchQuery.trim()}&rdquo;
                    </p>
                    <p className="text-xs text-stone-500">
                      Try simpler words like badam, kaju, rice, dal, oil, or sugar.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-stone-100 max-h-[340px] overflow-y-auto">
                      {liveMatches.slice(0, 6).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            if (onOpenProduct) {
                              onOpenProduct(item.id);
                            } else {
                              onSelectCategory('all');
                              onNavigate('daily');
                            }
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#EBF3EE] transition-colors cursor-pointer"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            width={44}
                            height={44}
                            className="w-11 h-11 rounded-lg object-contain bg-stone-50 border border-stone-200 p-0.5 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-stone-900 truncate">
                              {item.shortName || item.name}
                            </p>
                            <p className="text-xs text-stone-500 truncate">
                              {item.packageSize}
                              {item.isBulk ? ' · Bulk Pack' : ''}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            {item.pricePending ? (
                              <span className="text-xs font-bold text-[#8B5A2B]">Ask Rate</span>
                            ) : (
                              <span className="text-sm font-bold font-mono text-[#06281E] tabular-nums">
                                ₹{item.price.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCategory('all');
                        setSearchFocused(false);
                        onNavigate('daily');
                      }}
                      className="w-full px-4 py-3 bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>See all {liveMatches.length} results for &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            )}
          </form>

          <button
            type="button"
            onClick={onOpenLocation}
            className="flex items-center justify-center lg:justify-end gap-1.5 text-xs sm:text-sm text-emerald-50/95 hover:text-[#EBC986] transition-colors cursor-pointer shrink-0 whitespace-nowrap py-0.5"
          >
            <MapPin className="w-4 h-4 text-[#EBC986] shrink-0" />
            <span>Deliver to <strong className="font-semibold text-white">{deliveryLocation}</strong></span>
            <ChevronDown className="w-4 h-4 text-emerald-200" />
          </button>
        </div>

        {(isListening || voiceError) && (
          <div
            role={voiceError ? 'alert' : 'status'}
            className={`mb-2.5 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              isListening
                ? 'bg-emerald-900/90 text-[#F5E1B5] border border-[#EBC986]/40'
                : 'bg-amber-100 text-amber-950 border border-amber-300'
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
      </div>

      {/* Left Slide-Over Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-stone-950/70"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-80 max-w-[85vw] bg-white text-stone-900 h-full shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="px-5 py-4 bg-[#05231A] text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-serif text-xl font-bold tracking-wide">Aziz&amp;co.</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-lg text-emerald-100 hover:bg-white/10 cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 space-y-4">
                {/* Big Easy Top Actions */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleNavClick('daily')}
                    className="w-full py-3 px-4 rounded-2xl bg-[#06281E] hover:bg-[#0b3e2f] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#EBC986]" />
                    <span>Start Shopping</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenScanner();
                      }}
                      className="py-2.5 px-3 rounded-xl bg-[#EBF3EE] border border-emerald-200 text-[#06281E] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Photo List</span>
                    </button>
                    <a
                      href="tel:+917416188179"
                      className="py-2.5 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Phone className="w-4 h-4 text-[#9A6533] shrink-0" />
                      <span>Call Shop</span>
                    </a>
                  </div>
                </div>

                {/* Big Picture Grid for Categories (easy for kids & elders) */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-stone-800 px-1">
                    What do you need?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Rice', value: 'rice' as CatalogFilter, img: '/images/item_basmati_rice.jpg' },
                      { label: 'Dals', value: 'pulses-staples' as CatalogFilter, img: '/images/item_toor_dal.jpg' },
                      { label: 'Atta', value: 'flour-grains' as CatalogFilter, img: '/images/brand_aashirvaad_atta.jpg' },
                      { label: 'Dry Fruits', value: 'dry-fruits' as CatalogFilter, img: '/images/bowl_cashew_w320.jpg' },
                      { label: 'Oils & Ghee', value: 'oils-ghee' as CatalogFilter, img: '/images/brand_gold_drop_oil.jpg' },
                      { label: 'Spices', value: 'spices-masalas' as CatalogFilter, img: '/images/item_cumin_seeds.jpg' },
                      { label: 'Tea & Snacks', value: 'pantry-snacks' as CatalogFilter, img: '/images/item_tea_leaves.jpg' },
                    ].map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => handleCategoryJump(cat.value)}
                        className="flex items-center gap-2 p-2 rounded-xl bg-[#FAF9F5] hover:bg-emerald-50 border border-stone-200 hover:border-[#06281E] text-left cursor-pointer transition-colors"
                      >
                        <img
                          src={cat.img}
                          alt={cat.label}
                          loading="lazy"
                          decoding="async"
                          className="w-10 h-10 rounded-lg bg-white border border-stone-100 object-contain p-0.5 shrink-0"
                        />
                        <span className="text-xs font-bold text-stone-900 leading-tight">
                          {cat.label}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleCategoryJump('all')}
                      className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left cursor-pointer transition-colors"
                    >
                      <span className="w-10 h-10 rounded-lg bg-white border border-emerald-100 flex items-center justify-center shrink-0">
                        <LayoutGrid className="w-5 h-5 text-[#06281E]" />
                      </span>
                      <span className="text-xs font-bold text-[#06281E] leading-tight">
                        All Items
                      </span>
                    </button>
                  </div>
                </div>

                {/* Simple Big Buttons for Everything Else */}
                <div className="space-y-1.5 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenOrders();
                    }}
                    className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm font-bold text-stone-900 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <PackageCheck className="w-4 h-4 text-[#06281E]" />
                      <span>My Orders</span>
                    </span>
                    <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-[#06281E]">
                      {ordersCount}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('home')}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'home' ? 'bg-emerald-50 text-[#06281E]' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <Home className="w-4 h-4 text-[#06281E]" />
                    <span>Home Page</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('functions')}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'functions' ? 'bg-rose-50 text-[#6B0F1A]' : 'text-[#6B0F1A] hover:bg-rose-50'
                    }`}
                  >
                    <UtensilsCrossed className="w-4 h-4 text-[#6B0F1A]" />
                    <span>Weddings &amp; Events</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('budget')}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'budget' ? 'bg-amber-50 text-[#06281E]' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <Wallet className="w-4 h-4 text-[#9A6533]" />
                    <span>Monthly List</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('quote')}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'quote' ? 'bg-amber-50 text-amber-900' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <UtensilsCrossed className="w-4 h-4 text-amber-700" />
                    <span>Ask for Price</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNavClick('contact')}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'contact' ? 'bg-emerald-50 text-[#06281E]' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <MapPin className="w-4 h-4 text-emerald-800" />
                    <span>Shop Address &amp; Hours</span>
                  </button>

                  {onOpenNotifications && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenNotifications();
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-stone-800 hover:bg-stone-100 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bell className="w-4 h-4 text-[#06281E]" />
                        <span>Offers &amp; Updates</span>
                      </span>
                      {hasUnreadNotifications && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#D99B26]" aria-hidden="true" />
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenAccount();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-stone-800 hover:bg-stone-100 cursor-pointer min-w-0"
                  >
                    <User className={`w-4 h-4 shrink-0 ${accountLabel ? 'text-[#06281E]' : 'text-stone-500'}`} />
                    <span className="truncate">{accountLabel ? accountLabel : 'My Account / Sign In'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 text-[11px] text-stone-500 space-y-1">
              <div>Aziz&amp;co. Provisions · Est. 1977 · 7 AM – 10 PM Daily</div>
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-stone-700">
                <a href="tel:+917416188179" className="hover:text-[#06281E]">+91 74161 88179</a>
              </div>
              <div>
                <a href="mailto:azizandcompany12@gmail.com" className="hover:text-[#06281E] break-all">
                  azizandcompany12@gmail.com
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
};
