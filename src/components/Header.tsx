import React, { useState } from 'react';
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
  Bell
} from 'lucide-react';
import { CartItem } from '../types';
import { CatalogFilter } from '../lib/productSorting';

export type HeaderPage = 'home' | 'daily' | 'functions' | 'budget' | 'quote' | 'product' | 'contact';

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
  accountLabel
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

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
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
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
              Retail
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('functions')}
              className={desktopLinkClass('functions')}
            >
              Functions
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('budget')}
              className={desktopLinkClass('budget')}
            >
              Budget List
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('quote')}
              className={desktopLinkClass('quote')}
            >
              Event Quote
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
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-50 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              <PackageCheck className="w-4 h-4 text-[#EBC986]" />
              <span>Orders{ordersCount > 0 ? ` (${ordersCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAccount}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-emerald-50 hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              aria-label={accountLabel ? `Account signed in as ${accountLabel}` : 'Sign in or view account'}
            >
              <User className={`w-4 h-4 ${accountLabel ? 'text-[#EBC986]' : 'text-emerald-100/90'}`} />
              {accountLabel ? (
                <span className="max-w-[90px] truncate text-[#F5E1B5]">{accountLabel}</span>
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
        <div className="pb-2.5 flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search for products, dry fruits, or categories..."
              className="w-full h-10 pl-10 pr-24 rounded-full bg-white text-stone-900 placeholder:text-stone-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#EBC986] shadow-inner"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-900 px-1.5 py-1 cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={onOpenScanner}
                title="Scan handwritten grocery list photo"
                aria-label="Scan handwritten grocery list photo"
                className="h-7 px-2.5 rounded-full bg-[#06281E] hover:bg-[#0b3e2f] text-[#EBC986] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Scan List</span>
              </button>
            </div>
          </form>

          <button
            type="button"
            onClick={onOpenLocation}
            className="flex items-center justify-center lg:justify-end gap-1.5 text-xs text-emerald-50/90 hover:text-[#EBC986] transition-colors cursor-pointer shrink-0 whitespace-nowrap py-0.5"
          >
            <MapPin className="w-3.5 h-3.5 text-[#EBC986] shrink-0" />
            <span>Deliver to <strong className="font-semibold text-white">{deliveryLocation}</strong></span>
            <ChevronDown className="w-3.5 h-3.5 text-emerald-200" />
          </button>
        </div>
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

              <div className="p-4 space-y-5">
                {/* Shop Modes */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-2">
                    Shop By Mode
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNavClick('home')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'home' ? 'bg-emerald-50 text-[#06281E]' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-[#06281E]" />
                    <span>Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('daily')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'daily' ? 'bg-emerald-50 text-[#06281E]' : 'text-[#06281E] hover:bg-emerald-50'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-[#06281E]" />
                    <span>Retail Shopping</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('functions')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'functions' ? 'bg-rose-50 text-[#6B0F1A]' : 'text-[#6B0F1A] hover:bg-rose-50'
                    }`}
                  >
                    <UtensilsCrossed className="w-4 h-4 text-[#6B0F1A]" />
                    <span>Functions &amp; Events</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('budget')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'budget' ? 'bg-amber-50 text-[#06281E]' : 'text-[#06281E] hover:bg-amber-50/70'
                    }`}
                  >
                    <Wallet className="w-4 h-4 text-[#9A6533]" />
                    <span>Family Budget List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenScanner();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#EBF3EE] text-sm font-semibold text-[#06281E] cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#06281E]" />
                    <span>Scan Written List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('quote')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'quote' ? 'bg-amber-50 text-amber-900' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <UtensilsCrossed className="w-4 h-4 text-amber-700" />
                    <span>Request Custom Quote</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick('contact')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                      activePage === 'contact' ? 'bg-emerald-50 text-[#06281E]' : 'text-stone-800 hover:bg-stone-100'
                    }`}
                  >
                    <MapPin className="w-4 h-4 text-emerald-800" />
                    <span>Store Contact &amp; Hours</span>
                  </button>
                </div>

                {/* Categories */}
                <div className="space-y-1 pt-3 border-t border-stone-100">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400 px-2">
                    Categories
                  </p>
                  {[
                    { label: 'All Daily Essentials', value: 'all' as CatalogFilter },
                    { label: 'Rice', value: 'rice' as CatalogFilter },
                    { label: 'Dals & Staples', value: 'pulses-staples' as CatalogFilter },
                    { label: 'Atta & Grains', value: 'flour-grains' as CatalogFilter },
                    { label: 'Dry Fruits & Nuts', value: 'dry-fruits' as CatalogFilter },
                    { label: 'Tea & Pantry', value: 'pantry-snacks' as CatalogFilter },
                    { label: 'Oils & Desi Ghee', value: 'oils-ghee' as CatalogFilter },
                    { label: 'Spices & Saffron', value: 'spices-masalas' as CatalogFilter }
                  ].map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleCategoryJump(cat.value)}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Account & Orders */}
                <div className="space-y-1.5 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenOrders();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs font-semibold text-stone-900 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <PackageCheck className="w-4 h-4 text-[#06281E]" />
                      <span>My Orders &amp; Quotes</span>
                    </span>
                    <span className="font-mono text-[#06281E]">{ordersCount}</span>
                  </button>
                  {onOpenNotifications && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        onOpenNotifications();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#06281E]" />
                        <span>Store Updates &amp; Offers</span>
                      </span>
                      {hasUnreadNotifications && (
                        <span className="w-2 h-2 rounded-full bg-[#D99B26]" aria-hidden="true" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onOpenAccount();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <User className={`w-4 h-4 shrink-0 ${accountLabel ? 'text-[#06281E]' : 'text-stone-500'}`} />
                      <span className="truncate">{accountLabel ? `Account · ${accountLabel}` : 'Sign In / Account'}</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 text-[11px] text-stone-500 space-y-1">
              <div>Aziz&amp;co. Provisions · Est. 1977 · 7 AM – 10 PM Daily</div>
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-stone-700">
                <a href="tel:+917416188179" className="hover:text-[#06281E]">+91 74161 88179</a>
                <span>·</span>
                <a href="tel:+919704379729" className="hover:text-[#06281E]">+91 97043 79729</a>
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
