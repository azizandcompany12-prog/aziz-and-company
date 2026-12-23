/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { DailyNeedsGrid } from './components/DailyNeedsGrid';
import { WeddingBulkSection } from './components/WeddingBulkSection';
import { BulkEstimator } from './components/BulkEstimator';
import { WeddingQuoteForm } from './components/WeddingQuoteForm';
import { CartDrawer } from './components/CartDrawer';
import { MobileBottomNav, MobileTab } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { PRODUCTS } from './data/products';
import { Product, ProductCategory, CartItem, Order, OrderStatus, StoreSettings, WeddingQuoteRecord } from './types';
import { DEFAULT_STORE_SETTINGS } from './lib/deliveryZone';
import { PackageCheck, Check, ShoppingBag, X } from 'lucide-react';

const OrdersModal = lazy(() => import('./components/OrdersModal').then((m) => ({ default: m.OrdersModal })));
const LocationModal = lazy(() => import('./components/LocationModal').then((m) => ({ default: m.LocationModal })));
const AccountModal = lazy(() => import('./components/AccountModal').then((m) => ({ default: m.AccountModal })));
const ScanListModal = lazy(() => import('./components/ScanListModal').then((m) => ({ default: m.ScanListModal })));
const OwnerDashboardModal = lazy(() => import('./components/OwnerDashboardModal').then((m) => ({ default: m.OwnerDashboardModal })));

