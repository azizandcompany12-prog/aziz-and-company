/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { Header, HeaderPage } from './components/Header';
import { Hero } from './components/Hero';
import { HomeShowcaseSections } from './components/HomeShowcaseSections';
import { CustomerReviewsSection } from './components/CustomerReviewsSection';
import { DailyNeedsGrid } from './components/DailyNeedsGrid';
import { MobileBottomNav, MobileTab } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { PRODUCTS } from './data/products';
import { STARTER_REVIEWS } from './data/starterReviews';
import { Product, CartItem, CustomerProfile, Order, OrderStatus, StoreReview, StoreSettings, WeddingQuoteRecord } from './types';
import { CatalogFilter } from './lib/productSorting';
import { getVariantOptionsForProduct } from './lib/productVariants';
import { DEFAULT_STORE_SETTINGS, getCancelRemainingMs, getEffectiveStoreRules } from './lib/deliveryZone';
import {
  playOrderAlertChime,
  readOwnerAlertPrefs,
  sendBrowserOrderNotification,
  speakOrderAlert,
} from './lib/ownerAlerts';
import type { User } from '@supabase/supabase-js';
import {
  AUTH_STORAGE_KEY,
  supabase,
  isSupabaseConfigured,
  isOwnerEmail,
  readStoredSupabaseUser,
  hasStoredSupabaseRefreshToken,
  consumeAuthReturnPath,
  fetchPublicCatalogState,
  clearPublicCatalogCache,
  fetchCustomerAccountData,
  upsertCustomerProfile,
  cancelCustomerOrderInCloud,
  fetchStoreReviews,
  submitStoreReview,
  deleteStoreReviewInCloud,
  updateStoreReviewInCloud,
  orderToRow,
  rowToOrder,
  quoteToRow,
  rowToQuote,
  rowToSettingsPatch,
  PublicStoreSettingsRow
} from './lib/supabase';
import { PackageCheck, Check, ShoppingBag, X, Bell } from 'lucide-react';
import { PageSkeleton } from './components/MicroInteractions';

const loadCartDrawer = () => import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }));
const CartDrawer = lazy(loadCartDrawer);
const WeddingBulkSection = lazy(() => import('./components/WeddingBulkSection').then((m) => ({ default: m.WeddingBulkSection })));
const WeddingQuoteForm = lazy(() => import('./components/WeddingQuoteForm').then((m) => ({ default: m.WeddingQuoteForm })));
const ProductDetailPage = lazy(() => import('./components/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const ContactPage = lazy(() => import('./components/ContactPage').then((m) => ({ default: m.ContactPage })));
const LegalPage = lazy(() => import('./components/LegalPage').then((m) => ({ default: m.LegalPage })));
const OfferPopupModal = lazy(() => import('./components/OfferPopupModal').then((m) => ({ default: m.OfferPopupModal })));
const NotificationsDrawer = lazy(() => import('./components/NotificationsDrawer').then((m) => ({ default: m.NotificationsDrawer })));
const OrdersModal = lazy(() => import('./components/OrdersModal').then((m) => ({ default: m.OrdersModal })));
const LocationModal = lazy(() => import('./components/LocationModal').then((m) => ({ default: m.LocationModal })));
const AccountModal = lazy(() => import('./components/AccountModal').then((m) => ({ default: m.AccountModal })));
const ScanListModal = lazy(() => import('./components/ScanListModal').then((m) => ({ default: m.ScanListModal })));
const OwnerDashboardModal = lazy(() => import('./components/OwnerDashboardModal').then((m) => ({ default: m.OwnerDashboardModal })));
const BudgetPlannerPage = lazy(() => import('./components/BudgetPlannerPage').then((m) => ({ default: m.BudgetPlannerPage })));

type PageView = HeaderPage;

function isSupabaseAuthHash(hash: string): boolean {
  return /access_token=|refresh_token=|type=recovery|error_description=/i.test(hash);
}

function stripLargeDataUrlsForCache(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (_key, val) => {
      if (typeof val === 'string' && val.startsWith('data:') && val.length > 4096) {
        return undefined;
      }
      return val;
    })
  );
}

function safeCacheSetItem(key: string, value: unknown): void {
  try {
    const json = JSON.stringify(value);
    if (json.length > 350_000) {
      // Avoid crowding out the Supabase auth session inside the 5 MB mobile localStorage quota
      localStorage.setItem(key, JSON.stringify(stripLargeDataUrlsForCache(value)));
      return;
    }
    localStorage.setItem(key, json);
  } catch {
    try {
      localStorage.setItem(key, JSON.stringify(stripLargeDataUrlsForCache(value)));
    } catch {
      // Ignore quota errors on non-critical offline caches; auth session always gets priority
    }
  }
}

function normalizeRouteSlug(rawSlug: string): { page: PageView; productId: string | null } {
  const cleaned = rawSlug
    .replace(/^\/+|\/+$/g, '')
    .trim();

  if (!cleaned) return { page: 'home', productId: null };

  let decoded = cleaned;
  try {
    decoded = decodeURIComponent(cleaned);
  } catch {
    decoded = cleaned;
  }

  if (decoded.startsWith('product/')) {
    const id = decoded.slice('product/'.length).trim();
    if (id) return { page: 'product', productId: id };
  }

  const slug = decoded.toLowerCase().replace(/\s+/g, '-');
  if (slug === 'home') return { page: 'home', productId: null };
  if (slug === 'retail' || slug === 'daily' || slug === 'daily-needs') return { page: 'daily', productId: null };
  if (slug === 'functions' || slug === 'events' || slug === 'wedding-bulk') return { page: 'functions', productId: null };
  if (slug === 'budget-list' || slug === 'budget' || slug === 'budget-planner') return { page: 'budget', productId: null };
  if (slug === 'quote' || slug === 'event-quote') return { page: 'quote', productId: null };
  if (slug === 'contact' || slug === 'store-info') return { page: 'contact', productId: null };
  if (slug === 'terms' || slug === 'terms-and-conditions' || slug === 'tos') return { page: 'terms', productId: null };
  if (slug === 'privacy' || slug === 'privacy-policy') return { page: 'privacy', productId: null };
  if (slug === 'owner' || slug === 'admin' || slug === 'dashboard') return { page: 'owner', productId: null };

  return { page: 'home', productId: null };
}

function parseAppRoute(): { page: PageView; productId: string | null; fromLegacyHash: boolean } {
  const hash = window.location.hash || '';
  if (hash.startsWith('#/') && !isSupabaseAuthHash(hash)) {
    const parsed = normalizeRouteSlug(hash.slice(2));
    return { ...parsed, fromLegacyHash: true };
  }
  const parsed = normalizeRouteSlug(window.location.pathname);
  return { ...parsed, fromLegacyHash: false };
}

function pageToPath(page: PageView, productId?: string | null): string {
  if (page === 'product' && productId) return `/product/${encodeURIComponent(productId)}`;
  if (page === 'daily') return '/retail';
  if (page === 'functions') return '/functions';
  if (page === 'budget') return '/budget-list';
  if (page === 'quote') return '/quote';
  if (page === 'contact') return '/contact';
  if (page === 'terms') return '/terms';
  if (page === 'privacy') return '/privacy';
  if (page === 'owner') return '/owner';
  return '/';
}

function getPageTitle(page: PageView, productName?: string): string {
  if (page === 'product' && productName) return `${productName} – Aziz&co.`;
  if (page === 'daily') return 'Retail Shopping – Aziz&co.';
  if (page === 'functions') return 'Functions & Events – Aziz&co.';
  if (page === 'budget') return 'Family Budget List – Aziz&co.';
  if (page === 'quote') return 'Request Quote – Aziz&co.';
  if (page === 'contact') return 'Contact & Store Hours – Aziz&co.';
  if (page === 'terms') return 'Terms & Conditions – Aziz&co.';
  if (page === 'privacy') return 'Privacy Policy – Aziz&co.';
  if (page === 'owner') return 'Owner Dashboard – Aziz&co.';
  return 'Aziz&co. – Your Daily Essentials & Grand Celebration Grocery Partner';
}

export default function App() {
  const initialRoute = parseAppRoute();
  const [activePage, setActivePage] = useState<PageView>(initialRoute.page);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(initialRoute.productId);
  const [previousPage, setPreviousPage] = useState<PageView>('daily');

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

  // Orders state persisted in localStorage (clean empty start for real launch)
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('az_orders');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((o: Order) => o && o.id !== 'AZ-ORD-109482');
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

  // Supabase cloud sync, customer account & owner auth state
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    supabase ? readStoredSupabaseUser() : null
  );
  const [authChecking, setAuthChecking] = useState<boolean>(() =>
    Boolean(supabase)
  );
  const ownerEmail = currentUser?.email || null;
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [customerQuotes, setCustomerQuotes] = useState<WeddingQuoteRecord[]>([]);
  const [accountSyncReady, setAccountSyncReady] = useState(false);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudOrders, setCloudOrders] = useState<Order[]>([]);
  const [cloudQuotes, setCloudQuotes] = useState<WeddingQuoteRecord[]>([]);

  // Shared catalog filter & search state
  const [selectedCategory, setSelectedCategory] = useState<CatalogFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal / drawer state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hasOpenedCart, setHasOpenedCart] = useState(false);
  useEffect(() => {
    if (isCartOpen) setHasOpenedCart(true);
  }, [isCartOpen]);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [ordersModalTab, setOrdersModalTab] = useState<'orders' | 'quotes'>('orders');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [ownerInitialTab, setOwnerInitialTab] = useState<'overview' | 'orders' | 'quotes' | 'settings'>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') || params.get('owner');
      if (tab === 'orders' || tab === 'quotes' || tab === 'settings' || tab === 'overview') return tab;
    } catch {
      // ignore
    }
    return 'overview';
  });
  const [isOfferPopupOpen, setIsOfferPopupOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [lastSeenUpdateKey, setLastSeenUpdateKey] = useState<string>(() => {
    try {
      return localStorage.getItem('az_seen_update_key') || '';
    } catch {
      return '';
    }
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [ownerAlertBanner, setOwnerAlertBanner] = useState<{
    id: string;
    title: string;
    body: string;
    kind: 'order' | 'quote' | 'cancel';
  } | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const seenOwnerAlertIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const onGmpQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onGmpQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onGmpQuotaExceeded);
  }, []);

  // Customer Reviews (starter reviews + real Supabase/local submissions)
  const [cloudReviews, setCloudReviews] = useState<StoreReview[]>([]);
  const [localReviews, setLocalReviews] = useState<StoreReview[]>(() => {
    try {
      const raw = localStorage.getItem('az_store_reviews_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [hiddenStarterReviewIds, setHiddenStarterReviewIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('az_hidden_starter_reviews_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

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
    safeCacheSetItem('az_orders', orders);
  }, [orders]);

  useEffect(() => {
    safeCacheSetItem('az_quotes', quotes);
  }, [quotes]);

  useEffect(() => {
    safeCacheSetItem('az_catalog_overrides', catalogOverrides);
  }, [catalogOverrides]);

  useEffect(() => {
    safeCacheSetItem('az_custom_products', customProducts);
  }, [customProducts]);

  useEffect(() => {
    try {
      if (isSupabaseConfigured) {
        const { ownerPin: _omitPin, ...safeSettings } = storeSettings;
        localStorage.setItem('az_store_settings', JSON.stringify(safeSettings));
        localStorage.removeItem('az_owner_pin');
      } else {
        localStorage.setItem('az_store_settings', JSON.stringify(storeSettings));
        localStorage.setItem('az_owner_pin', storeSettings.ownerPin);
      }
    } catch (e) {
      console.error('Could not save store settings', e);
    }
  }, [storeSettings]);

  const fetchOwnerCloudData = useCallback(async () => {
    if (!supabase) return;
    setIsSyncingCloud(true);
    try {
      const [ordRes, qtRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(250),
        supabase.from('quotes').select('*').order('created_at', { ascending: false }).limit(250)
      ]);
      const errors: string[] = [];
      if (!ordRes.error && Array.isArray(ordRes.data)) {
        setCloudOrders(ordRes.data.map((r) => rowToOrder(r as any)));
        setCloudReady(true);
      } else if (ordRes.error) {
        errors.push(ordRes.error.message || 'Could not load orders');
      }
      if (!qtRes.error && Array.isArray(qtRes.data)) {
        setCloudQuotes(qtRes.data.map((r) => rowToQuote(r as any)));
      } else if (qtRes.error) {
        errors.push(qtRes.error.message || 'Could not load quotes');
      }
      if (errors.length > 0) {
        const joined = errors.join(' · ');
        const tablesMissing = /PGRST205|Could not find the table|does not exist/i.test(joined);
        const permissionDenied = /42501|permission denied/i.test(joined);
        setCloudSyncError(
          tablesMissing
            ? 'Supabase tables are not created yet (PGRST205). Run Setup SQL in Supabase once to activate live sync.'
            : permissionDenied
            ? 'Database permission missing (42501). Tap Copy Setup SQL and run it in Supabase SQL Editor once to enable permissions.'
            : errors[0]
        );
      } else {
        setCloudSyncError(null);
        setLastSyncedAt(
          new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        );
      }
    } catch {
      setCloudSyncError('Network issue while syncing orders.');
    } finally {
      setIsSyncingCloud(false);
    }
  }, []);

  // Load public catalog overrides, custom items & store settings from Supabase + watch auth
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    fetchPublicCatalogState().then((res) => {
      if (!active || !res.ready) return;
      setCloudReady(true);
      setCatalogOverrides(res.overrides);
      setCustomProducts(res.customProducts);
      if (res.settingsPatch) {
        setStoreSettings((prev) => ({ ...prev, ...res.settingsPatch }));
      }
    }).catch(() => {});

    // Handle tapping a background push notification (/owner?tab=... or legacy /?owner=...)
    try {
      const params = new URLSearchParams(window.location.search);
      const ownerParam = params.get('owner') || (window.location.pathname.startsWith('/owner') ? params.get('tab') : null);
      if (ownerParam === 'orders' || ownerParam === 'quotes' || ownerParam === 'settings' || ownerParam === 'overview') {
        setOwnerInitialTab(ownerParam);
        setActivePage('owner');
        window.history.replaceState({}, '', `/owner?tab=${ownerParam}`);
      }
    } catch {
      // ignore URL parse issues
    }

    const restoreOAuthReturnPath = () => {
      const returnPath = consumeAuthReturnPath();
      if (!returnPath) return;
      try {
        const nextUrl = new URL(returnPath, window.location.origin);
        const route = normalizeRouteSlug(nextUrl.pathname);
        const tabParam = nextUrl.searchParams.get('tab');
        if (route.page === 'owner' && (tabParam === 'orders' || tabParam === 'quotes' || tabParam === 'settings' || tabParam === 'overview')) {
          setOwnerInitialTab(tabParam);
        }
        setActivePage(route.page);
        setSelectedProductId(route.productId);
        window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}`);
      } catch {
        // ignore malformed saved return path
      }
    };

    const syncSessionState = (session: { user?: User } | null, options?: { error?: unknown; explicitSignOut?: boolean }) => {
      if (!active) return;
      if (session?.user) {
        setCurrentUser(session.user);
        setAuthChecking(false);
        return;
      }
      if (options?.explicitSignOut) {
        setCurrentUser(null);
        setAuthChecking(false);
        return;
      }
      // Never log the user out on transient network/offline errors or while a refresh token still exists
      if (!options?.error && !hasStoredSupabaseRefreshToken()) {
        setCurrentUser(null);
      }
      setAuthChecking(false);
    };

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        syncSessionState(data.session, { error });
        if (data.session?.user) {
          restoreOAuthReturnPath();
        }
      })
      .catch((error) => {
        syncSessionState(null, { error });
      });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        syncSessionState(null, { explicitSignOut: true });
        return;
      }
      if (event === 'SIGNED_IN' && session?.user) {
        syncSessionState(session);
        restoreOAuthReturnPath();
        return;
      }
      syncSessionState(session);
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
        setIsAccountModalOpen(true);
      }
    });

    // Keep session token refreshed when returning from phone background, bfcache, or offline state
    const refreshSessionOnResume = () => {
      if (!active || !supabase) return;
      if (document.visibilityState === 'hidden') return;
      supabase.auth.startAutoRefresh();
      supabase.auth
        .getSession()
        .then(({ data, error }) => {
          syncSessionState(data.session, { error });
        })
        .catch(() => {
          // Keep current session on transient network wakeup failure
        });
    };
    const handleStorageSync = (event: StorageEvent) => {
      if (!active || event.key !== AUTH_STORAGE_KEY) return;
      const syncedUser = readStoredSupabaseUser();
      if (syncedUser) {
        setCurrentUser(syncedUser);
        setAuthChecking(false);
      } else if (!event.newValue) {
        setCurrentUser(null);
        setAuthChecking(false);
      }
    };
    supabase.auth.startAutoRefresh();
    document.addEventListener('visibilitychange', refreshSessionOnResume);
    window.addEventListener('pageshow', refreshSessionOnResume);
    window.addEventListener('online', refreshSessionOnResume);
    window.addEventListener('storage', handleStorageSync);

    const settingsChannel = supabase
      .channel('az-public-settings')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'store_settings', filter: 'id=eq.1' },
        (payload) => {
          if (payload.new) {
            clearPublicCatalogCache();
            setStoreSettings((prev) => ({
              ...prev,
              ...rowToSettingsPatch(payload.new as PublicStoreSettingsRow)
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'catalog_overrides' },
        (payload) => {
          clearPublicCatalogCache();
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { product_id?: string } | null)?.product_id;
            if (oldId) {
              setCatalogOverrides((prev) => {
                if (!prev[oldId]) return prev;
                const next = { ...prev };
                delete next[oldId];
                return next;
              });
            }
            return;
          }
          const row = payload.new as { product_id?: string; patch?: Partial<Product> } | null;
          if (row?.product_id && row.patch) {
            setCatalogOverrides((prev) => ({
              ...prev,
              [row.product_id as string]: row.patch as Partial<Product>,
            }));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'custom_products' },
        (payload) => {
          clearPublicCatalogCache();
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string } | null)?.id;
            if (oldId) {
              setCustomProducts((prev) => prev.filter((p) => p.id !== oldId));
            }
            return;
          }
          const row = payload.new as { id?: string; data?: Product } | null;
          if (row?.id && row.data) {
            const item = row.data;
            setCustomProducts((prev) => {
              const exists = prev.some((p) => p.id === item.id);
              return exists ? prev.map((p) => (p.id === item.id ? item : p)) : [item, ...prev];
            });
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', refreshSessionOnResume);
      window.removeEventListener('pageshow', refreshSessionOnResume);
      window.removeEventListener('online', refreshSessionOnResume);
      window.removeEventListener('storage', handleStorageSync);
      authSub.subscription.unsubscribe();
      supabase?.removeChannel(settingsChannel);
    };
  }, []);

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

  const selectedProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return allProducts.find((p) => p.id === selectedProductId) || null;
  }, [allProducts, selectedProductId]);

  const selectedProductVariants = useMemo(() => {
    if (!selectedProduct) return [];
    return getVariantOptionsForProduct(selectedProduct, allProducts);
  }, [selectedProduct, allProducts]);

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    const sameCat = allProducts.filter(
      (p) => p.id !== selectedProduct.id && p.category === selectedProduct.category
    );
    if (sameCat.length >= 6) return sameCat.slice(0, 6);
    const others = allProducts.filter(
      (p) => p.id !== selectedProduct.id && p.category !== selectedProduct.category && p.isBulk === selectedProduct.isBulk
    );
    return [...sameCat, ...others].slice(0, 6);
  }, [allProducts, selectedProduct]);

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

  // Load & subscribe to live orders/quotes when the authorized owner signs in
  const triggerOwnerLiveAlert = useCallback(
    (kind: 'order' | 'quote' | 'cancel', key: string, title: string, body: string) => {
      if (seenOwnerAlertIdsRef.current.has(key)) return;
      seenOwnerAlertIdsRef.current.add(key);
      if (seenOwnerAlertIdsRef.current.size > 200) {
        seenOwnerAlertIdsRef.current.clear();
        seenOwnerAlertIdsRef.current.add(key);
      }

      const prefs = readOwnerAlertPrefs();
      if (prefs.soundEnabled) {
        playOrderAlertChime(kind);
      }
      if (prefs.voiceEnabled) {
        const spokenText =
          kind === 'order'
            ? `New order received on Aziz and Company. ${body.replace(/₹/g, 'rupees ').replace(/·/g, ', ')}`
            : kind === 'quote'
              ? `New wedding quote received on Aziz and Company. ${body.replace(/·/g, ', ')}`
              : `Order cancelled on Aziz and Company. ${body.replace(/·/g, ', ')}`;
        window.setTimeout(() => {
          speakOrderAlert(spokenText);
        }, prefs.soundEnabled ? 700 : 0);
      }
      if (prefs.browserEnabled) {
        sendBrowserOrderNotification(title, body, key, () => {
          const nextTab = kind === 'quote' ? 'quotes' : 'orders';
          setOwnerInitialTab(nextTab);
          setActivePage('owner');
          window.history.pushState(null, '', `/owner?tab=${nextTab}`);
          setOwnerAlertBanner(null);
        });
      }
      setOwnerAlertBanner({ id: key, title, body, kind });
      showToast(`${title} · ${body}`);
    },
    [showToast]
  );

  // When a background push arrives while any tab is open, immediately play loud bell + voice
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; title?: string; body?: string; tag?: string; url?: string } | null;
      if (!data || data.type !== 'AZ_PUSH_ORDER_ALERT') return;
      const tag = String(data.tag || `push-${Date.now()}`);
      if (seenOwnerAlertIdsRef.current.has(tag)) return;
      seenOwnerAlertIdsRef.current.add(tag);
      const prefs = readOwnerAlertPrefs();
      const kind: 'order' | 'quote' | 'cancel' = tag.startsWith('quote-')
        ? 'quote'
        : tag.startsWith('cancel-')
          ? 'cancel'
          : 'order';
      if (prefs.soundEnabled) {
        playOrderAlertChime(kind);
      }
      if (prefs.voiceEnabled && data.title) {
        const spoken = `${data.title}. ${String(data.body || '')}`.replace(/₹/g, 'rupees ').replace(/·/g, ', ');
        window.setTimeout(() => {
          speakOrderAlert(spoken);
        }, prefs.soundEnabled ? 1100 : 0);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, []);

  // Blink browser tab title when owner has an unread live order alert
  useEffect(() => {
    if (!ownerAlertBanner) return;
    const originalTitle = document.title;
    let toggle = false;
    const interval = window.setInterval(() => {
      toggle = !toggle;
      document.title = toggle ? `🔔 ${ownerAlertBanner.title}` : originalTitle;
    }, 1100);
    const clearOnFocus = () => {
      document.title = originalTitle;
    };
    window.addEventListener('focus', clearOnFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', clearOnFocus);
      document.title = originalTitle;
    };
  }, [ownerAlertBanner]);

  // Load public customer reviews (with realtime sync)
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    fetchStoreReviews().then((res) => {
      if (active && res.ready) {
        setCloudReviews(res.reviews);
      }
    });
    const revChannel = supabase
      .channel('az-public-reviews')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'store_reviews' },
        () => {
          fetchStoreReviews().then((res) => {
            if (active && res.ready) setCloudReviews(res.reviews);
          });
        }
      )
      .subscribe();
    return () => {
      active = false;
      supabase?.removeChannel(revChannel);
    };
  }, []);

  const allReviews = useMemo<StoreReview[]>(() => {
    const merged = new Map<string, StoreReview>();
    for (const r of cloudReviews) merged.set(r.id, r);
    for (const r of localReviews) {
      if (!merged.has(r.id)) merged.set(r.id, r);
    }
    for (const r of STARTER_REVIEWS) {
      if (!hiddenStarterReviewIds.includes(r.id) && !merged.has(r.id)) {
        merged.set(r.id, r);
      }
    }
    return Array.from(merged.values()).sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  }, [cloudReviews, localReviews, hiddenStarterReviewIds]);

  const handleSubmitReview = useCallback(
    async (review: Omit<StoreReview, 'isStarter'>): Promise<{ ok: boolean; errorMessage?: string }> => {
      const entry: StoreReview = { ...review, isStarter: false };
      setLocalReviews((prev) => {
        const next = [entry, ...prev].slice(0, 50);
        try {
          localStorage.setItem('az_store_reviews_v1', JSON.stringify(next));
        } catch {
          // ignore storage error
        }
        return next;
      });
      if (supabase) {
        const res = await submitStoreReview(review);
        if (res.ok) {
          setCloudReviews((prev) => (prev.some((r) => r.id === entry.id) ? prev : [entry, ...prev]));
        }
      }
      showToast('Thank you for your review!');
      return { ok: true };
    },
    [showToast]
  );

  const handleDeleteReview = useCallback(
    (reviewId: string) => {
      if (reviewId.startsWith('starter-')) {
        setHiddenStarterReviewIds((prev) => {
          const next = Array.from(new Set([...prev, reviewId]));
          try {
            localStorage.setItem('az_hidden_starter_reviews_v1', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        return;
      }
      setLocalReviews((prev) => {
        const next = prev.filter((r) => r.id !== reviewId);
        try {
          localStorage.setItem('az_store_reviews_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setCloudReviews((prev) => prev.filter((r) => r.id !== reviewId));
      if (supabase) {
        void deleteStoreReviewInCloud(reviewId);
      }
    },
    []
  );

  const handleSaveReviewEdit = useCallback(
    async (
      originalId: string,
      updated: Omit<StoreReview, 'isStarter'>
    ): Promise<{ ok: boolean; errorMessage?: string }> => {
      const replacingStarter = originalId.startsWith('starter-');
      const finalId = replacingStarter
        ? `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
        : originalId;
      const entry: StoreReview = {
        ...updated,
        id: finalId,
        authorName: updated.authorName.trim().slice(0, 60),
        area: updated.area?.trim().slice(0, 60) || undefined,
        rating: Math.max(1, Math.min(5, Math.round(updated.rating))),
        comment: updated.comment.trim().slice(0, 600),
        isStarter: false,
      };

      if (replacingStarter) {
        setHiddenStarterReviewIds((prev) => {
          const next = Array.from(new Set([...prev, originalId]));
          try {
            localStorage.setItem('az_hidden_starter_reviews_v1', JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }

      setLocalReviews((prev) => {
        const filtered = prev.filter((r) => r.id !== finalId && r.id !== originalId);
        const next = [entry, ...filtered].slice(0, 50);
        try {
          localStorage.setItem('az_store_reviews_v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      setCloudReviews((prev) => {
        const exists = prev.some((r) => r.id === finalId);
        return exists ? prev.map((r) => (r.id === finalId ? entry : r)) : [entry, ...prev];
      });

      if (supabase) {
        const res = await updateStoreReviewInCloud(entry);
        if (!res.ok) {
          showToast('Saved on this device — run SQL update to sync edits');
          return { ok: true };
        }
      }
      showToast('Review updated');
      return { ok: true };
    },
    [showToast]
  );

  useEffect(() => {
    if (!supabase || !isOwnerEmail(ownerEmail)) {
      setCloudOrders([]);
      setCloudQuotes([]);
      return;
    }

    fetchOwnerCloudData().catch(() => {});

    const ownerChannel = supabase
      .channel('az-owner-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          if (!payload.new) return;
          const incoming = rowToOrder(payload.new as any);
          setCloudOrders((prev) => (prev.some((o) => o.id === incoming.id) ? prev : [incoming, ...prev]));
          triggerOwnerLiveAlert(
            'order',
            `order-${incoming.id}`,
            `New Order ${incoming.id}`,
            `₹${incoming.grandTotal.toLocaleString('en-IN')} · ${incoming.customerName}`
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          if (!payload.new) return;
          const updated = rowToOrder(payload.new as any);
          setCloudOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
          if (updated.status === 'Cancelled' && updated.cancelledBy === 'customer') {
            triggerOwnerLiveAlert(
              'cancel',
              `cancel-${updated.id}`,
              `Order Cancelled ${updated.id}`,
              updated.cancellationReason
                ? `${updated.customerName} · ${updated.cancellationReason}`
                : `${updated.customerName} cancelled order`
            );
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'quotes' },
        (payload) => {
          if (!payload.new) return;
          const incoming = rowToQuote(payload.new as any);
          setCloudQuotes((prev) => (prev.some((q) => q.id === incoming.id) ? prev : [incoming, ...prev]));
          triggerOwnerLiveAlert(
            'quote',
            `quote-${incoming.id}`,
            `New Event Quote ${incoming.id}`,
            `${incoming.fullName} · ${incoming.guestCount} guests`
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'quotes' },
        (payload) => {
          if (!payload.new) return;
          const updated = rowToQuote(payload.new as any);
          setCloudQuotes((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(ownerChannel);
    };
  }, [ownerEmail, fetchOwnerCloudData, triggerOwnerLiveAlert]);

  // Guaranteed live refresh while Owner Dashboard page is open (covers dropped Realtime sockets)
  useEffect(() => {
    if (activePage !== 'owner' || !supabase || !isOwnerEmail(ownerEmail)) return;
    fetchOwnerCloudData().catch(() => {});

    const poll = window.setInterval(() => {
      if (!document.hidden) {
        fetchOwnerCloudData().catch(() => {});
      }
    }, 15000);

    const onFocus = () => {
      if (!document.hidden) {
        fetchOwnerCloudData().catch(() => {});
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      window.clearInterval(poll);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [activePage, ownerEmail, fetchOwnerCloudData]);

  // Load customer profile, wishlist, orders & quotes when signed in
  useEffect(() => {
    if (!supabase || !currentUser) {
      setCustomerProfile(null);
      setCustomerOrders([]);
      setCustomerQuotes([]);
      setAccountSyncReady(false);
      return;
    }

    let active = true;
    fetchCustomerAccountData(currentUser.id)
      .then((res) => {
        if (!active) return;
        setAccountSyncReady(res.syncReady);
        setCustomerOrders(res.orders);
        setCustomerQuotes(res.quotes);

        const metaName =
          typeof currentUser.user_metadata?.full_name === 'string'
            ? currentUser.user_metadata.full_name.trim()
            : typeof currentUser.user_metadata?.name === 'string'
            ? currentUser.user_metadata.name.trim()
            : '';

        if (res.profile) {
          setCustomerProfile(res.profile);
          if (res.profile.deliveryLocation) {
            setDeliveryLocation(res.profile.deliveryLocation);
          }
          if (res.profile.wishlist.length > 0) {
            setWishlist(res.profile.wishlist);
          } else if (wishlist.length > 0 && res.syncReady) {
            const merged = { ...res.profile, wishlist };
            setCustomerProfile(merged);
            upsertCustomerProfile(merged).catch(() => {});
          }
        } else if (res.syncReady) {
          const initialProfile: CustomerProfile = {
            id: currentUser.id,
            email: currentUser.email || '',
            fullName: metaName,
            phone: '',
            address: '',
            deliveryLocation,
            wishlist,
          };
          setCustomerProfile(initialProfile);
          upsertCustomerProfile(initialProfile).catch(() => {});
        }
      })
      .catch(() => {});

    const customerOrderChannel = supabase
      .channel(`az-customer-orders-${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${currentUser.id}` },
        (payload) => {
          if (!payload.new) return;
          const updated = rowToOrder(payload.new as any);
          setCustomerOrders((prev) => {
            const exists = prev.some((o) => o.id === updated.id);
            if (!exists) return [updated, ...prev];
            return prev.map((o) => (o.id === updated.id ? updated : o));
          });
          setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
          const label =
            updated.status === 'Out for Delivery' && updated.deliveryMode === 'pickup'
              ? 'Ready for Store Pickup'
              : updated.status === 'Delivered' && updated.deliveryMode === 'pickup'
              ? 'Picked Up'
              : updated.status;
          showToast(`Order ${updated.id}: ${label}`);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase?.removeChannel(customerOrderChannel);
    };
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const persistProfilePatch = useCallback(
    (patch: Partial<Pick<CustomerProfile, 'fullName' | 'phone' | 'address' | 'deliveryLocation' | 'wishlist'>>) => {
      if (!supabase || !currentUser) return;
      const base: CustomerProfile = customerProfile || {
        id: currentUser.id,
        email: currentUser.email || '',
        fullName:
          typeof currentUser.user_metadata?.full_name === 'string'
            ? currentUser.user_metadata.full_name.trim()
            : typeof currentUser.user_metadata?.name === 'string'
            ? currentUser.user_metadata.name.trim()
            : '',
        phone: '',
        address: '',
        deliveryLocation,
        wishlist,
      };
      const next: CustomerProfile = { ...base, ...patch };
      setCustomerProfile(next);
      if (accountSyncReady) {
        upsertCustomerProfile(next).catch(() => {});
      }
    },
    [currentUser, customerProfile, accountSyncReady, deliveryLocation, wishlist]
  );

  const handleSaveCustomerProfile = useCallback(
    async (patch: { fullName: string; phone: string; address: string }) => {
      if (!supabase || !currentUser) {
        return { ok: false, errorMessage: 'Please sign in first.' };
      }
      const next: CustomerProfile = {
        id: currentUser.id,
        email: currentUser.email || '',
        fullName: patch.fullName.trim(),
        phone: patch.phone.trim(),
        address: patch.address.trim(),
        deliveryLocation: customerProfile?.deliveryLocation || deliveryLocation,
        wishlist: customerProfile?.wishlist || wishlist,
      };
      const res = await upsertCustomerProfile(next);
      if (res.ok) {
        setCustomerProfile(next);
        setAccountSyncReady(true);
        showToast('Account details saved');
      }
      return res;
    },
    [currentUser, customerProfile, deliveryLocation, wishlist, showToast]
  );

  const handleSignOutCustomer = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setCustomerProfile(null);
    setCustomerOrders([]);
    setCustomerQuotes([]);
    setAccountSyncReady(false);
    setPasswordRecoveryMode(false);
    showToast('Signed out of your account');
  }, [showToast]);

  const handleToggleWishlist = useCallback((productId: string) => {
    const exists = wishlist.includes(productId);
    const next = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    setWishlist(next);
    persistProfilePatch({ wishlist: next });
    showToast(exists ? 'Removed from saved items' : 'Saved to your favorites');
  }, [wishlist, showToast, persistProfilePatch]);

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

    void loadCartDrawer();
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

  const pendingOrderInsertsRef = useRef<Map<string, Promise<boolean>>>(new Map());

  const notifyOwnerWhatsApp = useCallback((payload: Record<string, unknown>) => {
    void fetch('/api/notify-owner', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => undefined);
  }, []);

  const handlePlaceOrder = (newOrder: Order) => {
    const orderWithUser: Order = currentUser ? { ...newOrder, userId: currentUser.id } : newOrder;
    setOrders((prev) => [orderWithUser, ...prev]);
    if (currentUser) {
      setCustomerOrders((prev) => [orderWithUser, ...prev]);
    }
    if (isOwnerEmail(ownerEmail)) {
      setCloudOrders((prev) => [orderWithUser, ...prev]);
    }
    notifyOwnerWhatsApp({
      event: 'order_placed',
      id: orderWithUser.id,
      customerName: orderWithUser.customerName,
      customerPhone: orderWithUser.customerPhone,
      itemCount: orderWithUser.items.length,
      grandTotal: orderWithUser.grandTotal,
      paymentMethod: orderWithUser.paymentMethod,
      deliveryMode: orderWithUser.deliveryMode,
      deliverySlot: orderWithUser.deliverySlot,
      areaLabel: orderWithUser.areaLabel || orderWithUser.customerAddress || '',
      deliveryMapUrl: orderWithUser.deliveryMapUrl || '',
      deliveryDistanceKm: orderWithUser.deliveryDistanceKm,
    });
    if (supabase) {
      const insertPromise = (async () => {
        try {
          const first = await supabase!.from('orders').insert(orderToRow(orderWithUser, true, true, true, true));
          if (!first.error) {
            setCloudReady(true);
            showToast(`Order ${orderWithUser.id} sent to Aziz&co.!`);
            return true;
          }
          // Fallback if optional delivery pin columns haven't been added via schema.sql yet
          const retryNoLocCols = await supabase!.from('orders').insert(orderToRow(orderWithUser, true, true, true, false));
          if (!retryNoLocCols.error) {
            setCloudReady(true);
            showToast(`Order ${orderWithUser.id} sent to Aziz&co.!`);
            return true;
          }
          // Fallback if optional Razorpay payment columns haven't been added via schema.sql yet
          const retryNoPayCols = await supabase!.from('orders').insert(orderToRow(orderWithUser, true, true, false, false));
          if (!retryNoPayCols.error) {
            setCloudReady(true);
            showToast(`Order ${orderWithUser.id} sent to Aziz&co.!`);
            return true;
          }
          // Fallback if user_id or GST/discount SQL migration columns haven't been run yet
          const retryNoUser = await supabase!.from('orders').insert(orderToRow(orderWithUser, true, false, false, false));
          if (!retryNoUser.error) {
            setCloudReady(true);
            showToast(`Order ${orderWithUser.id} sent to Aziz&co.!`);
            return true;
          }
          const retryLegacy = await supabase!.from('orders').insert(orderToRow(orderWithUser, false, false, false, false));
          if (!retryLegacy.error) {
            setCloudReady(true);
            showToast(`Order ${orderWithUser.id} sent to Aziz&co.!`);
            return true;
          }
          showToast(`Order saved locally — could not reach store cloud`);
          return false;
        } catch {
          showToast(`Order saved locally — could not reach store cloud`);
          return false;
        } finally {
          pendingOrderInsertsRef.current.delete(orderWithUser.id);
        }
      })();
      pendingOrderInsertsRef.current.set(orderWithUser.id, insertPromise);
      return;
    }
    showToast(`Order ${orderWithUser.id} placed directly in app!`);
  };

  const handleCancelOrder = useCallback(
    async (order: Order, reason = ''): Promise<{ ok: boolean; errorMessage?: string }> => {
      const cleanReason = reason.trim().slice(0, 240);
      if (order.status !== 'Confirmed') {
        return {
          ok: false,
          errorMessage: 'This order is already being packed and cannot be cancelled online.',
        };
      }
      if (getCancelRemainingMs(order) <= 0) {
        return {
          ok: false,
          errorMessage: 'The 15-minute cancellation window has ended. Please call +91 74161 88179.',
        };
      }

      if (supabase) {
        // Wait if this order's initial cloud insert is still in flight
        const inFlight = pendingOrderInsertsRef.current.get(order.id);
        let cloudSaved = true;
        if (inFlight) {
          cloudSaved = await inFlight;
        }

        if (cloudSaved) {
          let res = await cancelCustomerOrderInCloud(order.id, order.customerPhone, cleanReason);
          // Retry once shortly after if the order was just placed
          if (!res.ok && res.reason === 'not_found') {
            const ageMs = Date.now() - Date.parse(order.createdAt);
            if (!Number.isNaN(ageMs) && ageMs < 20_000) {
              await new Promise((resolve) => window.setTimeout(resolve, 1200));
              res = await cancelCustomerOrderInCloud(order.id, order.customerPhone, cleanReason);
            }
          }

          if (!res.ok && res.reason === 'missing_rpc' && isOwnerEmail(ownerEmail)) {
            const cancelledAtIso = new Date().toISOString();
            const direct = await supabase
              .from('orders')
              .update({
                status: 'Cancelled',
                cancelled_at: cancelledAtIso,
                cancelled_by: 'customer',
                ...(cleanReason ? { cancellation_reason: cleanReason } : {}),
              })
              .eq('id', order.id);
            if (!direct.error) {
              res = { ok: true };
            } else {
              const directMin = await supabase.from('orders').update({ status: 'Cancelled' }).eq('id', order.id);
              if (!directMin.error) res = { ok: true };
            }
          }

          if (!res.ok) {
            if (res.reason === 'missing_rpc') {
              return {
                ok: false,
                errorMessage: 'Online cancellation needs the latest Supabase SQL update. Please call +91 74161 88179.',
              };
            }
            if (res.reason === 'error') {
              return {
                ok: false,
                errorMessage: 'Could not reach the store right now. Please try again or call +91 74161 88179.',
              };
            }
            return res;
          }
        }
      }

      const cancelledAt = new Date().toISOString();
      const applyCancel = (list: Order[]) =>
        list.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'Cancelled' as OrderStatus,
                cancelledAt,
                cancelledBy: 'customer' as const,
                ...(cleanReason ? { cancellationReason: cleanReason } : {}),
              }
            : o
        );
      setOrders(applyCancel);
      setCustomerOrders(applyCancel);
      setCloudOrders(applyCancel);
      notifyOwnerWhatsApp({
        event: 'order_cancelled',
        id: order.id,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        grandTotal: order.grandTotal,
        reason: cleanReason,
      });
      showToast(`Order ${order.id} cancelled`);
      return { ok: true };
    },
    [notifyOwnerWhatsApp, ownerEmail, showToast]
  );

  const handleSaveQuote = (quote: WeddingQuoteRecord) => {
    const quoteWithUser: WeddingQuoteRecord = currentUser ? { ...quote, userId: currentUser.id } : quote;
    setQuotes((prev) => [quoteWithUser, ...prev]);
    if (currentUser) {
      setCustomerQuotes((prev) => [quoteWithUser, ...prev]);
    }
    if (isOwnerEmail(ownerEmail)) {
      setCloudQuotes((prev) => [quoteWithUser, ...prev]);
    }
    notifyOwnerWhatsApp({
      event: 'quote_submitted',
      id: quoteWithUser.id,
      fullName: quoteWithUser.fullName,
      phoneNumber: quoteWithUser.phoneNumber,
      guestCount: quoteWithUser.guestCount,
      eventDate: quoteWithUser.eventDate,
      deliveryLocation: quoteWithUser.deliveryLocation,
    });
    if (supabase) {
      supabase
        .from('quotes')
        .insert(quoteToRow(quoteWithUser, true))
        .then(async ({ error }) => {
          if (!error) {
            setCloudReady(true);
            showToast(`Quote ${quoteWithUser.id} sent to Aziz&co.!`);
            return;
          }
          const retry = await supabase!.from('quotes').insert(quoteToRow(quoteWithUser, false));
          if (!retry.error) {
            setCloudReady(true);
            showToast(`Quote ${quoteWithUser.id} sent to Aziz&co.!`);
          } else {
            showToast(`Quote ${quoteWithUser.id} saved on this device`);
          }
        });
      return;
    }
    showToast(`Wedding quote ${quoteWithUser.id} logged in app!`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    const cancelPatch =
      status === 'Cancelled'
        ? { cancelledAt: new Date().toISOString(), cancelledBy: 'owner' as const }
        : {};
    const applyPatch = (list: Order[]) =>
      list.map((order) => (order.id === orderId ? { ...order, status, ...cancelPatch } : order));
    setOrders(applyPatch);
    setCustomerOrders(applyPatch);
    setCloudOrders(applyPatch);
    if (supabase && isOwnerEmail(ownerEmail)) {
      const dbPatch =
        status === 'Cancelled'
          ? { status, cancelled_at: cancelPatch.cancelledAt, cancelled_by: 'owner' }
          : { status };
      supabase
        .from('orders')
        .update(dbPatch)
        .eq('id', orderId)
        .then(async ({ error }) => {
          if (!error) return;
          if (status === 'Cancelled') {
            const retry = await supabase!.from('orders').update({ status }).eq('id', orderId);
            if (!retry.error) return;
          }
          showToast('Could not sync status update');
        });
    }
    showToast(`Order ${orderId} updated to ${status}`);
  };

  const handleUpdateOrderBill = (orderId: string, updatedOrder: Order) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? updatedOrder : order))
    );
    setCloudOrders((prev) =>
      prev.map((order) => (order.id === orderId ? updatedOrder : order))
    );
    if (supabase && isOwnerEmail(ownerEmail)) {
      supabase
        .from('orders')
        .update({
          gst_enabled: updatedOrder.gstEnabled ?? true,
          gst_amount: Math.round(updatedOrder.gstAmount ?? 0),
          gst_breakdown: updatedOrder.gstBreakdown ?? null,
          discount_type: updatedOrder.discountType ?? 'none',
          discount_value: Number(updatedOrder.discountValue ?? 0),
          discount_amount: Math.round(updatedOrder.discountAmount ?? 0),
          discount_label: updatedOrder.discountLabel ?? null,
          grand_total: Math.round(updatedOrder.grandTotal)
        })
        .eq('id', orderId)
        .then(async ({ error }) => {
          if (error) {
            const retry = await supabase!
              .from('orders')
              .update({ grand_total: Math.round(updatedOrder.grandTotal) })
              .eq('id', orderId);
            if (retry.error) showToast('Could not sync bill update to cloud');
          }
        });
    }
    showToast(`Bill updated for ${orderId}`);
  };

  const handleEditOrder = (
    orderId: string,
    patch: Partial<
      Pick<Order, 'customerName' | 'customerPhone' | 'customerAddress' | 'deliverySlot' | 'orderNotes' | 'status'>
    >
  ) => {
    const cleanPatch: Partial<Order> = {
      ...(patch.customerName !== undefined ? { customerName: patch.customerName.trim().slice(0, 120) } : {}),
      ...(patch.customerPhone !== undefined ? { customerPhone: patch.customerPhone.trim().slice(0, 30) } : {}),
      ...(patch.customerAddress !== undefined ? { customerAddress: patch.customerAddress.trim().slice(0, 500) || undefined } : {}),
      ...(patch.deliverySlot !== undefined ? { deliverySlot: patch.deliverySlot.trim().slice(0, 160) } : {}),
      ...(patch.orderNotes !== undefined ? { orderNotes: patch.orderNotes.trim().slice(0, 1000) || undefined } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
    };

    const applyPatch = (list: Order[]) =>
      list.map((order) => (order.id === orderId ? { ...order, ...cleanPatch } : order));
    setOrders(applyPatch);
    setCustomerOrders(applyPatch);
    setCloudOrders(applyPatch);

    if (supabase && isOwnerEmail(ownerEmail)) {
      const dbPatch: Record<string, unknown> = {};
      if (cleanPatch.customerName !== undefined) dbPatch.customer_name = cleanPatch.customerName;
      if (cleanPatch.customerPhone !== undefined) dbPatch.customer_phone = cleanPatch.customerPhone;
      if (patch.customerAddress !== undefined) dbPatch.customer_address = cleanPatch.customerAddress ?? null;
      if (cleanPatch.deliverySlot !== undefined) dbPatch.delivery_slot = cleanPatch.deliverySlot;
      if (patch.orderNotes !== undefined) dbPatch.order_notes = cleanPatch.orderNotes ?? null;
      if (cleanPatch.status !== undefined) dbPatch.status = cleanPatch.status;

      supabase
        .from('orders')
        .update(dbPatch)
        .eq('id', orderId)
        .then(({ error }) => {
          if (error) showToast('Could not sync order edit to cloud');
        });
    }
    showToast(`Order ${orderId} updated`);
  };

  const handleDeleteOrder = (orderId: string) => {
    setOrders((prev) => prev.filter((order) => order.id !== orderId));
    setCustomerOrders((prev) => prev.filter((order) => order.id !== orderId));
    setCloudOrders((prev) => prev.filter((order) => order.id !== orderId));
    if (supabase && isOwnerEmail(ownerEmail)) {
      supabase
        .from('orders')
        .delete()
        .eq('id', orderId)
        .then(({ error }) => {
          if (error) showToast('Could not remove order from cloud');
        });
    }
    showToast(`Order ${orderId} removed`);
  };

  const handleUpdateQuoteStatus = (
    quoteId: string,
    status: WeddingQuoteRecord['status']
  ) => {
    setQuotes((prev) =>
      prev.map((quote) => (quote.id === quoteId ? { ...quote, status } : quote))
    );
    setCloudQuotes((prev) =>
      prev.map((quote) => (quote.id === quoteId ? { ...quote, status } : quote))
    );
    if (supabase && isOwnerEmail(ownerEmail)) {
      supabase.from('quotes').update({ status }).eq('id', quoteId).then(({ error }) => {
        if (error) showToast('Could not sync quote status');
      });
    }
    showToast(`Quote ${quoteId} marked ${status}`);
  };

  const handleUpdateProduct = async (
    productId: string,
    patch: Partial<Product>
  ): Promise<{ ok: boolean; error?: string }> => {
    const customMatch = customProducts.find((p) => p.id === productId);
    const nowIso = new Date().toISOString();
    clearPublicCatalogCache();

    if (customMatch) {
      const updated = { ...customMatch, ...patch };
      setCustomProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
      if (supabase && isOwnerEmail(ownerEmail)) {
        const { error } = await supabase
          .from('custom_products')
          .upsert({ id: productId, data: updated, updated_at: nowIso });
        clearPublicCatalogCache();
        if (error) {
          const msg = error.message || 'Could not save product update to cloud.';
          showToast(msg);
          return { ok: false, error: msg };
        }
      }
      showToast('Saved live on storefront');
      return { ok: true };
    }

    const mergedPatch = { ...(catalogOverrides[productId] || {}), ...patch };
    setCatalogOverrides((prev) => ({
      ...prev,
      [productId]: mergedPatch,
    }));
    if (supabase && isOwnerEmail(ownerEmail)) {
      const { error } = await supabase
        .from('catalog_overrides')
        .upsert({ product_id: productId, patch: mergedPatch, updated_at: nowIso });
      clearPublicCatalogCache();
      if (error) {
        const msg = error.message || 'Could not save product update to cloud.';
        showToast(msg);
        return { ok: false, error: msg };
      }
    }
    showToast('Saved live on storefront');
    return { ok: true };
  };

  const handleBatchUpdateProducts = (patches: Record<string, Partial<Product>>) => {
    const ids = Object.keys(patches);
    if (ids.length === 0) return;
    const customMap = new Map<string, Product>(customProducts.map((p) => [p.id, p]));
    const customUpserts: { id: string; data: Product; updated_at: string }[] = [];
    const overrideUpserts: { product_id: string; patch: Partial<Product>; updated_at: string }[] = [];
    const nowIso = new Date().toISOString();

    for (const id of ids) {
      const existingCustom = customMap.get(id);
      if (existingCustom) {
        const updated = { ...existingCustom, ...patches[id] };
        customUpserts.push({ id, data: updated, updated_at: nowIso });
      } else {
        const merged = { ...(catalogOverrides[id] || {}), ...patches[id] };
        overrideUpserts.push({ product_id: id, patch: merged, updated_at: nowIso });
      }
    }

    setCustomProducts((prev) =>
      prev.map((p) => (patches[p.id] ? { ...p, ...patches[p.id] } : p))
    );
    setCatalogOverrides((prev) => {
      const next = { ...prev };
      for (const item of overrideUpserts) {
        next[item.product_id] = item.patch;
      }
      return next;
    });
    clearPublicCatalogCache();

    if (supabase && isOwnerEmail(ownerEmail)) {
      const tasks: Promise<{ error: { message?: string } | null }>[] = [];
      if (customUpserts.length > 0) {
        tasks.push(Promise.resolve(supabase.from('custom_products').upsert(customUpserts)));
      }
      if (overrideUpserts.length > 0) {
        tasks.push(Promise.resolve(supabase.from('catalog_overrides').upsert(overrideUpserts)));
      }
      void Promise.all(tasks).then((results) => {
        clearPublicCatalogCache();
        const failed = results.find((r) => r.error);
        if (failed?.error) {
          showToast(failed.error.message || 'Some rate updates failed to sync');
        } else {
          showToast(`Saved ${ids.length} item${ids.length === 1 ? '' : 's'} live`);
        }
      });
    } else {
      showToast(`Updated ${ids.length} item${ids.length === 1 ? '' : 's'} on storefront`);
    }
  };

  const handleUpdateStoreSettings = async (
    patch: Partial<StoreSettings>
  ): Promise<{ ok: boolean; error?: string }> => {
    const next: StoreSettings = { ...storeSettings, ...patch };
    setStoreSettings(next);
    if (patch.noticeBanner !== undefined) {
      setNoticeDismissed(false);
    }

    const shouldSyncCloud =
      patch.noticeBanner !== undefined ||
      patch.sameDayPaused !== undefined ||
      patch.onlineOrderingPaused !== undefined ||
      patch.gstEnabled !== undefined ||
      patch.defaultGstRate !== undefined ||
      patch.discountType !== undefined ||
      patch.discountValue !== undefined ||
      patch.offerPopupEnabled !== undefined ||
      patch.offerPopupImage !== undefined ||
      patch.offerPopupTitle !== undefined ||
      patch.offerPopupLinkPage !== undefined ||
      patch.offerPopupUpdatedAt !== undefined ||
      patch.reelVideos !== undefined ||
      patch.minOnlineOrder !== undefined ||
      patch.deliveryRadiusKm !== undefined ||
      patch.shopLat !== undefined ||
      patch.shopLng !== undefined ||
      patch.reviewsDisplayCount !== undefined;

    if (!supabase || !isOwnerEmail(ownerEmail) || !shouldSyncCloud) {
      clearPublicCatalogCache();
      return { ok: true };
    }

    clearPublicCatalogCache();
    const nowIso = new Date().toISOString();
    const cleanedReels = (next.reelVideos || []).filter((r) => r && r.url && r.url.trim()).slice(0, 3);
    const rules = getEffectiveStoreRules(next);
    const isMissingColumnError = (err: { code?: string; message?: string } | null | undefined) =>
      Boolean(err && (err.code === 'PGRST204' || /column .* does not exist|could not find the .* column/i.test(err.message || '')));

    const baseWithReels = {
      id: 1,
      notice_banner: next.noticeBanner,
      same_day_paused: next.sameDayPaused,
      online_ordering_paused: next.onlineOrderingPaused,
      gst_enabled: next.gstEnabled,
      default_gst_rate: next.defaultGstRate,
      discount_type: next.discountType,
      discount_value: next.discountValue,
      offer_popup_enabled: Boolean(next.offerPopupEnabled),
      offer_popup_image: next.offerPopupImage || '',
      offer_popup_title: next.offerPopupTitle || '',
      offer_popup_link_page: next.offerPopupLinkPage || 'daily',
      offer_popup_updated_at: next.offerPopupUpdatedAt || '',
      reel_videos: cleanedReels,
      updated_at: nowIso,
    };
    const baseWithDeliveryRules = {
      ...baseWithReels,
      min_online_order: rules.minOnlineOrder,
      delivery_radius_km: rules.deliveryRadiusKm,
      shop_lat: rules.shopLat,
      shop_lng: rules.shopLng,
    };

    const fullRes = await supabase
      .from('store_settings')
      .upsert({
        ...baseWithDeliveryRules,
        reviews_display_count: rules.reviewsDisplayCount,
      });

    if (!fullRes.error) {
      clearPublicCatalogCache();
      return { ok: true };
    }

    // Only retry without optional columns when Supabase genuinely reports a missing column.
    // Never silently drop offer_popup_image / settings on auth, RLS, or size errors.
    if (!isMissingColumnError(fullRes.error)) {
      const msg = fullRes.error.message || 'Could not sync shop settings.';
      showToast(msg);
      return { ok: false, error: msg };
    }

    const attempts: Record<string, unknown>[] = [
      baseWithDeliveryRules,
      baseWithReels,
      {
        id: 1,
        notice_banner: next.noticeBanner,
        same_day_paused: next.sameDayPaused,
        online_ordering_paused: next.onlineOrderingPaused,
        gst_enabled: next.gstEnabled,
        default_gst_rate: next.defaultGstRate,
        discount_type: next.discountType,
        discount_value: next.discountValue,
        offer_popup_enabled: Boolean(next.offerPopupEnabled),
        offer_popup_image: next.offerPopupImage || '',
        offer_popup_title: next.offerPopupTitle || '',
        offer_popup_link_page: next.offerPopupLinkPage || 'daily',
        offer_popup_updated_at: next.offerPopupUpdatedAt || '',
        updated_at: nowIso,
      },
      {
        id: 1,
        notice_banner: next.noticeBanner,
        same_day_paused: next.sameDayPaused,
        online_ordering_paused: next.onlineOrderingPaused,
        updated_at: nowIso,
      },
    ];

    let lastErr: string | undefined = fullRes.error.message;
    for (const payload of attempts) {
      const retry = await supabase.from('store_settings').upsert(payload);
      if (!retry.error) {
        clearPublicCatalogCache();
        showToast('Some new settings need the updated Supabase SQL schema');
        return { ok: true };
      }
      lastErr = retry.error.message;
      if (!isMissingColumnError(retry.error)) break;
    }

    showToast(lastErr || 'Could not sync shop settings');
    return { ok: false, error: lastErr || 'Could not sync shop settings' };
  };

  const handleAddProduct = async (product: Product): Promise<{ ok: boolean; error?: string }> => {
    setCustomProducts((prev) => [product, ...prev]);
    clearPublicCatalogCache();
    if (supabase && isOwnerEmail(ownerEmail)) {
      const { error } = await supabase
        .from('custom_products')
        .upsert({ id: product.id, data: product, updated_at: new Date().toISOString() });
      clearPublicCatalogCache();
      if (error) {
        const msg = error.message || 'Could not save new item to cloud.';
        showToast(msg);
        return { ok: false, error: msg };
      }
    }
    showToast(`Added "${product.shortName || product.name}" live`);
    return { ok: true };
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
    clearPublicCatalogCache();
    if (supabase && isOwnerEmail(ownerEmail)) {
      void supabase.from('custom_products').delete().eq('id', productId).then(({ error }) => {
        clearPublicCatalogCache();
        if (error) showToast(error.message || 'Could not remove item from cloud');
      });
      void supabase.from('catalog_overrides').delete().eq('product_id', productId);
    }
    showToast('Custom item removed');
  };

  const handleResetCatalog = () => {
    setCatalogOverrides({});
    setCustomProducts([]);
    clearPublicCatalogCache();
    if (supabase && isOwnerEmail(ownerEmail)) {
      void Promise.all([
        supabase.from('catalog_overrides').delete().neq('product_id', ''),
        supabase.from('custom_products').delete().neq('id', ''),
      ]).then((results) => {
        clearPublicCatalogCache();
        if (results.some((r) => r.error)) {
          showToast('Could not fully reset cloud catalog');
        }
      });
    }
    showToast('Catalog reset to default prices & items');
  };

  const navigateToPage = useCallback(
    (page: PageView, opts?: { productId?: string | null; push?: boolean }) => {
      const nextProductId = page === 'product' ? (opts?.productId ?? null) : null;
      setActivePage(page);
      setSelectedProductId(nextProductId);
      const shouldPush = opts?.push !== false;
      const targetPath = pageToPath(page, nextProductId);
      if (shouldPush && (window.location.pathname !== targetPath || (window.location.hash && !isSupabaseAuthHash(window.location.hash)))) {
        window.history.pushState(null, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  // Upgrade any legacy #/... URLs (like /#/budget) to clean paths (/budget-list) on first load
  useEffect(() => {
    if (isSupabaseAuthHash(window.location.hash)) return;
    const current = parseAppRoute();
    const canonicalPath = pageToPath(current.page, current.productId);
    if (current.fromLegacyHash || (window.location.pathname !== '/' && window.location.pathname !== canonicalPath)) {
      window.history.replaceState(null, '', canonicalPath);
    }
  }, []);

  // Keep browser tab title synced with the current clean page URL
  useEffect(() => {
    document.title = getPageTitle(activePage, selectedProduct?.shortName || selectedProduct?.name);
  }, [activePage, selectedProduct]);

  useEffect(() => {
    const onPopState = () => {
      const route = parseAppRoute();
      setActivePage(route.page);
      setSelectedProductId(route.productId);
      if (route.fromLegacyHash && !isSupabaseAuthHash(window.location.hash)) {
        window.history.replaceState(null, '', pageToPath(route.page, route.productId));
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenProduct = useCallback((productId: string) => {
    setActivePage((current) => {
      if (current !== 'product') setPreviousPage(current);
      return 'product';
    });
    setSelectedProductId(productId);
    const targetPath = pageToPath('product', productId);
    if (window.location.pathname !== targetPath || (window.location.hash && !isSupabaseAuthHash(window.location.hash))) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBackFromProduct = useCallback(() => {
    navigateToPage(previousPage === 'product' ? 'daily' : previousPage);
  }, [navigateToPage, previousPage]);

  const handleBuyNow = useCallback((product: Product, quantity: number) => {
    handleAddToCart(product, quantity);
    setIsCartOpen(true);
  }, [handleAddToCart]);

  const handleHeaderSearchChange = useCallback((val: string) => {
    setSearchQuery(val);
    if (val.trim().length > 0) {
      setSelectedCategory('all');
    }
  }, []);

  const handleShopDaily = useCallback(() => navigateToPage('daily'), [navigateToPage]);
  const handleSelectCategoryFromHome = useCallback((cat: CatalogFilter) => {
    setSelectedCategory(cat);
    navigateToPage('daily');
  }, [navigateToPage]);
  const handleShopFunctions = useCallback(() => navigateToPage('functions'), [navigateToPage]);
  const handleOpenBudget = useCallback(() => navigateToPage('budget'), [navigateToPage]);
  const handleScrollToQuote = useCallback(() => navigateToPage('quote'), [navigateToPage]);
  const handleOpenContact = useCallback(() => navigateToPage('contact'), [navigateToPage]);
  const handleOpenTerms = useCallback(() => navigateToPage('terms'), [navigateToPage]);
  const handleOpenPrivacy = useCallback(() => navigateToPage('privacy'), [navigateToPage]);
  const handleOpenHome = useCallback(() => navigateToPage('home'), [navigateToPage]);
  const handleOpenScanner = useCallback(() => setIsScanModalOpen(true), []);
  const handleOpenOwner = useCallback((tab: 'overview' | 'orders' | 'quotes' | 'settings' = 'overview') => {
    setOwnerInitialTab(tab);
    setActivePage((current) => {
      if (current !== 'owner') setPreviousPage(current);
      return 'owner';
    });
    const targetPath = tab === 'overview' ? '/owner' : `/owner?tab=${tab}`;
    if (window.location.pathname + window.location.search !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSelectProductForQuote = useCallback((productName: string) => {
    const trimmed = productName.trim();
    if (trimmed) {
      setQuotePrefillText((prev) => {
        const line = `• ${trimmed}\n`;
        return prev ? `${prev}\n${line}` : line;
      });
      showToast(`Added ${trimmed} to your custom quote request!`);
    }
    navigateToPage('quote');
  }, [navigateToPage, showToast]);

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
    navigateToPage('quote');
    showToast('Scanned list & photo added to your quote form');
  };

  const handleSendBudgetToQuote = useCallback((formattedText: string) => {
    setQuotePrefillText(formattedText);
    setQuotePrefillPhoto(undefined);
    navigateToPage('quote');
    showToast('Budget grocery list added to your quote form');
  }, [navigateToPage, showToast]);

  const openOrdersModal = useCallback((tab: 'orders' | 'quotes' = 'orders') => {
    setOrdersModalTab(tab);
    setIsOrdersModalOpen(true);
  }, []);

  const handleOpenOrders = useCallback(() => openOrdersModal('orders'), [openOrdersModal]);
  const handleOpenQuotes = useCallback(() => openOrdersModal('quotes'), [openOrdersModal]);

  const activeMobileTab: MobileTab =
    isAccountModalOpen
      ? 'account'
      : isOrdersModalOpen
      ? 'orders'
      : activePage === 'daily' || activePage === 'product' || activePage === 'functions'
      ? 'categories'
      : activePage === 'quote'
      ? 'quote'
      : 'home';

  const handleMobileTabSelect = useCallback((tab: MobileTab) => {
    if (tab === 'home') {
      navigateToPage('home');
    } else if (tab === 'categories') {
      navigateToPage('daily');
    } else if (tab === 'quote') {
      navigateToPage('quote');
    } else if (tab === 'orders') {
      openOrdersModal('orders');
    } else if (tab === 'account') {
      setIsAccountModalOpen(true);
    }
  }, [navigateToPage, openOrdersModal]);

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
  const cartHasBulk = useMemo(() => cart.some((it) => it.product.isBulk), [cart]);
  const storeRules = useMemo(() => getEffectiveStoreRules(storeSettings), [storeSettings]);

  const handleRepeatOrder = useCallback((order: Order) => {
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
  }, [allProducts, showToast]);

  const visibleOrders = currentUser
    ? accountSyncReady
      ? customerOrders
      : orders.filter((o) => !o.userId || o.userId === currentUser.id)
    : orders.filter((o) => !o.userId);
  const visibleQuotes = currentUser
    ? accountSyncReady
      ? customerQuotes
      : quotes.filter((q) => !q.userId || q.userId === currentUser.id)
    : quotes.filter((q) => !q.userId);
  const accountLabel = currentUser
    ? (
        customerProfile?.fullName?.trim() ||
        (typeof currentUser.user_metadata?.full_name === 'string'
          ? currentUser.user_metadata.full_name.trim()
          : '') ||
        (typeof currentUser.user_metadata?.name === 'string'
          ? currentUser.user_metadata.name.trim()
          : '') ||
        currentUser.email?.split('@')[0] ||
        'Account'
      ).split(/\s+/)[0]
    : null;

  const offerPopupVersionKey =
    storeSettings.offerPopupEnabled && storeSettings.offerPopupImage?.trim()
      ? storeSettings.offerPopupUpdatedAt || storeSettings.offerPopupImage.slice(-32)
      : '';

  const currentUpdateKey = [
    offerPopupVersionKey,
    storeSettings.noticeBanner?.trim() || '',
    visibleOrders[0] ? `${visibleOrders[0].id}:${visibleOrders[0].status}` : '',
  ]
    .filter(Boolean)
    .join('|');

  const hasUnreadNotifications = Boolean(currentUpdateKey && currentUpdateKey !== lastSeenUpdateKey);

  // Auto-open Offer Popup once per session per published offer poster (easy X close)
  useEffect(() => {
    if (!offerPopupVersionKey) return;
    try {
      const dismissedKey = sessionStorage.getItem('az_offer_dismissed_key');
      if (dismissedKey === offerPopupVersionKey) return;
    } catch {
      // Ignore storage failures
    }
    const timer = window.setTimeout(() => {
      setIsOfferPopupOpen(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [offerPopupVersionKey]);

  const handleCloseOfferPopup = useCallback(() => {
    setIsOfferPopupOpen(false);
    if (!offerPopupVersionKey) return;
    try {
      sessionStorage.setItem('az_offer_dismissed_key', offerPopupVersionKey);
    } catch {
      // Ignore storage failures
    }
  }, [offerPopupVersionKey]);

  const handleOpenNotifications = useCallback(() => {
    setIsNotificationsOpen(true);
    if (currentUpdateKey) {
      setLastSeenUpdateKey(currentUpdateKey);
      try {
        localStorage.setItem('az_seen_update_key', currentUpdateKey);
      } catch {
        // Ignore storage failures
      }
    }
  }, [currentUpdateKey]);

  if (activePage === 'owner') {
    return (
      <div className="min-h-screen w-full bg-[#FAF9F5] text-stone-900 selection:bg-[#06281E] selection:text-[#F5E1B5]">
        <Suspense fallback={<PageSkeleton variant="owner" />}>
          <OwnerDashboardModal
            isOpen={true}
            initialTab={ownerInitialTab}
            onClose={() => {
              setOwnerInitialTab('overview');
              navigateToPage(previousPage && previousPage !== 'owner' ? previousPage : 'home');
            }}
            products={allProducts}
            customProductIds={customProductIds}
            orders={
              isOwnerEmail(ownerEmail)
                ? cloudReady
                  ? cloudOrders
                  : orders
                : orders
            }
            quotes={
              isOwnerEmail(ownerEmail)
                ? cloudReady
                  ? cloudQuotes
                  : quotes
                : quotes
            }
            ownerEmail={ownerEmail}
            authChecking={authChecking}
            cloudReady={cloudReady}
            isSyncingCloud={isSyncingCloud}
            cloudSyncError={cloudSyncError}
            lastSyncedAt={lastSyncedAt}
            onRefreshCloud={fetchOwnerCloudData}
            storeSettings={storeSettings}
            onUpdateStoreSettings={handleUpdateStoreSettings}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateOrderBill={handleUpdateOrderBill}
            onEditOrder={handleEditOrder}
            onDeleteOrder={handleDeleteOrder}
            onUpdateQuoteStatus={handleUpdateQuoteStatus}
            onUpdateProduct={handleUpdateProduct}
            onBatchUpdateProducts={handleBatchUpdateProducts}
            onAddProduct={handleAddProduct}
            onDeleteCustomProduct={handleDeleteCustomProduct}
            onResetCatalog={handleResetCatalog}
            reviews={allReviews}
            onDeleteReview={handleDeleteReview}
            onSaveReview={handleSaveReviewEdit}
            onAddReview={handleSubmitReview}
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-stone-900 selection:bg-[#06281E] selection:text-[#F5E1B5]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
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
        activePage={activePage}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigate={navigateToPage}
        onSelectCategory={setSelectedCategory}
        ordersCount={visibleOrders.length}
        onOpenOrders={() => openOrdersModal('orders')}
        onOpenAccount={() => setIsAccountModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={handleHeaderSearchChange}
        deliveryLocation={deliveryLocation}
        onOpenLocation={() => setIsLocationModalOpen(true)}
        onOpenScanner={() => setIsScanModalOpen(true)}
        onOpenNotifications={handleOpenNotifications}
        hasUnreadNotifications={hasUnreadNotifications}
        accountLabel={accountLabel}
        products={allProducts}
        onOpenProduct={handleOpenProduct}
      />

      {/* Direct Page Views (no scrolling between sections) */}
      <main className="flex-1">
        {activePage === 'home' && (
          <>
            <Hero
              bestSellers={bestSellers}
              wishlist={wishlist}
              cartQuantities={cartQtyMap}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateQuantity}
              onShopDaily={handleShopDaily}
              onShopFunctions={handleShopFunctions}
              onRequestQuote={handleScrollToQuote}
              onOpenScanner={handleOpenScanner}
              lastOrder={visibleOrders[0]}
              onRepeatOrder={handleRepeatOrder}
              onOpenProduct={handleOpenProduct}
              deliveryLocation={deliveryLocation}
            />
            <HomeShowcaseSections
              products={allProducts}
              cartQuantities={cartQtyMap}
              onSelectCategory={handleSelectCategoryFromHome}
              onOpenProduct={handleOpenProduct}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateQuantity}
              onShopDaily={handleShopDaily}
              onShopFunctions={handleShopFunctions}
              onOpenScanner={handleOpenScanner}
              onOpenBudget={handleOpenBudget}
              onRequestQuote={handleSelectProductForQuote}
              onOpenContact={handleOpenContact}
              reelVideos={storeSettings.reelVideos || []}
            />
            <CustomerReviewsSection
              reviews={allReviews}
              displayCount={storeRules.reviewsDisplayCount}
              onSubmitReview={handleSubmitReview}
              defaultName={customerProfile?.fullName || ''}
              defaultArea={deliveryLocation}
            />
          </>
        )}

        {activePage === 'daily' && (
          <DailyNeedsGrid
            products={allProducts}
            wishlist={wishlist}
            cartQuantities={cartQtyMap}
            storeSettings={storeSettings}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onSelectForQuote={handleSelectProductForQuote}
            onOpenProduct={handleOpenProduct}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}

        {activePage === 'functions' && (
          <Suspense fallback={<PageSkeleton />}>
            <WeddingBulkSection
              products={allProducts}
              cartQuantities={cartQtyMap}
              storeSettings={storeSettings}
              onAddToCart={handleAddToCart}
              onUpdateQuantity={handleUpdateQuantity}
              onSelectForQuote={handleSelectProductForQuote}
              onOpenQuote={handleScrollToQuote}
              onOpenProduct={handleOpenProduct}
            />
          </Suspense>
        )}

        {activePage === 'budget' && (
          <Suspense fallback={<PageSkeleton />}>
            <BudgetPlannerPage
              products={allProducts}
              onAddListToCart={handleAddMatchedFromScan}
              onSendListToQuote={handleSendBudgetToQuote}
              onOpenProduct={handleOpenProduct}
              onShopDaily={handleShopDaily}
            />
          </Suspense>
        )}

        {activePage === 'quote' && (
          <Suspense fallback={<PageSkeleton />}>
            <WeddingQuoteForm
              initialText={quotePrefillText}
              initialGuests={quotePrefillGuests}
              initialMenu={quotePrefillMenu}
              initialPhoto={quotePrefillPhoto}
              customerProfile={customerProfile}
              onSubmitQuote={handleSaveQuote}
              onViewQuotes={handleOpenQuotes}
              onOpenScanner={handleOpenScanner}
            />
          </Suspense>
        )}

        {activePage === 'contact' && (
          <Suspense fallback={<PageSkeleton />}>
            <ContactPage
              onShopDaily={handleShopDaily}
              onRequestQuote={handleScrollToQuote}
            />
          </Suspense>
        )}

        {(activePage === 'terms' || activePage === 'privacy') && (
          <Suspense fallback={<PageSkeleton />}>
            <LegalPage
              section={activePage}
              onSwitchSection={(nextSection) => navigateToPage(nextSection)}
              onBackHome={handleOpenHome}
            />
          </Suspense>
        )}

        {activePage === 'product' && selectedProduct && (
          <Suspense fallback={<PageSkeleton />}>
            <ProductDetailPage
              product={selectedProduct}
              variantOptions={selectedProductVariants}
              relatedProducts={relatedProducts}
              isWishlisted={wishlist.includes(selectedProduct.id)}
              qtyInCart={cartQtyMap[selectedProduct.id] || 0}
              storeSettings={storeSettings}
              onBack={handleBackFromProduct}
              onSelectProduct={handleOpenProduct}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onUpdateQuantity={handleUpdateQuantity}
              onRequestQuote={handleSelectProductForQuote}
            />
          </Suspense>
        )}

        {activePage === 'product' && !selectedProduct && (
          <DailyNeedsGrid
            products={allProducts}
            wishlist={wishlist}
            cartQuantities={cartQtyMap}
            storeSettings={storeSettings}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onSelectForQuote={handleSelectProductForQuote}
            onOpenProduct={handleOpenProduct}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        )}
      </main>

      {/* Footer */}
      <Footer
        onOpenOrders={handleOpenOrders}
        onShopDaily={handleShopDaily}
        onOpenOwner={handleOpenOwner}
        onOpenTerms={handleOpenTerms}
        onOpenPrivacy={handleOpenPrivacy}
      />

      {/* Fixed Deep Emerald Bottom Navigation Bar (Mobile / Tablet) */}
      <MobileBottomNav
        activeTab={activeMobileTab}
        onSelectTab={handleMobileTabSelect}
        ordersCount={visibleOrders.length}
      />

      <Suspense fallback={null}>
        {(hasOpenedCart || isCartOpen) && (
          <CartDrawer
            isOpen={isCartOpen}
            onClose={() => setIsCartOpen(false)}
            cart={cart}
            deliveryLocation={deliveryLocation}
            storeSettings={storeSettings}
            customerProfile={customerProfile}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onPlaceOrder={handlePlaceOrder}
            onCancelOrder={handleCancelOrder}
            onViewOrders={() => openOrdersModal('orders')}
          />
        )}

        {isOfferPopupOpen && Boolean(storeSettings.offerPopupEnabled && storeSettings.offerPopupImage) && (
          <OfferPopupModal
            isOpen
            imageSrc={storeSettings.offerPopupImage || ''}
            title={storeSettings.offerPopupTitle}
            linkPage={storeSettings.offerPopupLinkPage}
            onClose={handleCloseOfferPopup}
            onAction={(page) => navigateToPage(page)}
          />
        )}

        {isNotificationsOpen && (
          <NotificationsDrawer
            isOpen
            onClose={() => setIsNotificationsOpen(false)}
            storeSettings={storeSettings}
            orders={visibleOrders}
            onOpenOfferPopup={() => setIsOfferPopupOpen(true)}
            onOpenOrders={() => openOrdersModal('orders')}
          />
        )}
      </Suspense>

      {/* Lazy-loaded Modals (zero startup cost, loaded only when opened) */}
      <Suspense fallback={null}>
        {isOrdersModalOpen && (
          <OrdersModal
            isOpen={isOrdersModalOpen}
            onClose={() => setIsOrdersModalOpen(false)}
            orders={visibleOrders}
            quotes={visibleQuotes}
            activeTabDefault={ordersModalTab}
            onRepeatOrder={handleRepeatOrder}
            onCancelOrder={handleCancelOrder}
          />
        )}

        {isLocationModalOpen && (
          <LocationModal
            isOpen={isLocationModalOpen}
            onClose={() => setIsLocationModalOpen(false)}
            currentLocation={deliveryLocation}
            onSelectLocation={(loc) => {
              setDeliveryLocation(loc);
              persistProfilePatch({ deliveryLocation: loc });
              showToast(`Delivery set to ${loc}`);
            }}
          />
        )}

        {isAccountModalOpen && (
          <AccountModal
            isOpen={isAccountModalOpen}
            onClose={() => {
              setIsAccountModalOpen(false);
              if (passwordRecoveryMode) setPasswordRecoveryMode(false);
            }}
            location={deliveryLocation}
            onOpenLocation={() => setIsLocationModalOpen(true)}
            orders={visibleOrders}
            quotes={visibleQuotes}
            wishlistProducts={wishlistProducts}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onOpenOrders={openOrdersModal}
            onOpenOwner={() => {
              setIsAccountModalOpen(false);
              handleOpenOwner('overview');
            }}
            currentUser={currentUser}
            authChecking={authChecking}
            customerProfile={customerProfile}
            accountSyncReady={accountSyncReady}
            passwordRecoveryMode={passwordRecoveryMode}
            onPasswordRecoveryComplete={() => setPasswordRecoveryMode(false)}
            onSaveProfile={handleSaveCustomerProfile}
            onSignOut={handleSignOutCustomer}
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

      </Suspense>

      {/* Owner Live Order / Quote Alert Banner (visible on any page while signed in) */}
      {ownerAlertBanner && isOwnerEmail(ownerEmail) && (
        <div
          role="alert"
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-24px)] max-w-md rounded-2xl shadow-2xl border-2 p-4 flex items-start justify-between gap-3 ${
            ownerAlertBanner.kind === 'cancel'
              ? 'bg-rose-950 text-white border-rose-400'
              : 'bg-[#06281E] text-[#F5E1B5] border-[#EBC986]'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Bell className="w-5 h-5 shrink-0 mt-0.5 text-[#EBC986] animate-bounce" />
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">{ownerAlertBanner.title}</div>
              <div className="text-xs opacity-90 truncate">{ownerAlertBanner.body}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleOpenOwner(ownerAlertBanner.kind === 'quote' ? 'quotes' : 'orders');
                setOwnerAlertBanner(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#EBC986] text-[#06281E] text-xs font-bold cursor-pointer hover:bg-[#f3d8a3]"
            >
              View
            </button>
            <button
              type="button"
              onClick={() => setOwnerAlertBanner(null)}
              className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              aria-label="Dismiss order alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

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
          className={`fixed bottom-[78px] lg:bottom-6 left-3 right-3 lg:left-auto lg:right-6 z-40 rounded-2xl px-4 py-3 shadow-2xl border flex items-center justify-between gap-4 cursor-pointer active:scale-[0.98] transition-colors lg:min-w-[300px] ${
            cartSubtotal >= storeRules.minOnlineOrder
              ? 'bg-[#06281E] hover:bg-[#0b3e2f] text-white border-[#EBC986]/40'
              : 'bg-stone-900 hover:bg-stone-950 text-white border-amber-400/40'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 text-left">
            <div className="w-8 h-8 rounded-full bg-[#EBC986] text-[#05231A] flex items-center justify-center font-mono font-bold text-xs shrink-0">
              {totalCartCount}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-sm font-bold font-mono tabular-nums">
                ₹{cartSubtotal.toLocaleString('en-IN')}
              </div>
              <div className="text-xs text-emerald-100/90 truncate">
                {cartSubtotal >= storeRules.minOnlineOrder
                  ? `Free ≤${storeRules.deliveryRadiusKm} km · All Hyderabad`
                  : `Add ₹${(storeRules.minOnlineOrder - cartSubtotal).toLocaleString('en-IN')} for online order`}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-[#EBC986] whitespace-nowrap shrink-0 flex items-center gap-1">
            <ShoppingBag className="w-4 h-4" />
            <span>{cartSubtotal >= storeRules.minOnlineOrder ? 'Checkout' : 'View Cart'}</span>
          </span>
        </button>
      )}

      {/* Desktop Track Orders Pill */}
      {visibleOrders.length > 0 && (
        <aside aria-label="In-App Quick Order Access" className="hidden lg:flex fixed bottom-6 left-6 z-40">
          <button
            type="button"
            onClick={() => openOrdersModal('orders')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-stone-900 hover:bg-stone-950 text-white font-semibold text-xs shadow-lg hover:shadow-xl transition-colors active:scale-95 cursor-pointer border border-stone-700"
          >
            <PackageCheck className="w-4 h-4 text-[#EBC986]" />
            <span>Track Orders ({visibleOrders.length})</span>
          </button>
        </aside>
      )}
    </div>
  );
}