export default function App() {
  // Cart state persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('az_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Wishlist state persisted in localStorage
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('az_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Delivery location state persisted in localStorage
  const [deliveryLocation, setDeliveryLocation] = useState<string>(() => {
    try {
      return localStorage.getItem('az_location') || 'Alinagar, Jahanuma Rd – 500053';
    } catch {
      return 'Alinagar, Jahanuma Rd – 500053';
    }
  });

  // Orders state persisted in localStorage
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('az_orders');
      if (saved) return JSON.parse(saved);
      const atta = PRODUCTS.find((p) => p.id === 'aashirvaad-atta-10kg');
      const oil = PRODUCTS.find((p) => p.id === 'gold-drop-5l');
      const sampleItems: CartItem[] = [];
      if (atta) sampleItems.push({ product: atta, quantity: 1 });
      if (oil) sampleItems.push({ product: oil, quantity: 1 });
      const sampleSubtotal = sampleItems.reduce((sum, it) => sum + it.product.price * it.quantity, 0);
      return [
        {
          id: 'AZ-ORD-109482',
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          items: sampleItems,
          subtotal: sampleSubtotal,
          deliveryFee: 0,
          grandTotal: sampleSubtotal,
          deliveryMode: 'delivery',
          customerName: 'Abdul Rahman',
          customerPhone: '+91 74161 88179',
          customerAddress: 'Near Jahanuma Road, Alinagar, Hyderabad – 500053',
          deliverySlot: 'Today (Morning 8:00 AM – 12:00 PM)',
          paymentMethod: 'cod',
          status: 'Packing at Godown',
          estimatedDelivery: 'Today by 11:30 AM · Free within 5 km'
        }
      ];
    } catch {
      return [];
    }
  });

  // Wedding Quotes state persisted in localStorage
  const [quotes, setQuotes] = useState<WeddingQuoteRecord[]>(() => {
    try {
      const saved = localStorage.getItem('az_quotes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Owner catalog edits & custom items persisted in localStorage
  const [catalogOverrides, setCatalogOverrides] = useState<Record<string, Partial<Product>>>(() => {
    try {
      const saved = localStorage.getItem('az_catalog_overrides');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [customProducts, setCustomProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('az_custom_products');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Store settings (PIN, shop notice, same-day & online pause) persisted in localStorage
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('az_store_settings');
      if (saved) {
        return { ...DEFAULT_STORE_SETTINGS, ...JSON.parse(saved) };
      }
      const legacyPin = localStorage.getItem('az_owner_pin');
      return legacyPin
        ? { ...DEFAULT_STORE_SETTINGS, ownerPin: legacyPin }
        : DEFAULT_STORE_SETTINGS;
    } catch {
      return DEFAULT_STORE_SETTINGS;
    }
  });
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  // Shared catalog filter & search state
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal / drawer state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [ordersModalTab, setOrdersModalTab] = useState<'orders' | 'quotes'>('orders');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [isOwnerModalOpen, setIsOwnerModalOpen] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('home');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Quote form state prefill from estimator / photo scanner
  const [quotePrefillText, setQuotePrefillText] = useState<string>('');
  const [quotePrefillGuests, setQuotePrefillGuests] = useState<number>(350);
  const [quotePrefillMenu, setQuotePrefillMenu] = useState<string>('Royal Dum Biryani Feast');
  const [quotePrefillPhoto, setQuotePrefillPhoto] = useState<string | undefined>(undefined);

  // Persist states
  useEffect(() => {
    try {
      localStorage.setItem('az_cart', JSON.stringify(cart));
    } catch (e) {
      console.error('Could not save cart', e);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('az_wishlist', JSON.stringify(wishlist));
    } catch (e) {
      console.error('Could not save wishlist', e);
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('az_location', deliveryLocation);
    } catch (e) {
      console.error('Could not save location', e);
    }
  }, [deliveryLocation]);

  useEffect(() => {
    try {
      localStorage.setItem('az_orders', JSON.stringify(orders));
    } catch (e) {
      console.error('Could not save orders', e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('az_quotes', JSON.stringify(quotes));
    } catch (e) {
      console.error('Could not save quotes', e);
    }
  }, [quotes]);

  useEffect(() => {
    try {
      localStorage.setItem('az_catalog_overrides', JSON.stringify(catalogOverrides));
    } catch (e) {
      console.error('Could not save catalog overrides', e);
    }
  }, [catalogOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem('az_custom_products', JSON.stringify(customProducts));
    } catch (e) {
      console.error('Could not save custom products', e);
    }
  }, [customProducts]);

  useEffect(() => {
    try {
      localStorage.setItem('az_store_settings', JSON.stringify(storeSettings));
      localStorage.setItem('az_owner_pin', storeSettings.ownerPin);
    } catch (e) {
      console.error('Could not save store settings', e);
    }
  }, [storeSettings]);

  const allProducts = useMemo(() => {
    const mergedBase = PRODUCTS.map((p) =>
      catalogOverrides[p.id] ? { ...p, ...catalogOverrides[p.id] } : p
    );
    const mergedCustom = customProducts.map((p) =>
      catalogOverrides[p.id] ? { ...p, ...catalogOverrides[p.id] } : p
    );
    return [...mergedCustom, ...mergedBase];
  }, [catalogOverrides, customProducts]);

  const customProductIds = useMemo(() => customProducts.map((p) => p.id), [customProducts]);

  const bestSellers = useMemo(() => allProducts.filter((p) => p.bestSeller), [allProducts]);
  const wishlistProducts = useMemo(
    () => allProducts.filter((p) => wishlist.includes(p.id)),
    [allProducts, wishlist]
  );

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  const handleToggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      showToast(exists ? 'Removed from saved items' : 'Saved to your favorites');
      return next;
    });
  }, [showToast]);

  const handleAddToCart = useCallback((product: Product, quantity: number) => {
    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: next[existingIndex].quantity + quantity
        };
        return next;
      }
      return [...prev, { product, quantity }];
    });

    showToast(`Added ${quantity} ${product.unit}(s) of ${product.shortName || product.name}`);
  }, [showToast]);

  const handleRemoveItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Item removed from cart');
  }, [showToast]);

  const handleUpdateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  }, [handleRemoveItem]);

  const handleClearCart = () => {
    setCart([]);
  };

  const handlePlaceOrder = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    showToast(`Order ${newOrder.id} placed directly in app!`);
  };

  const handleSaveQuote = (quote: WeddingQuoteRecord) => {
    setQuotes((prev) => [quote, ...prev]);
    showToast(`Wedding quote ${quote.id} logged in app!`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status } : order))
    );
    showToast(`Order ${orderId} updated to ${status}`);
  };

  const handleUpdateQuoteStatus = (
    quoteId: string,
    status: WeddingQuoteRecord['status']
  ) => {
    setQuotes((prev) =>
      prev.map((quote) => (quote.id === quoteId ? { ...quote, status } : quote))
    );
    showToast(`Quote ${quoteId} marked ${status}`);
  };

  const handleUpdateProduct = (productId: string, patch: Partial<Product>) => {
    const isCustom = customProducts.some((p) => p.id === productId);
    if (isCustom) {
      setCustomProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
      );
    } else {
      setCatalogOverrides((prev) => ({
        ...prev,
        [productId]: { ...(prev[productId] || {}), ...patch }
      }));
    }
    showToast('Product updated on storefront');
  };

  const handleBatchUpdateProducts = (patches: Record<string, Partial<Product>>) => {
    const ids = Object.keys(patches);
    if (ids.length === 0) return;
    const customIdSet = new Set(customProducts.map((p) => p.id));
    setCustomProducts((prev) =>
      prev.map((p) => (patches[p.id] ? { ...p, ...patches[p.id] } : p))
    );
    setCatalogOverrides((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        if (!customIdSet.has(id)) {
          next[id] = { ...(next[id] || {}), ...patches[id] };
        }
      }
      return next;
    });
    showToast(`Updated ${ids.length} item${ids.length === 1 ? '' : 's'} on storefront`);
  };

  const handleUpdateStoreSettings = (patch: Partial<StoreSettings>) => {
    setStoreSettings((prev) => ({ ...prev, ...patch }));
    if (patch.noticeBanner !== undefined) {
      setNoticeDismissed(false);
    }
  };

  const handleAddProduct = (product: Product) => {
    setCustomProducts((prev) => [product, ...prev]);
    showToast(`Added "${product.shortName || product.name}" to catalog`);
  };

  const handleDeleteCustomProduct = (productId: string) => {
    setCustomProducts((prev) => prev.filter((p) => p.id !== productId));
    setCatalogOverrides((prev) => {
      if (!prev[productId]) return prev;
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    setWishlist((prev) => prev.filter((id) => id !== productId));
    showToast('Custom item removed');
  };

  const handleResetCatalog = () => {
    setCatalogOverrides({});
    setCustomProducts([]);
    showToast('Catalog reset to default prices & items');
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleApplyEstimateToQuote = (text: string, guests: number, menu: string) => {
    setQuotePrefillText(text);
    setQuotePrefillGuests(guests);
    setQuotePrefillMenu(menu);
    showToast('Transferred calculated requirements to in-app quote form!');
  };

  const handleSelectProductForQuote = (productName: string) => {
    setQuotePrefillText((prev) => {
      const line = `• ${productName}\n`;
      return prev ? `${prev}\n${line}` : line;
    });
    scrollToSection('wedding-quote');
    showToast(`Added ${productName} to your custom quote request!`);
  };

  const handleAddMatchedFromScan = (entries: { product: Product; quantity: number }[]) => {
    if (entries.length === 0) return;
    setCart((prev) => {
      const next = [...prev];
      for (const entry of entries) {
        const idx = next.findIndex((item) => item.product.id === entry.product.id);
        if (idx > -1) {
          next[idx] = {
            ...next[idx],
            quantity: next[idx].quantity + entry.quantity
          };
        } else {
          next.push({ product: entry.product, quantity: entry.quantity });
        }
      }
      return next;
    });
    showToast(`Added ${entries.length} scanned item${entries.length === 1 ? '' : 's'} to your cart!`);
    setIsCartOpen(true);
  };

  const handleSendScannedToQuote = (formattedText: string, photoDataUrl?: string) => {
    setQuotePrefillText(formattedText);
    setQuotePrefillPhoto(photoDataUrl);
    scrollToSection('wedding-quote');
    showToast('Scanned list & photo added to your quote form');
  };

  const openOrdersModal = (tab: 'orders' | 'quotes' = 'orders') => {
    setOrdersModalTab(tab);
    setIsOrdersModalOpen(true);
  };

  const handleMobileTabSelect = (tab: MobileTab) => {
    setActiveMobileTab(tab);
    if (tab === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'categories') {
      scrollToSection('daily-groceries');
    } else if (tab === 'planner') {
      scrollToSection('bulk-estimator');
    } else if (tab === 'orders') {
      openOrdersModal('orders');
    } else if (tab === 'account') {
      setIsAccountModalOpen(true);
    }
  };

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.product.id] = item.quantity;
    }
    return map;
  }, [cart]);

  const cartSubtotal = useMemo(
    () => cart.reduce((acc, it) => acc + it.product.price * it.quantity, 0),
    [cart]
  );

  const totalCartCount = cart.reduce((acc, it) => acc + it.quantity, 0);

  const handleRepeatOrder = (order: Order) => {
    if (!order.items.length) return;
    setCart((prev) => {
      const next = [...prev];
      for (const entry of order.items) {
        const live = allProducts.find((p) => p.id === entry.product.id) || entry.product;
        if (!live.inStock || live.pricePending) continue;
        const idx = next.findIndex((it) => it.product.id === live.id);
        if (idx > -1) {
          next[idx] = { ...next[idx], product: live, quantity: next[idx].quantity + entry.quantity };
        } else {
          next.push({ product: live, quantity: entry.quantity });
        }
      }
      return next;
    });
    showToast(`Added ${order.items.length} items from order ${order.id}!`);
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900 selection:bg-[#06281E] selection:text-[#F5E1B5]">
      {/* Optional Owner Shop Notice Strip (shown only when set in Owner Settings) */}
      {(storeSettings.noticeBanner.trim() || storeSettings.onlineOrderingPaused) && !noticeDismissed && (
        <div className="no-print bg-amber-100 border-b border-amber-200 text-amber-950 px-3 sm:px-6 h-9 flex items-center justify-between gap-3 text-xs font-medium">
          <span className="truncate mx-auto">
            {storeSettings.onlineOrderingPaused
              ? 'Online ordering is temporarily paused — please call +91 74161 88179 or visit our Alinagar store.'
              : storeSettings.noticeBanner}
          </span>
          <button
            type="button"
            onClick={() => setNoticeDismissed(true)}
            aria-label="Dismiss shop notice"
            className="p-1 text-amber-900 hover:text-stone-950 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Deep Emerald Storefront Header */}
      <Header
        cart={cart}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigate={scrollToSection}
        onSelectCategory={setSelectedCategory}
        ordersCount={orders.length}
        onOpenOrders={() => openOrdersModal('orders')}
        onOpenAccount={() => setIsAccountModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        deliveryLocation={deliveryLocation}
        onOpenLocation={() => setIsLocationModalOpen(true)}
        onOpenScanner={() => setIsScanModalOpen(true)}
      />

      {/* Main Content Sections */}
      <main className="flex-1">
        {/* New Luxury Storefront Front Screen matching client mockup */}
        <Hero
          bestSellers={bestSellers}
          wishlist={wishlist}
          cartQuantities={cartQtyMap}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onShopDaily={() => scrollToSection('daily-groceries')}
          onShopFunctions={() => scrollToSection('wedding-bulk')}
          onRequestQuote={() => scrollToSection('wedding-quote')}
          onOpenPlanner={() => scrollToSection('bulk-estimator')}
          onOpenScanner={() => setIsScanModalOpen(true)}
          lastOrder={orders[0]}
          onRepeatOrder={handleRepeatOrder}
          deliveryLocation={deliveryLocation}
        />

        {/* Daily Needs Grid */}
        <DailyNeedsGrid
          products={allProducts}
          wishlist={wishlist}
          cartQuantities={cartQtyMap}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onSelectForQuote={handleSelectProductForQuote}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* Wedding & Catering Mega Section */}
        <WeddingBulkSection
          products={allProducts}
          cartQuantities={cartQtyMap}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
          onSelectForQuote={handleSelectProductForQuote}
          onNavigateToEstimator={() => scrollToSection('bulk-estimator')}
        />

        {/* Bulk Requirement Estimator / Event Order Planner */}
        <BulkEstimator
          onApplyEstimateToQuote={handleApplyEstimateToQuote}
          onScrollToQuote={() => scrollToSection('wedding-quote')}
        />

        {/* Wedding Quote Form */}
        <WeddingQuoteForm
          initialText={quotePrefillText}
          initialGuests={quotePrefillGuests}
          initialMenu={quotePrefillMenu}
          initialPhoto={quotePrefillPhoto}
          onSubmitQuote={handleSaveQuote}
          onViewQuotes={() => openOrdersModal('quotes')}
          onOpenScanner={() => setIsScanModalOpen(true)}
        />
      </main>

      {/* Footer */}
      <Footer
        onOpenOrders={() => openOrdersModal('orders')}
        onShopDaily={() => scrollToSection('daily-groceries')}
        onOpenOwner={() => setIsOwnerModalOpen(true)}
      />

      {/* Fixed Deep Emerald Bottom Navigation Bar (Mobile / Tablet) */}
      <MobileBottomNav
        activeTab={activeMobileTab}
        onSelectTab={handleMobileTabSelect}
        ordersCount={orders.length}
      />

      {/* Shopping Cart Drawer (100% In-App Checkout) */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        deliveryLocation={deliveryLocation}
        storeSettings={storeSettings}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onPlaceOrder={handlePlaceOrder}
        onViewOrders={() => openOrdersModal('orders')}
      />

      {/* Lazy-loaded Modals (zero startup cost, loaded only when opened) */}
      <Suspense fallback={null}>
        {isOrdersModalOpen && (
          <OrdersModal
            isOpen={isOrdersModalOpen}
            onClose={() => setIsOrdersModalOpen(false)}
            orders={orders}
            quotes={quotes}
            activeTabDefault={ordersModalTab}
            onRepeatOrder={handleRepeatOrder}
          />
        )}

        {isLocationModalOpen && (
          <LocationModal
            isOpen={isLocationModalOpen}
            onClose={() => setIsLocationModalOpen(false)}
            currentLocation={deliveryLocation}
            onSelectLocation={(loc) => {
              setDeliveryLocation(loc);
              showToast(`Delivery set to ${loc}`);
            }}
          />
        )}

        {isAccountModalOpen && (
          <AccountModal
            isOpen={isAccountModalOpen}
            onClose={() => setIsAccountModalOpen(false)}
            location={deliveryLocation}
            onOpenLocation={() => setIsLocationModalOpen(true)}
            orders={orders}
            quotes={quotes}
            wishlistProducts={wishlistProducts}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onOpenOrders={openOrdersModal}
            onOpenOwner={() => setIsOwnerModalOpen(true)}
          />
        )}

        {isScanModalOpen && (
          <ScanListModal
            isOpen={isScanModalOpen}
            onClose={() => setIsScanModalOpen(false)}
            products={allProducts}
            onAddMatchedToCart={handleAddMatchedFromScan}
            onSendToQuote={handleSendScannedToQuote}
          />
        )}

        {isOwnerModalOpen && (
          <OwnerDashboardModal
            isOpen={isOwnerModalOpen}
            onClose={() => setIsOwnerModalOpen(false)}
            products={allProducts}
            customProductIds={customProductIds}
            orders={orders}
            quotes={quotes}
            storeSettings={storeSettings}
            onUpdateStoreSettings={handleUpdateStoreSettings}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateQuoteStatus={handleUpdateQuoteStatus}
            onUpdateProduct={handleUpdateProduct}
            onBatchUpdateProducts={handleBatchUpdateProducts}
            onAddProduct={handleAddProduct}
            onDeleteCustomProduct={handleDeleteCustomProduct}
            onResetCatalog={handleResetCatalog}
          />
        )}
      </Suspense>

      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed bottom-36 lg:bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#05231A]/95 text-[#F5E1B5] px-4 py-2.5 rounded-full shadow-xl text-xs font-semibold flex items-center gap-2 border border-[#EBC986]/30 max-w-[90vw]">
          <Check className="w-4 h-4 text-[#EBC986] shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      {/* One-Tap Sticky Cart Bar (Mobile above bottom nav + Desktop bottom-right) */}
      {totalCartCount > 0 && (
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className={`fixed bottom-[72px] lg:bottom-6 left-3 right-3 lg:left-auto lg:right-6 z-40 rounded-2xl px-4 py-3 shadow-2xl border flex items-center justify-between gap-4 cursor-pointer active:scale-[0.98] transition-all lg:min-w-[300px] ${
            cartSubtotal >= 2500
              ? 'bg-[#06281E] hover:bg-[#0b3e2f] text-white border-[#EBC986]/40'
              : 'bg-stone-900 hover:bg-stone-950 text-white border-amber-400/40'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <div className="w-8 h-8 rounded-full bg-[#EBC986] text-[#05231A] flex items-center justify-center font-mono font-bold text-xs shrink-0">
              {totalCartCount}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-xs sm:text-sm font-bold font-mono tabular-nums">
                ₹{cartSubtotal.toLocaleString('en-IN')}
              </div>
              <div className="text-[10px] sm:text-[11px] text-emerald-100/85 truncate">
                {cartSubtotal >= 2500
                  ? 'Free delivery ≤5 km unlocked'
                  : `Add ₹${(2500 - cartSubtotal).toLocaleString('en-IN')} for online order`}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-[#EBC986] whitespace-nowrap shrink-0 flex items-center gap-1">
            <ShoppingBag className="w-4 h-4" />
            <span>{cartSubtotal >= 2500 ? 'Checkout' : 'View Cart'}</span>
          </span>
        </button>
      )}

      {/* Desktop Track Orders Pill */}
      {orders.length > 0 && (
        <aside aria-label="In-App Quick Order Access" className="hidden lg:flex fixed bottom-6 left-6 z-40">
          <button
            type="button"
            onClick={() => openOrdersModal('orders')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-stone-900 hover:bg-stone-950 text-white font-semibold text-xs shadow-lg hover:shadow-xl transition-all active:scale-95 cursor-pointer border border-stone-700"
          >
            <PackageCheck className="w-4 h-4 text-[#EBC986]" />
            <span>Track Orders ({orders.length})</span>
          </button>
        </aside>
      )}
    </div>
  );
}
