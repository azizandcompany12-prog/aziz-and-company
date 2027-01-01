import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  X,
  LayoutDashboard,
  ShoppingBag,
  FileText,
  Package,
  Settings,
  Search,
  Plus,
  Edit3,
  Check,
  Lock,
  TrendingUp,
  IndianRupee,
  Clock,
  Phone,
  Upload,
  RotateCcw,
  Trash2,
  Eye,
  EyeOff,
  Printer,
  Copy,
  ArrowLeft,
  Table,
  List,
  LogOut,
  RefreshCw,
  Camera,
  ImagePlus,
  Loader2,
  CheckCircle2,
  XCircle,
  MessageSquare,
  ZoomIn,
  Film,
  Bell,
  Volume2,
  VolumeX,
  Star,
  MapPin,
  ExternalLink
} from 'lucide-react';
import { motion } from 'motion/react';
import { BillPhotoLightbox } from './BillPhotoLightbox';
import { DeliveryMapPicker } from './DeliveryMapPicker';
import { SquashToggle } from './MicroInteractions';
import { ORDER_REVIEW_TYPES } from '../data/starterReviews';
import { OfferPopupLinkPage, Order, OrderStatus, Product, ProductCategory, ReelVideoItem, StoreReview, StoreSettings, WeddingQuoteRecord } from '../types';
import {
  BackgroundPushState,
  disableBackgroundPush,
  enableBackgroundPush,
  getBackgroundPushStatus,
  getBrowserNotificationState,
  playOrderAlertChime,
  readOwnerAlertPrefs,
  requestBrowserNotificationPermission,
  saveOwnerAlertPrefs,
  sendBrowserOrderNotification,
  speakOrderAlert,
  unlockOwnerAlertAudio,
} from '../lib/ownerAlerts';
import {
  DEFAULT_STORE_SETTINGS,
  SHOP_INFO,
  buildGoogleMapsPinUrl,
  calculateCartBill,
  formatCustomerStatusMessage,
  formatOrderPlainTextSlip,
  formatPaymentLabel,
  getBaseProductGstRate,
  getEffectiveStoreRules
} from '../lib/deliveryZone';
import {
  OWNER_EMAIL,
  isOwnerEmail,
  isSupabaseConfigured,
  sanitizeVideoUrl,
  saveAuthReturnPath,
  supabase,
  uploadStoreImageBlob,
  uploadStoreReelVideo
} from '../lib/supabase';
import schemaSql from '../../supabase/schema.sql?raw';
import { MAX_EXTRA_PRODUCT_PHOTOS, getProductPhotoCount } from '../lib/productMedia';

interface OwnerDashboardModalProps {
  isOpen: boolean;
  initialTab?: DashboardTab;
  onClose: () => void;
  products: Product[];
  customProductIds: string[];
  orders: Order[];
  quotes: WeddingQuoteRecord[];
  ownerEmail?: string | null;
  authChecking?: boolean;
  cloudReady?: boolean;
  isSyncingCloud?: boolean;
  cloudSyncError?: string | null;
  lastSyncedAt?: string | null;
  onRefreshCloud?: () => void;
  storeSettings?: StoreSettings;
  onUpdateStoreSettings: (patch: Partial<StoreSettings>) => Promise<{ ok: boolean; error?: string }> | void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onUpdateOrderBill?: (orderId: string, updatedOrder: Order) => void;
  onEditOrder?: (
    orderId: string,
    patch: Partial<
      Pick<Order, 'customerName' | 'customerPhone' | 'customerAddress' | 'deliverySlot' | 'orderNotes' | 'status'>
    >
  ) => void;
  onDeleteOrder?: (orderId: string) => void;
  onUpdateQuoteStatus: (quoteId: string, status: WeddingQuoteRecord['status']) => void;
  onUpdateProduct: (productId: string, patch: Partial<Product>) => Promise<{ ok: boolean; error?: string }> | void;
  onBatchUpdateProducts: (patches: Record<string, Partial<Product>>) => void;
  onAddProduct: (product: Product) => Promise<{ ok: boolean; error?: string }> | void;
  onDeleteCustomProduct: (productId: string) => void;
  onResetCatalog: () => void;
  reviews?: StoreReview[];
  onDeleteReview?: (reviewId: string) => void;
  onSaveReview?: (
    originalId: string,
    review: Omit<StoreReview, 'isStarter'>
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
  onAddReview?: (
    review: Omit<StoreReview, 'isStarter'>
  ) => Promise<{ ok: boolean; errorMessage?: string }>;
}

type DashboardTab = 'overview' | 'orders' | 'quotes' | 'catalog' | 'reviews' | 'settings';
type CatalogViewMode = 'list' | 'sheet';

interface RateDraft {
  price: string;
  mrp: string;
  gstRate: string;
  pricePending: boolean;
  inStock: boolean;
}

const CATEGORY_OPTIONS: { value: ProductCategory; label: string }[] = [
  { value: 'dry-fruits', label: 'Dry Fruits' },
  { value: 'pulses-staples', label: 'Dals & Staples' },
  { value: 'flour-grains', label: 'Atta, Rawa & Rice' },
  { value: 'oils-ghee', label: 'Oils & Ghee' },
  { value: 'spices-masalas', label: 'Spices & Masalas' },
  { value: 'pantry-snacks', label: 'Tea & Pantry' },
  { value: 'wedding-bulk', label: 'Function Essentials' }
];

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packing at Godown',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

const QUOTE_STATUSES: WeddingQuoteRecord['status'][] = [
  'Received',
  'Approved',
  'Dispatched'
];

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'Delivered':
    case 'Dispatched':
      return 'bg-emerald-50 text-emerald-900 border-emerald-200';
    case 'Out for Delivery':
    case 'Approved':
      return 'bg-sky-50 text-sky-900 border-sky-200';
    case 'Packing at Godown':
      return 'bg-amber-50 text-amber-900 border-amber-200';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    default:
      return 'bg-stone-100 text-stone-800 border-stone-200';
  }
}

function getNextStepAction(order: Order): { status: OrderStatus; label: string } | null {
  if (order.status === 'Confirmed') {
    return { status: 'Packing at Godown', label: 'Start Packing' };
  }
  if (order.status === 'Packing at Godown') {
    return {
      status: 'Out for Delivery',
      label: order.deliveryMode === 'pickup' ? 'Ready for Pickup' : 'Out for Delivery',
    };
  }
  if (order.status === 'Out for Delivery') {
    return {
      status: 'Delivered',
      label: order.deliveryMode === 'pickup' ? 'Mark Picked Up' : 'Mark Delivered',
    };
  }
  return null;
}

export const OwnerDashboardModal: React.FC<OwnerDashboardModalProps> = ({
  isOpen,
  initialTab = 'overview',
  onClose,
  products,
  customProductIds,
  orders,
  quotes,
  ownerEmail = null,
  authChecking = false,
  cloudReady = false,
  isSyncingCloud = false,
  cloudSyncError = null,
  lastSyncedAt = null,
  onRefreshCloud,
  storeSettings = DEFAULT_STORE_SETTINGS,
  onUpdateStoreSettings,
  onUpdateOrderStatus,
  onUpdateOrderBill,
  onEditOrder,
  onDeleteOrder,
  onUpdateQuoteStatus,
  onUpdateProduct,
  onBatchUpdateProducts,
  onAddProduct,
  onDeleteCustomProduct,
  onResetCatalog,
  reviews = [],
  onDeleteReview,
  onSaveReview,
  onAddReview
}) => {
  const PIN_SESSION_KEY = 'az_owner_pin_session_v1';
  const PIN_SESSION_MAX_MS = 30 * 24 * 60 * 60 * 1000;
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(PIN_SESSION_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { unlockedAt?: number };
      if (parsed?.unlockedAt && Date.now() - parsed.unlockedAt < PIN_SESSION_MAX_MS) {
        return true;
      }
      localStorage.removeItem(PIN_SESSION_KEY);
      return false;
    } catch {
      return false;
    }
  });
  const isInAppBrowser =
    typeof navigator !== 'undefined' &&
    /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|Snapchat/i.test(navigator.userAgent || '');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinFailedAttempts, setPinFailedAttempts] = useState(0);
  const [pinLockedUntil, setPinLockedUntil] = useState(0);
  const [authEmail, setAuthEmail] = useState(OWNER_EMAIL);
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [alertPrefs, setAlertPrefs] = useState(() => readOwnerAlertPrefs());
  const [notifPerm, setNotifPerm] = useState(() => getBrowserNotificationState());
  const [pushState, setPushState] = useState<BackgroundPushState>({
    supported: false,
    serverConfigured: false,
    tableReady: false,
    subscriptionCount: 0,
    subscribed: false,
    permission: 'default',
  });
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<string>('');
  const [sqlCopied, setSqlCopied] = useState(false);
  const [aiCopyTarget, setAiCopyTarget] = useState<'url' | 'script' | null>(null);
  const [testingAlerts, setTestingAlerts] = useState(false);
  const [testAlertStatus, setTestAlertStatus] = useState<{
    push?: { status: string; detail: string };
    telegram?: { status: string; detail: string };
    whatsapp?: { status: string; detail: string };
    browser?: string;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'settings') return;
    let active = true;
    getBackgroundPushStatus()
      .then((status) => {
        if (!active) return;
        setPushState(status);
        setNotifPerm(status.permission);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, activeTab]);

  const isCloudAuthMode = isSupabaseConfigured;
  const isAuthorizedOwner = isCloudAuthMode ? isOwnerEmail(ownerEmail) : pinUnlocked;

  // Orders filter & packing slip view
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedSlipOrderId, setSelectedSlipOrderId] = useState<string | null>(null);
  const [copiedSlip, setCopiedSlip] = useState(false);
  const [lightboxQuote, setLightboxQuote] = useState<WeddingQuoteRecord | null>(null);

  // Catalog filter, inline edit, and Quick Rate Sheet batch drafts
  const [catalogView, setCatalogView] = useState<CatalogViewMode>('list');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<'all' | 'pending' | ProductCategory>('all');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Product>>({});
  const [rateDrafts, setRateDrafts] = useState<Record<string, RateDraft>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  // Add new item form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRegional, setNewRegional] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('pulses-staples');
  const [newSize, setNewSize] = useState('1 kg');
  const [newUnit, setNewUnit] = useState('kg');
  const [newPrice, setNewPrice] = useState('');
  const [newMrp, setNewMrp] = useState('');
  const [newGstRate, setNewGstRate] = useState('5');
  const [newPending, setNewPending] = useState(false);
  const [newImage, setNewImage] = useState<string>('/images/hero_grocery_store.jpg');
  const [newBackImage, setNewBackImage] = useState<string>('');
  const [newGalleryImages, setNewGalleryImages] = useState<string[]>([]);
  const [newDescription, setNewDescription] = useState<string>('');
  const [newBrand, setNewBrand] = useState<string>('');
  const [newShelfLife, setNewShelfLife] = useState<string>('');
  const [newIngredients, setNewIngredients] = useState<string>('');
  const [newFormError, setNewFormError] = useState('');
  const photoTargetRef = useRef<{ productId: string | null; slot: 'front' | 'back' | 'extra' }>({
    productId: null,
    slot: 'front',
  });
  const [photoUpdatingId, setPhotoUpdatingId] = useState<string | null>(null);
  const [newPhotoBusy, setNewPhotoBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newCameraInputRef = useRef<HTMLInputElement>(null);
  const newBackGalleryInputRef = useRef<HTMLInputElement>(null);
  const newBackCameraInputRef = useRef<HTMLInputElement>(null);
  const newExtraGalleryInputRef = useRef<HTMLInputElement>(null);
  const rowGalleryInputRef = useRef<HTMLInputElement>(null);
  const rowCameraInputRef = useRef<HTMLInputElement>(null);
  const rowExtraGalleryInputRef = useRef<HTMLInputElement>(null);

  // Per-order bill adjustment state (inside Packing Slip)
  const [slipGstEnabled, setSlipGstEnabled] = useState<boolean>(true);
  const [slipDiscountType, setSlipDiscountType] = useState<'none' | 'percent' | 'flat'>('none');
  const [slipDiscountValue, setSlipDiscountValue] = useState<string>('');

  // Settings form state
  const [noticeDraft, setNoticeDraft] = useState(storeSettings.noticeBanner || '');
  const [offerEnabledDraft, setOfferEnabledDraft] = useState(Boolean(storeSettings.offerPopupEnabled));
  const [offerImageDraft, setOfferImageDraft] = useState(storeSettings.offerPopupImage || '');
  const [offerTitleDraft, setOfferTitleDraft] = useState(storeSettings.offerPopupTitle || '');
  const [offerLinkDraft, setOfferLinkDraft] = useState<OfferPopupLinkPage>(
    storeSettings.offerPopupLinkPage || 'daily'
  );
  const [offerPhotoBusy, setOfferPhotoBusy] = useState(false);
  const offerFileInputRef = useRef<HTMLInputElement>(null);
  const buildReelsDraft = (items?: ReelVideoItem[]): ReelVideoItem[] => {
    const src = Array.isArray(items) ? items : [];
    return [0, 1, 2].map((idx) => ({
      id: src[idx]?.id || `reel-${idx + 1}`,
      url: src[idx]?.url || '',
      caption: src[idx]?.caption || '',
      posterUrl: src[idx]?.posterUrl || '',
      updatedAt: src[idx]?.updatedAt || '',
    }));
  };
  const [reelsDraft, setReelsDraft] = useState<ReelVideoItem[]>(() => buildReelsDraft(storeSettings.reelVideos));
  const [reelUploadingSlot, setReelUploadingSlot] = useState<number | null>(null);
  const reelFileRefs = useRef<(HTMLInputElement | null)[]>([null, null, null]);
  const [defaultGstDraft, setDefaultGstDraft] = useState(String(storeSettings.defaultGstRate ?? 5));
  const [storeDiscountTypeDraft, setStoreDiscountTypeDraft] = useState<'none' | 'percent' | 'flat'>(
    storeSettings.discountType || 'none'
  );
  const [storeDiscountValueDraft, setStoreDiscountValueDraft] = useState(
    storeSettings.discountValue ? String(storeSettings.discountValue) : ''
  );
  const initialRules = getEffectiveStoreRules(storeSettings);
  const [minOrderDraft, setMinOrderDraft] = useState(String(initialRules.minOnlineOrder));
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [orderDraft, setOrderDraft] = useState<{
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    deliverySlot: string;
    orderNotes: string;
    status: OrderStatus;
  }>({
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    deliverySlot: '',
    orderNotes: '',
    status: 'Confirmed',
  });
  const [radiusKmDraft, setRadiusKmDraft] = useState(String(initialRules.deliveryRadiusKm));
  const [shopLatDraft, setShopLatDraft] = useState(initialRules.shopLat);
  const [shopLngDraft, setShopLngDraft] = useState(initialRules.shopLng);
  const [reviewsCountDraft, setReviewsCountDraft] = useState(String(initialRules.reviewsDisplayCount));
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [addingReview, setAddingReview] = useState(false);
  const [reviewFormBusy, setReviewFormBusy] = useState(false);
  const [reviewFormError, setReviewFormError] = useState('');
  const [reviewDraft, setReviewDraft] = useState<{
    authorName: string;
    area: string;
    rating: number;
    orderType: StoreReview['orderType'];
    comment: string;
    createdAt: string;
  }>({
    authorName: '',
    area: '',
    rating: 5,
    orderType: 'Daily Kirana',
    comment: '',
    createdAt: new Date().toISOString(),
  });
  const [currentPinDraft, setCurrentPinDraft] = useState('');
  const [newPinDraft, setNewPinDraft] = useState('');
  const [confirmPinDraft, setConfirmPinDraft] = useState('');
  const [pinChangeMsg, setPinChangeMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const activePin = storeSettings.ownerPin || DEFAULT_STORE_SETTINGS.ownerPin;

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 2400);
  };

  // KPI & Analytics
  const isTablesMissing = Boolean(
    cloudSyncError && /PGRST205|not created yet|does not exist|Could not find the table/i.test(cloudSyncError)
  );
  const isPermissionDenied = Boolean(
    cloudSyncError && /42501|permission denied/i.test(cloudSyncError)
  );
  const needsSetupSql = isTablesMissing || isPermissionDenied;

  const handleCopySetupSql = () => {
    navigator.clipboard.writeText(schemaSql).then(
      () => flashFeedback('Updated SQL copied! Paste & Run in Supabase SQL Editor'),
      () => flashFeedback('Could not copy SQL — open supabase/schema.sql in GitHub')
    );
  };

  const renderSetupBanner = () => {
    if (!isCloudAuthMode) return null;
    if (!needsSetupSql && !cloudSyncError && cloudReady) return null;
    if (needsSetupSql) {
      return (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 space-y-2.5">
          <div className="font-bold text-sm text-amber-950">
            {isPermissionDenied
              ? 'One-time permission fix needed in Supabase'
              : 'One-time Supabase setup needed to turn on live sync'}
          </div>
          <p className="leading-relaxed text-amber-900">
            {isPermissionDenied ? (
              <>
                Your tables exist, but Supabase hasn&apos;t granted read/write access yet (<code>permission denied</code>).
                Tap <strong>Copy Setup SQL</strong> below, paste &amp; click <strong>Run</strong> in <strong>Supabase Dashboard → SQL Editor</strong>, then tap <strong>Check Again</strong>.
              </>
            ) : (
              <>
                Your Supabase database tables haven&apos;t been created yet, so orders and quotes are only saved on each customer&apos;s own phone right now.
                Tap <strong>Copy Setup SQL</strong> below, open <strong>Supabase Dashboard → SQL Editor → New Query</strong>, paste it, click <strong>Run</strong>, and then tap <strong>Sync Now</strong>.
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySetupSql}
              className="px-3.5 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Setup SQL</span>
            </button>
            {onRefreshCloud && (
              <button
                type="button"
                onClick={onRefreshCloud}
                disabled={isSyncingCloud}
                className="px-3.5 py-2 rounded-lg border border-amber-400 bg-white hover:bg-amber-100 text-amber-950 font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                <span>{isSyncingCloud ? 'Checking...' : 'Check Again'}</span>
              </button>
            )}
          </div>
        </div>
      );
    }
    if (cloudSyncError) {
      return (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">Sync issue: {cloudSyncError}</span>
          {onRefreshCloud && (
            <button
              type="button"
              onClick={onRefreshCloud}
              className="font-bold underline cursor-pointer shrink-0"
            >
              Retry
            </button>
          )}
        </div>
      );
    }
    return null;
  };

  const metrics = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    let totalSales = 0;
    let todaySales = 0;
    let deliveredCount = 0;
    const statusCounts: Record<OrderStatus, number> = {
      Confirmed: 0,
      'Packing at Godown': 0,
      'Out for Delivery': 0,
      Delivered: 0,
      Cancelled: 0
    };
    const itemMap: Record<string, { name: string; qty: number; revenue: number }> = {};

    for (const o of orders) {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      if (o.status !== 'Delivered') continue;
      deliveredCount += 1;
      totalSales += o.grandTotal;
      if (o.createdAt.slice(0, 10) === todayKey) todaySales += o.grandTotal;
      for (const it of o.items) {
        const key = it.product.id;
        if (!itemMap[key]) {
          itemMap[key] = {
            name: it.product.shortName || it.product.name,
            qty: 0,
            revenue: 0
          };
        }
        itemMap[key].qty += it.quantity;
        itemMap[key].revenue += it.quantity * it.product.price;
      }
    }

    const topItems = Object.values(itemMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const pendingQuotes = quotes.filter((q) => q.status === 'Received').length;
    const pendingPriceItems = products.filter((p) => p.pricePending).length;
    const outOfStockCount = products.filter((p) => !p.inStock).length;

    return {
      totalSales,
      todaySales,
      deliveredCount,
      statusCounts,
      topItems,
      pendingQuotes,
      pendingPriceItems,
      outOfStockCount
    };
  }, [orders, quotes, products]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      if (!q) return matchStatus;
      return (
        matchStatus &&
        (o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          (o.areaLabel && o.areaLabel.toLowerCase().includes(q)) ||
          (o.pincode && o.pincode.includes(q)))
      );
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const selectedSlipOrder = useMemo(
    () => (selectedSlipOrderId ? orders.find((o) => o.id === selectedSlipOrderId) || null : null),
    [orders, selectedSlipOrderId]
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        catalogCategory === 'all'
          ? true
          : catalogCategory === 'pending'
          ? Boolean(p.pricePending)
          : p.category === catalogCategory;
      if (!q) return matchCat;
      return (
        matchCat &&
        (p.name.toLowerCase().includes(q) ||
          (p.regionalName && p.regionalName.toLowerCase().includes(q)) ||
          p.packageSize.toLowerCase().includes(q))
      );
    });
  }, [products, catalogSearch, catalogCategory]);

  const dirtyDraftCount = Object.keys(rateDrafts).length;

  if (!isOpen) return null;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (pinLockedUntil > now) {
      const waitSec = Math.ceil((pinLockedUntil - now) / 1000);
      setPinError(`Too many tries. Please wait ${waitSec}s and try again.`);
      return;
    }
    if (pinInput.trim() === activePin) {
      setPinUnlocked(true);
      try {
        localStorage.setItem(PIN_SESSION_KEY, JSON.stringify({ unlockedAt: Date.now() }));
      } catch {
        // ignore storage errors
      }
      setPinFailedAttempts(0);
      setPinLockedUntil(0);
      setNoticeDraft(storeSettings.noticeBanner || '');
      setOfferEnabledDraft(Boolean(storeSettings.offerPopupEnabled));
      setOfferImageDraft(storeSettings.offerPopupImage || '');
      setOfferTitleDraft(storeSettings.offerPopupTitle || '');
      setOfferLinkDraft(storeSettings.offerPopupLinkPage || 'daily');
      setReelsDraft(buildReelsDraft(storeSettings.reelVideos));
      setDefaultGstDraft(String(storeSettings.defaultGstRate ?? 5));
      setStoreDiscountTypeDraft(storeSettings.discountType || 'none');
      setStoreDiscountValueDraft(storeSettings.discountValue ? String(storeSettings.discountValue) : '');
      const rules = getEffectiveStoreRules(storeSettings);
      setMinOrderDraft(String(rules.minOnlineOrder));
      setRadiusKmDraft(String(rules.deliveryRadiusKm));
      setShopLatDraft(rules.shopLat);
      setShopLngDraft(rules.shopLng);
      setReviewsCountDraft(String(rules.reviewsDisplayCount));
      setPinError('');
      setPinInput('');
    } else {
      const nextAttempts = pinFailedAttempts + 1;
      if (nextAttempts >= 5) {
        setPinFailedAttempts(0);
        setPinLockedUntil(now + 30_000);
        setPinError('Too many wrong attempts. Locked for 30 seconds.');
      } else {
        setPinFailedAttempts(nextAttempts);
        setPinError(`Incorrect PIN (${5 - nextAttempts} tries left).`);
      }
      setPinInput('');
    }
  };

  const handleSupabaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    const trimmedEmail = authEmail.trim().toLowerCase();
    if (!trimmedEmail || !authPassword) {
      setAuthError('Enter both owner email and password.');
      return;
    }
    if (!isOwnerEmail(trimmedEmail)) {
      setAuthError(`Only the authorized store owner account (${OWNER_EMAIL}) can access this dashboard.`);
      return;
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: authPassword
      });
      if (error) {
        const msg = error.message || '';
        if (/confirm/i.test(msg)) {
          setAuthError('Please confirm your email link in Gmail (or tap "Continue with Google" below) to unlock the dashboard.');
        } else {
          setAuthError(msg || 'Sign in failed. Check your email and password.');
        }
      } else {
        setNoticeDraft(storeSettings.noticeBanner || '');
        setOfferEnabledDraft(Boolean(storeSettings.offerPopupEnabled));
        setOfferImageDraft(storeSettings.offerPopupImage || '');
        setOfferTitleDraft(storeSettings.offerPopupTitle || '');
        setOfferLinkDraft(storeSettings.offerPopupLinkPage || 'daily');
        setReelsDraft(buildReelsDraft(storeSettings.reelVideos));
        setDefaultGstDraft(String(storeSettings.defaultGstRate ?? 5));
        setStoreDiscountTypeDraft(storeSettings.discountType || 'none');
        setStoreDiscountValueDraft(storeSettings.discountValue ? String(storeSettings.discountValue) : '');
        const rules = getEffectiveStoreRules(storeSettings);
        setMinOrderDraft(String(rules.minOnlineOrder));
        setRadiusKmDraft(String(rules.deliveryRadiusKm));
        setShopLatDraft(rules.shopLat);
        setShopLngDraft(rules.shopLng);
        setReviewsCountDraft(String(rules.reviewsDisplayCount));
        setAuthPassword('');
        setAuthError('');
      }
    } catch {
      setAuthError('Could not reach sign-in service. Check your internet connection.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOwnerGoogleSignIn = async () => {
    if (!supabase) return;
    setAuthError('');
    setAuthLoading(true);
    saveAuthReturnPath(`/owner${activeTab && activeTab !== 'overview' ? `?tab=${activeTab}` : ''}`);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) {
        setAuthError(error.message || 'Could not start Google Sign-In.');
        setAuthLoading(false);
      }
    } catch {
      setAuthError('Could not reach Google Sign-In right now.');
      setAuthLoading(false);
    }
  };

  const handleCopyStatusUpdate = async (order: Order) => {
    const text = formatCustomerStatusMessage(order);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      flashFeedback(`Copied update for ${order.customerName} — paste in WhatsApp`);
    } catch {
      flashFeedback('Copy unavailable on this browser');
    }
  };

  const handleSignOut = async () => {
    if (isCloudAuthMode && supabase) {
      await supabase.auth.signOut();
    } else {
      setPinUnlocked(false);
    }
    try {
      localStorage.removeItem(PIN_SESSION_KEY);
    } catch {
      // ignore
    }
    setSelectedSlipOrderId(null);
  };

  const handleCopySlip = async (order: Order) => {
    const text = formatOrderPlainTextSlip(order);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedSlip(true);
      flashFeedback('Packing slip copied');
      window.setTimeout(() => setCopiedSlip(false), 1800);
    } catch {
      flashFeedback('Copy unavailable on this browser');
    }
  };

  const startEdit = (product: Product) => {
    setEditingProductId(product.id);
    setEditDraft({
      name: product.name,
      regionalName: product.regionalName || '',
      packageSize: product.packageSize,
      price: product.price,
      mrp: product.mrp,
      gstRate: getBaseProductGstRate(product, storeSettings.defaultGstRate),
      pricePending: Boolean(product.pricePending),
      inStock: product.inStock,
      image: product.image,
      backImage: product.backImage || '',
      galleryImages: Array.isArray(product.galleryImages) ? [...product.galleryImages] : [],
      description: product.description || '',
      brand: product.brand || '',
      shelfLife: product.shelfLife || '',
      ingredients: product.ingredients || ''
    });
  };

  const saveEdit = async (productId: string) => {
    const numericPrice = Number(editDraft.price ?? 0);
    const numericMrp = Number(editDraft.mrp ?? numericPrice);
    const numericGst = Number(editDraft.gstRate);
    const isPending = Boolean(editDraft.pricePending || numericPrice <= 0);
    const cleanExtras = Array.isArray(editDraft.galleryImages)
      ? editDraft.galleryImages.map((u) => u.trim()).filter(Boolean).slice(0, MAX_EXTRA_PRODUCT_PHOTOS)
      : [];
    const res = await onUpdateProduct(productId, {
      name: (editDraft.name || '').trim() || undefined,
      regionalName: (editDraft.regionalName || '').trim() || undefined,
      packageSize: (editDraft.packageSize || '').trim() || undefined,
      price: isPending ? 0 : Math.max(0, Math.round(numericPrice)),
      mrp: isPending ? 0 : Math.max(Math.round(numericPrice), Math.round(numericMrp)),
      gstRate: !Number.isNaN(numericGst) && numericGst >= 0 ? Math.min(28, numericGst) : undefined,
      pricePending: isPending || undefined,
      inStock: editDraft.inStock ?? true,
      image: editDraft.image || undefined,
      backImage: (editDraft.backImage || '').trim(),
      galleryImages: cleanExtras,
      description: (editDraft.description || '').trim(),
      brand: (editDraft.brand || '').trim(),
      shelfLife: (editDraft.shelfLife || '').trim(),
      ingredients: (editDraft.ingredients || '').trim()
    });
    if (res && !res.ok) {
      flashFeedback(res.error || 'Could not save changes to cloud');
      return;
    }
    setEditingProductId(null);
    setEditDraft({});
    flashFeedback('Saved live on storefront');
  };

  const updateRateDraftField = (product: Product, patch: Partial<RateDraft>) => {
    setRateDrafts((prev) => {
      const current: RateDraft = prev[product.id] || {
        price: product.price > 0 ? String(product.price) : '',
        mrp: product.mrp > 0 ? String(product.mrp) : '',
        gstRate: String(getBaseProductGstRate(product, storeSettings.defaultGstRate)),
        pricePending: Boolean(product.pricePending),
        inStock: product.inStock
      };
      return {
        ...prev,
        [product.id]: { ...current, ...patch }
      };
    });
  };

  const handleSaveBatchRates = () => {
    const patches: Record<string, Partial<Product>> = {};
    for (const [id, draft] of Object.entries(rateDrafts)) {
      const parsedPrice = Number(draft.price);
      const isPending = draft.pricePending || !draft.price.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0;
      const cleanPrice = isPending ? 0 : Math.round(parsedPrice);
      const parsedMrp = Number(draft.mrp);
      const cleanMrp = isPending
        ? 0
        : Number.isNaN(parsedMrp) || parsedMrp < cleanPrice
        ? cleanPrice
        : Math.round(parsedMrp);
      const parsedGst = Number(draft.gstRate);
      const cleanGst =
        draft.gstRate.trim() !== '' && !Number.isNaN(parsedGst) && parsedGst >= 0
          ? Math.min(28, parsedGst)
          : undefined;
      patches[id] = {
        price: cleanPrice,
        mrp: cleanMrp,
        gstRate: cleanGst,
        pricePending: isPending || undefined,
        inStock: draft.inStock
      };
    }
    const count = Object.keys(patches).length;
    if (count === 0) return;
    onBatchUpdateProducts(patches);
    setRateDrafts({});
    flashFeedback(`Saved ${count} rate update${count === 1 ? '' : 's'}`);
  };

  const compressProductPhotoToBlob = (
    file: File,
    maxDimension = 900,
    quality = 0.82
  ): Promise<{ blob: Blob; dataUrl: string }> => {
    return new Promise((resolve, reject) => {
      const looksLikeImage =
        (file.type && file.type.startsWith('image/')) ||
        /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name || '');
      if (!looksLikeImage) {
        reject(new Error('Please choose a JPG, PNG, or WebP photo.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the selected photo.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Could not load this photo format. Try JPG, PNG, or WebP.'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            const ratio = Math.min(maxDimension / width, maxDimension / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Image processing is unavailable in this browser.'));
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', Math.min(quality, 0.74));
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('Could not compress this photo.'));
                return;
              }
              resolve({ blob, dataUrl });
            },
            'image/jpeg',
            quality
          );
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  // Prefer fast Supabase Storage CDN URL; fall back cleanly to compact base64 if bucket not created yet
  const uploadAndResolvePhoto = async (
    file: File,
    folder: 'products' | 'offers',
    nameHint: string,
    maxDimension = 900,
    quality = 0.82
  ): Promise<string> => {
    const { blob, dataUrl } = await compressProductPhotoToBlob(file, maxDimension, quality);
    if (isCloudAuthMode && supabase && isOwnerEmail(ownerEmail)) {
      const uploaded = await uploadStoreImageBlob(blob, folder, nameHint);
      if (uploaded.url) return uploaded.url;
      // Only fall back to compact inline JPEG when Storage bucket isn't created yet
      if (!uploaded.bucketMissing) {
        console.warn('Storage upload failed, falling back to compact JPEG:', uploaded.errorMessage);
      }
      const fallback = await compressProductPhotoToBlob(file, folder === 'offers' ? 920 : 560, 0.7);
      return fallback.dataUrl;
    }
    return dataUrl;
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>, slot: 'front' | 'back' = 'front') => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setNewPhotoBusy(true);
    setNewFormError('');
    try {
      const uploadedList: string[] = [];
      const limit = slot === 'front' ? 2 + MAX_EXTRA_PRODUCT_PHOTOS : 1 + MAX_EXTRA_PRODUCT_PHOTOS;
      const hint = newName.trim() || 'new-item';
      for (const file of files.slice(0, limit)) {
        uploadedList.push(await uploadAndResolvePhoto(file, 'products', hint));
      }
      if (slot === 'back') {
        const [back, ...extras] = uploadedList;
        setNewBackImage(back);
        if (extras.length > 0) {
          setNewGalleryImages((prev) => [...prev, ...extras].slice(0, MAX_EXTRA_PRODUCT_PHOTOS));
          flashFeedback(`Back photo + ${extras.length} extra photo${extras.length === 1 ? '' : 's'} ready`);
        } else {
          flashFeedback('Back photo ready — tap Save to Store');
        }
      } else {
        const [front, back, ...extras] = uploadedList;
        setNewImage(front);
        if (back) setNewBackImage(back);
        if (extras.length > 0) {
          setNewGalleryImages((prev) => [...prev, ...extras].slice(0, MAX_EXTRA_PRODUCT_PHOTOS));
        }
        flashFeedback(
          back
            ? extras.length > 0
              ? `Front + Back + ${extras.length} extra photo${extras.length === 1 ? '' : 's'} ready (FSSAI stays last)`
              : 'Front + Back photos ready (FSSAI stays last)'
            : 'Front photo ready — tap Save to Store'
        );
      }
    } catch (err) {
      setNewFormError(err instanceof Error ? err.message : 'Could not process photo.');
    } finally {
      setNewPhotoBusy(false);
    }
  };

  const handleNewExtraImagesPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const remaining = Math.max(0, MAX_EXTRA_PRODUCT_PHOTOS - newGalleryImages.length);
    if (remaining === 0) {
      setNewFormError(`Maximum ${MAX_EXTRA_PRODUCT_PHOTOS} extra photos per product.`);
      return;
    }
    setNewPhotoBusy(true);
    setNewFormError('');
    try {
      const uploadedList: string[] = [];
      const hint = newName.trim() || 'extra';
      for (const file of files.slice(0, remaining)) {
        uploadedList.push(await uploadAndResolvePhoto(file, 'products', hint));
      }
      setNewGalleryImages((prev) => [...prev, ...uploadedList].slice(0, MAX_EXTRA_PRODUCT_PHOTOS));
      flashFeedback(`Added ${uploadedList.length} extra photo${uploadedList.length === 1 ? '' : 's'}`);
    } catch (err) {
      setNewFormError(err instanceof Error ? err.message : 'Could not process selected photos.');
    } finally {
      setNewPhotoBusy(false);
    }
  };

  const triggerProductPhotoPicker = (
    productId: string,
    source: 'camera' | 'gallery',
    slot: 'front' | 'back' | 'extra' = 'front'
  ) => {
    photoTargetRef.current = { productId, slot };
    if (slot === 'extra' && source === 'gallery') {
      rowExtraGalleryInputRef.current?.click();
    } else if (source === 'camera') {
      rowCameraInputRef.current?.click();
    } else {
      rowGalleryInputRef.current?.click();
    }
  };

  const handleRowPhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const { productId: targetId, slot } = photoTargetRef.current;
    if (files.length === 0 || !targetId) return;

    const targetProduct = products.find((p) => p.id === targetId);
    const targetName = targetProduct?.shortName || 'product';
    setPhotoUpdatingId(targetId);
    try {
      if (slot === 'extra') {
        const existingExtras =
          editingProductId === targetId && Array.isArray(editDraft.galleryImages)
            ? editDraft.galleryImages
            : Array.isArray(targetProduct?.galleryImages)
            ? targetProduct.galleryImages
            : [];
        const remaining = Math.max(0, MAX_EXTRA_PRODUCT_PHOTOS - existingExtras.length);
        if (remaining === 0) {
          flashFeedback(`Maximum ${MAX_EXTRA_PRODUCT_PHOTOS} extra photos allowed`);
          return;
        }
        const added: string[] = [];
        for (const file of files.slice(0, remaining)) {
          added.push(await uploadAndResolvePhoto(file, 'products', `${targetId}-extra`));
        }
        const updatedExtras = [...existingExtras, ...added].slice(0, MAX_EXTRA_PRODUCT_PHOTOS);
        const res = await onUpdateProduct(targetId, { galleryImages: updatedExtras });
        if (editingProductId === targetId) {
          setEditDraft((prev) => ({ ...prev, galleryImages: updatedExtras }));
        }
        flashFeedback(
          res && !res.ok
            ? res.error || 'Could not save extra photos'
            : `Added ${added.length} photo${added.length === 1 ? '' : 's'} live for ${targetName}`
        );
      } else {
        const existingExtras =
          editingProductId === targetId && Array.isArray(editDraft.galleryImages)
            ? editDraft.galleryImages
            : Array.isArray(targetProduct?.galleryImages)
            ? targetProduct.galleryImages
            : [];
        const maxFiles = slot === 'front' ? 2 + MAX_EXTRA_PRODUCT_PHOTOS : 1 + MAX_EXTRA_PRODUCT_PHOTOS;
        const uploadedList: string[] = [];
        for (const file of files.slice(0, maxFiles)) {
          uploadedList.push(await uploadAndResolvePhoto(file, 'products', `${targetId}-${slot}`));
        }

        if (slot === 'back') {
          const [back, ...extras] = uploadedList;
          const patch: Partial<Product> = { backImage: back };
          if (extras.length > 0) {
            patch.galleryImages = [...existingExtras, ...extras].slice(0, MAX_EXTRA_PRODUCT_PHOTOS);
          }
          const res = await onUpdateProduct(targetId, patch);
          if (editingProductId === targetId) {
            setEditDraft((prev) => ({ ...prev, ...patch }));
          }
          flashFeedback(
            res && !res.ok
              ? res.error || 'Could not save back photo'
              : extras.length > 0
                ? `Back + ${extras.length} extra photo${extras.length === 1 ? '' : 's'} saved live for ${targetName}`
                : `Back photo saved live for ${targetName}`
          );
        } else {
          const [front, back, ...extras] = uploadedList;
          const patch: Partial<Product> = { image: front };
          if (back) patch.backImage = back;
          if (extras.length > 0) {
            patch.galleryImages = [...existingExtras, ...extras].slice(0, MAX_EXTRA_PRODUCT_PHOTOS);
          }
          const res = await onUpdateProduct(targetId, patch);
          if (editingProductId === targetId) {
            setEditDraft((prev) => ({ ...prev, ...patch }));
          }
          flashFeedback(
            res && !res.ok
              ? res.error || 'Could not save front photo'
              : back
                ? extras.length > 0
                  ? `Front + Back + ${extras.length} extra saved live for ${targetName}`
                  : `Front + Back photos saved live for ${targetName}`
                : `Front photo saved live for ${targetName}`
          );
        }
      }
    } catch (err) {
      flashFeedback(err instanceof Error ? err.message : 'Could not update photo');
    } finally {
      setPhotoUpdatingId(null);
      photoTargetRef.current = { productId: null, slot: 'front' };
    }
  };

  const handleRemoveEditBackPhoto = (productId: string) => {
    setEditDraft((prev) => ({ ...prev, backImage: '' }));
    void onUpdateProduct(productId, { backImage: '' });
    flashFeedback('Back photo removed');
  };

  const handleRemoveEditExtraPhoto = (productId: string, idx: number) => {
    const current = Array.isArray(editDraft.galleryImages) ? editDraft.galleryImages : [];
    const next = current.filter((_, i) => i !== idx);
    setEditDraft((prev) => ({ ...prev, galleryImages: next }));
    void onUpdateProduct(productId, { galleryImages: next });
    flashFeedback('Extra photo removed');
  };

  const handlePromoteExtraToFront = (productId: string, idx: number) => {
    const current = Array.isArray(editDraft.galleryImages) ? editDraft.galleryImages : [];
    const promoted = current[idx];
    if (!promoted) return;
    const previousFront = editDraft.image || products.find((p) => p.id === productId)?.image || '';
    const nextExtras = current.filter((_, i) => i !== idx);
    if (previousFront && previousFront !== promoted) {
      nextExtras.unshift(previousFront);
    }
    const capped = nextExtras.slice(0, MAX_EXTRA_PRODUCT_PHOTOS);
    setEditDraft((prev) => ({ ...prev, image: promoted, galleryImages: capped }));
    void onUpdateProduct(productId, { image: promoted, galleryImages: capped });
    flashFeedback('Updated front photo');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setNewFormError('Please enter an item name.');
      return;
    }
    const priceNum = Number(newPrice);
    if (!newPending && (!newPrice || Number.isNaN(priceNum) || priceNum <= 0)) {
      setNewFormError('Enter a valid price or tick "Rate on request".');
      return;
    }
    const mrpNum = newMrp ? Math.max(priceNum, Number(newMrp)) : priceNum;
    const parsedNewGst = Number(newGstRate);
    const trimmedDesc = newDescription.trim();
    const newItem: Product = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      shortName: trimmedName,
      regionalName: newRegional.trim() || undefined,
      category: newCategory,
      packageSize: newSize.trim() || '1 pack',
      unit: newUnit.trim() || 'pack',
      price: newPending ? 0 : Math.round(priceNum),
      mrp: newPending ? 0 : Math.round(mrpNum),
      gstRate: !Number.isNaN(parsedNewGst) && parsedNewGst >= 0 ? Math.min(28, parsedNewGst) : undefined,
      pricePending: newPending || undefined,
      rating: 4.8,
      reviewCount: 1,
      inStock: true,
      isBulk: newCategory === 'wedding-bulk',
      image: newImage,
      backImage: newBackImage || undefined,
      galleryImages: newGalleryImages.length > 0 ? newGalleryImages : undefined,
      description:
        trimmedDesc ||
        `${trimmedName} (${newSize.trim() || '1 pack'}). Quality-checked stock supplied directly by Aziz&co., Hyderabad.`,
      brand: newBrand.trim() || undefined,
      shelfLife: newShelfLife.trim() || undefined,
      ingredients: newIngredients.trim() || undefined,
      origin: newBrand.trim() || 'Aziz&co. Direct Stock'
    };
    const res = await onAddProduct(newItem);
    if (res && !res.ok) {
      setNewFormError(res.error || 'Could not save new item to cloud.');
      return;
    }
    setNewName('');
    setNewRegional('');
    setNewSize('1 kg');
    setNewUnit('kg');
    setNewPrice('');
    setNewMrp('');
    setNewGstRate('5');
    setNewPending(false);
    setNewImage('/images/hero_grocery_store.jpg');
    setNewBackImage('');
    setNewGalleryImages([]);
    setNewDescription('');
    setNewBrand('');
    setNewShelfLife('');
    setNewIngredients('');
    setNewFormError('');
    setShowAddForm(false);
    flashFeedback(`Added "${trimmedName}" live to store`);
  };

  const openPackingSlip = (order: Order) => {
    setSelectedSlipOrderId(order.id);
    setSlipGstEnabled(order.gstEnabled ?? true);
    setSlipDiscountType(order.discountType ?? 'none');
    setSlipDiscountValue(order.discountValue ? String(order.discountValue) : '');
  };

  const handleApplySlipBilling = (order: Order) => {
    if (!onUpdateOrderBill) return;
    const numericVal = Math.max(0, Number(slipDiscountValue) || 0);
    const bill = calculateCartBill(order.items, storeSettings, {
      gstEnabled: slipGstEnabled,
      defaultGstRate: order.gstBreakdown?.gstRate ?? storeSettings.defaultGstRate ?? 5,
      discount: {
        discountType: slipDiscountType,
        discountValue: numericVal,
      },
    });
    const updatedOrder: Order = {
      ...order,
      gstEnabled: bill.gstEnabled,
      gstAmount: bill.gstAmount,
      gstBreakdown: {
        zeroRatedSubtotal: bill.zeroRatedSubtotal,
        taxableSubtotal: bill.taxableSubtotal,
        gstRate: bill.defaultGstRate,
      },
      discountType: bill.discountType,
      discountValue: bill.discountValue,
      discountAmount: bill.discountAmount,
      discountLabel: bill.discountLabel,
      grandTotal: bill.grandTotal,
    };
    onUpdateOrderBill(order.id, updatedOrder);
    flashFeedback('GST & discount updated on bill');
  };

  const handleSaveGstDiscountSettings = () => {
    const parsedGst = Number(defaultGstDraft);
    const cleanGst = !Number.isNaN(parsedGst) && parsedGst >= 0 ? Math.min(28, parsedGst) : 5;
    const parsedDisc = Math.max(0, Number(storeDiscountValueDraft) || 0);
    const cleanDisc = storeDiscountTypeDraft === 'percent' ? Math.min(100, parsedDisc) : parsedDisc;
    onUpdateStoreSettings({
      defaultGstRate: cleanGst,
      discountType: storeDiscountTypeDraft,
      discountValue: storeDiscountTypeDraft === 'none' ? 0 : cleanDisc,
      updatedAt: new Date().toISOString(),
    });
    setDefaultGstDraft(String(cleanGst));
    setStoreDiscountValueDraft(storeDiscountTypeDraft === 'none' ? '' : String(cleanDisc));
    flashFeedback('GST & discount settings saved');
  };

  const handleSaveNotice = () => {
    onUpdateStoreSettings({
      noticeBanner: noticeDraft.trim(),
      updatedAt: new Date().toISOString()
    });
    flashFeedback(noticeDraft.trim() ? 'Shop notice updated' : 'Shop notice cleared');
  };

  const handleOfferPosterPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setOfferPhotoBusy(true);
    try {
      const uploadedUrl = await uploadAndResolvePhoto(file, 'offers', 'offer-popup', 1080, 0.82);
      setOfferImageDraft(uploadedUrl);
      setOfferEnabledDraft(true);
      flashFeedback('Offer poster uploaded — tap Save Offer Popup to publish');
    } catch (err) {
      flashFeedback(err instanceof Error ? err.message : 'Could not load poster photo');
    } finally {
      setOfferPhotoBusy(false);
    }
  };

  const handleSaveOfferPopup = async () => {
    const nowIso = new Date().toISOString();
    const res = await onUpdateStoreSettings({
      offerPopupEnabled: Boolean(offerEnabledDraft && offerImageDraft.trim()),
      offerPopupImage: offerImageDraft.trim(),
      offerPopupTitle: offerTitleDraft.trim(),
      offerPopupLinkPage: offerLinkDraft,
      offerPopupUpdatedAt: nowIso,
      updatedAt: nowIso,
    });
    if (res && !res.ok) {
      flashFeedback(res.error || 'Could not publish offer popup');
      return;
    }
    flashFeedback(
      offerEnabledDraft && offerImageDraft.trim()
        ? 'Offer popup published live for visitors'
        : 'Offer popup saved (currently hidden)'
    );
  };

  const handleRemoveOfferPoster = () => {
    const nowIso = new Date().toISOString();
    setOfferImageDraft('');
    setOfferTitleDraft('');
    setOfferEnabledDraft(false);
    onUpdateStoreSettings({
      offerPopupEnabled: false,
      offerPopupImage: '',
      offerPopupTitle: '',
      offerPopupUpdatedAt: nowIso,
      updatedAt: nowIso,
    });
    flashFeedback('Offer popup removed');
  };

  const handleReelFilePick = async (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReelUploadingSlot(slotIndex);
    try {
      const res = await uploadStoreReelVideo(file, slotIndex);
      if (res.errorMessage || !res.url) {
        flashFeedback(res.errorMessage || 'Could not upload video');
        return;
      }
      const nowIso = new Date().toISOString();
      setReelsDraft((prev) =>
        prev.map((item, idx) =>
          idx === slotIndex ? { ...item, url: res.url || '', updatedAt: nowIso } : item
        )
      );
      flashFeedback(`Reel ${slotIndex + 1} uploaded — tap Save Reel Videos to publish`);
    } finally {
      setReelUploadingSlot(null);
    }
  };

  const handleSaveReels = async () => {
    const nowIso = new Date().toISOString();
    const cleaned: ReelVideoItem[] = reelsDraft
      .map((item, idx) => ({
        id: item.id || `reel-${idx + 1}`,
        url: sanitizeVideoUrl(item.url),
        caption: (item.caption || '').trim().slice(0, 80),
        posterUrl: item.posterUrl || '',
        updatedAt: item.updatedAt || nowIso,
      }))
      .filter((item) => Boolean(item.url))
      .slice(0, 3);

    const res = await onUpdateStoreSettings({
      reelVideos: cleaned,
      updatedAt: nowIso,
    });
    if (res && !res.ok) {
      flashFeedback(res.error || 'Could not publish reel videos');
      return;
    }
    flashFeedback(
      cleaned.length > 0
        ? `Published ${cleaned.length} reel video${cleaned.length === 1 ? '' : 's'} on Home page`
        : 'Reels section hidden (no videos uploaded)'
    );
  };

  const handleClearReelSlot = (slotIndex: number) => {
    setReelsDraft((prev) =>
      prev.map((item, idx) =>
        idx === slotIndex ? { ...item, url: '', caption: '', posterUrl: '', updatedAt: '' } : item
      )
    );
  };

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPinDraft.trim() !== activePin) {
      setPinChangeMsg({ type: 'err', text: 'Current PIN is incorrect.' });
      return;
    }
    if (!/^\d{4,8}$/.test(newPinDraft.trim())) {
      setPinChangeMsg({ type: 'err', text: 'New PIN must be 4 to 8 digits.' });
      return;
    }
    if (newPinDraft.trim() !== confirmPinDraft.trim()) {
      setPinChangeMsg({ type: 'err', text: 'New PIN and confirmation do not match.' });
      return;
    }
    onUpdateStoreSettings({
      ownerPin: newPinDraft.trim(),
      updatedAt: new Date().toISOString()
    });
    setCurrentPinDraft('');
    setNewPinDraft('');
    setConfirmPinDraft('');
    setPinChangeMsg({ type: 'ok', text: 'Owner PIN updated successfully.' });
    flashFeedback('Owner PIN updated');
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF9F5] flex flex-col">
      <div className="w-full flex-1 flex flex-col">
        {/* Top Bar (sticky full-page header) */}
        <div className="no-print sticky top-0 z-30 bg-[#05231A] text-white border-b border-white/10 shadow-sm shrink-0">
          <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 sm:px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-[#F5E1B5] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                aria-label="Back to store"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Back to Store</span>
              </button>
              <div className="min-w-0">
                <h1 className="font-serif text-lg sm:text-xl font-bold text-[#F5E1B5] leading-tight truncate">
                  Aziz&amp;co. Owner Dashboard
                </h1>
                <p className="text-[11px] text-emerald-100/75 truncate hidden sm:block">
                  Orders, packing slips, daily rate sheet &amp; shop controls
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isAuthorizedOwner && isCloudAuthMode && onRefreshCloud && (
                <button
                  type="button"
                  onClick={() => {
                    onRefreshCloud();
                    flashFeedback('Syncing latest orders...');
                  }}
                  disabled={isSyncingCloud}
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-60 text-xs font-semibold text-emerald-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                  title="Refresh orders and quotes"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{isSyncingCloud ? 'Syncing' : 'Sync Now'}</span>
                </button>
              )}
              {isAuthorizedOwner && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-emerald-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  {isCloudAuthMode ? <LogOut className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isCloudAuthMode ? 'Sign Out' : 'Lock'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Auth / PIN Lock Screen */}
        {!isAuthorizedOwner ? (
          isCloudAuthMode && authChecking ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="w-full max-w-sm bg-white rounded-2xl border border-stone-200 shadow-lg p-8 text-center space-y-3">
                <Loader2 className="w-7 h-7 animate-spin text-[#06281E] mx-auto" />
                <div className="font-serif text-lg font-bold text-stone-900">Restoring your login…</div>
                <p className="text-xs text-stone-500">Checking your saved owner session on this device.</p>
              </div>
            </div>
          ) : isCloudAuthMode ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <form
                onSubmit={handleSupabaseLogin}
                className="w-full max-w-sm bg-white rounded-2xl border border-stone-200 shadow-lg p-6 sm:p-8 space-y-4"
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-[#EBF3EE] flex items-center justify-center text-[#06281E]">
                  <Lock className="w-6 h-6" />
                </div>
                {isInAppBrowser && (
                  <p className="text-[11px] leading-snug text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 font-medium">
                    You are inside an app browser (WhatsApp / Instagram), which clears logins when closed. Tap <strong>⋮ → Open in Chrome / Safari</strong> to stay signed in.
                  </p>
                )}
                <div className="space-y-1 text-center">
                  <h3 className="font-serif text-xl font-bold text-stone-900">Owner Sign In</h3>
                  <p className="text-xs text-stone-500">
                    Sign in with your store owner account to view live orders, print bills, and update prices across all phones.
                  </p>
                </div>

                {authError && (
                  <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 font-medium">
                    {authError}
                  </p>
                )}

                <div className="space-y-3 text-xs">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-stone-700">Owner Email</span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={authEmail}
                      onChange={(e) => {
                        setAuthEmail(e.target.value);
                        setAuthError('');
                      }}
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="font-semibold text-stone-700">Password</span>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      autoFocus
                      value={authPassword}
                      onChange={(e) => {
                        setAuthPassword(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Enter your password"
                      className="w-full px-3 py-2.5 bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-sm font-bold transition-colors cursor-pointer"
                >
                  {authLoading ? 'Signing in...' : 'Sign In with Email'}
                </button>

                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-stone-200" />
                  <span className="text-[11px] text-stone-400 font-medium">or</span>
                  <div className="h-px flex-1 bg-stone-200" />
                </div>

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={handleOwnerGoogleSignIn}
                  className="w-full py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-60 text-stone-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <p className="text-[11px] text-stone-500 text-center leading-relaxed">
                  Only <span className="font-mono text-stone-700">{OWNER_EMAIL}</span> can unlock the store dashboard.
                </p>
              </form>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6">
              <form
                onSubmit={handleUnlock}
                className="w-full max-w-sm bg-white rounded-2xl border border-stone-200 shadow-lg p-6 sm:p-8 space-y-5 text-center"
              >
                <div className="w-12 h-12 mx-auto rounded-full bg-[#EBF3EE] flex items-center justify-center text-[#06281E]">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif text-xl font-bold text-stone-900">Store Owner Access</h3>
                  <p className="text-xs text-stone-500">
                    Enter your owner PIN to manage orders, print bills, and edit store rates.
                  </p>
                </div>
                <div className="space-y-2 text-left">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setPinError('');
                    }}
                    placeholder="Enter PIN"
                    autoFocus
                    className="w-full px-4 py-3 text-center text-lg font-mono tracking-[0.4em] bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                  />
                  {pinError && <p className="text-xs text-red-600 text-center font-medium">{pinError}</p>}
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold transition-colors cursor-pointer"
                >
                  Unlock Dashboard
                </button>
                <p className="text-[11px] text-stone-400">
                  Change your PIN inside Settings for extra security.
                </p>
              </form>
            </div>
          )
        ) : (
          <>
            {/* Navigation Tabs with Tab Pill Glide */}
            <div className="no-print sticky top-[61px] sm:top-[69px] z-20 bg-white border-b-2 border-stone-200 shrink-0 shadow-[0_1px_0_rgba(0,0,0,0.03)]">
              <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1 py-1.5">
                  {(
                    [
                      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                      { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
                      { id: 'quotes', label: `Quotes (${quotes.length})`, icon: FileText },
                      { id: 'catalog', label: `Rates (${products.length})`, icon: Package },
                      { id: 'reviews', label: `Reviews (${reviews.length})`, icon: Star },
                      { id: 'settings', label: 'Alerts & Settings', icon: Settings }
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          if (tab.id !== 'orders') setSelectedSlipOrderId(null);
                        }}
                        className={`relative px-3.5 sm:px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'text-[#06281E]'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="owner-active-tab-pill"
                            transition={{
                              type: 'spring',
                              stiffness: 460,
                              damping: 34,
                              mass: 0.8,
                            }}
                            className="absolute inset-0 rounded-xl bg-[#EBF3EE] border border-[#06281E]/15 shadow-2xs"
                          />
                        )}
                        <Icon className="relative z-10 w-4 h-4 shrink-0" />
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <div className="hidden sm:inline-flex items-center gap-1.5 text-emerald-800 text-sm font-bold shrink-0">
                    <Check className="w-4 h-4" />
                    <span>{feedback}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Tab Content (full-page scroll, comfortable max width) */}
            <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 pb-16 space-y-5">
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  {renderSetupBanner()}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 sm:p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-stone-600">
                        <span>Delivered Sales</span>
                        <IndianRupee className="w-4 h-4 text-[#06281E] shrink-0" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-[#06281E] tabular-nums">
                        ₹{metrics.totalSales.toLocaleString('en-IN')}
                      </div>
                      <div className="text-xs text-emerald-800 font-semibold tabular-nums">
                        Today: ₹{metrics.todaySales.toLocaleString('en-IN')} · delivered only
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 sm:p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-stone-600">
                        <span>Total Orders</span>
                        <ShoppingBag className="w-4 h-4 text-[#9A6533] shrink-0" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-stone-900 tabular-nums">
                        {orders.length}
                      </div>
                      <div className="text-xs text-stone-600 font-medium tabular-nums">
                        {metrics.deliveredCount} delivered · {metrics.statusCounts.Cancelled} cancelled
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 sm:p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-stone-600">
                        <span>Event Quotes</span>
                        <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-stone-900 tabular-nums">
                        {quotes.length}
                      </div>
                      <div className="text-xs text-amber-800 font-semibold tabular-nums">
                        {metrics.pendingQuotes} awaiting reply
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 sm:p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-stone-600">
                        <span>Store Catalog</span>
                        <Package className="w-4 h-4 text-emerald-800 shrink-0" />
                      </div>
                      <div className="text-2xl sm:text-3xl font-bold font-mono text-stone-900 tabular-nums">
                        {products.length}
                      </div>
                      <div className="text-xs text-stone-600 font-medium tabular-nums">
                        {metrics.pendingPriceItems} rate pending · {metrics.outOfStockCount} out
                      </div>
                    </div>
                  </div>

                  {/* Store Status Strip */}
                  {(storeSettings.onlineOrderingPaused || storeSettings.sameDayPaused || storeSettings.noticeBanner) && (
                    <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-950">
                      <div className="space-y-0.5">
                        <div className="font-bold">
                          {[
                            storeSettings.onlineOrderingPaused && 'Online ordering paused',
                            storeSettings.sameDayPaused && 'Same-day delivery paused',
                            storeSettings.noticeBanner && `Notice: "${storeSettings.noticeBanner}"`
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="px-4 py-2 rounded-xl bg-amber-900 hover:bg-amber-950 text-white text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer self-start sm:self-auto"
                      >
                        Edit in Settings
                      </button>
                    </div>
                  )}

                  {/* Order Pipeline + Top Sellers */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 sm:p-5 space-y-3.5">
                      <h3 className="font-serif text-lg font-bold text-stone-900">
                        Order Pipeline
                      </h3>
                      <div className="space-y-3">
                        {ORDER_STATUSES.map((st) => {
                          const count = metrics.statusCounts[st] || 0;
                          const pct = orders.length ? Math.round((count / orders.length) * 100) : 0;
                          return (
                            <div key={st} className="space-y-1.5">
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-semibold text-stone-800">{st}</span>
                                <span className="font-mono font-bold text-stone-900 tabular-nums">{count}</span>
                              </div>
                              <progress
                                value={pct}
                                max={100}
                                className="w-full h-2.5 rounded-full overflow-hidden accent-[#06281E]"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 sm:p-5 space-y-3.5">
                      <h3 className="font-serif text-lg font-bold text-stone-900 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-[#06281E]" />
                        <span>Top Selling Items</span>
                      </h3>
                      {metrics.topItems.length === 0 ? (
                        <p className="text-sm text-stone-500 py-6 text-center">
                          Delivered orders will appear here automatically.
                        </p>
                      ) : (
                        <div className="divide-y divide-stone-100">
                          {metrics.topItems.map((item, idx) => (
                            <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-stone-400 font-mono text-xs font-semibold tabular-nums w-5 shrink-0">
                                  {idx + 1}.
                                </span>
                                <span className="font-semibold text-stone-800 truncate">{item.name}</span>
                              </div>
                              <div className="text-right shrink-0 font-mono tabular-nums">
                                <span className="text-stone-500 text-xs mr-2">{item.qty} sold</span>
                                <span className="font-bold text-[#06281E]">₹{item.revenue.toLocaleString('en-IN')}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Owner Actions */}
                  <div className="bg-[#EBF3EE] rounded-2xl border-2 border-[#06281E]/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="text-base font-bold text-[#06281E]">
                        Daily Market Rate Updates
                      </div>
                      <p className="text-sm text-stone-700 mt-1">
                        {metrics.pendingPriceItems > 0
                          ? `${metrics.pendingPriceItems} items are marked "Rate on request". Open the Quick Rate Sheet to update multiple rates at once.`
                          : 'Switch to the Quick Rate Sheet to adjust oil, rice, dry fruits, and spice prices together.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('catalog');
                        setCatalogView('sheet');
                        if (metrics.pendingPriceItems > 0) setCatalogCategory('pending');
                      }}
                      className="px-5 py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-sm font-bold whitespace-nowrap cursor-pointer shrink-0 shadow-sm"
                    >
                      Open Rate Sheet →
                    </button>
                  </div>
                </div>
              )}

              {/* ORDERS TAB (List or Packing Slip View) */}
              {activeTab === 'orders' && selectedSlipOrder ? (
                <div className="space-y-4">
                  {/* Slip Actions Toolbar */}
                  <div className="no-print flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedSlipOrderId(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-stone-950 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Orders</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopySlip(selectedSlipOrder)}
                        className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        {copiedSlip ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedSlip ? 'Copied' : 'Copy Bill Text'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print Packing Slip</span>
                      </button>
                    </div>
                  </div>

                  {/* Per-order GST & Discount Adjustment Bar (Owner Only, hidden on print) */}
                  {onUpdateOrderBill && (
                    <div className="no-print bg-emerald-50/70 border border-emerald-900/15 rounded-xl p-3.5 max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-end gap-3">
                        <label className="flex items-center gap-2 pb-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={slipGstEnabled}
                            onChange={(e) => setSlipGstEnabled(e.target.checked)}
                            className="w-4 h-4 accent-[#06281E]"
                          />
                          <span className="font-semibold text-stone-800">Apply GST (0% Atta/Pulses, {selectedSlipOrder.gstBreakdown?.gstRate ?? storeSettings.defaultGstRate}% others)</span>
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-[11px] font-semibold text-stone-600 block">Discount</span>
                          <select
                            value={slipDiscountType}
                            onChange={(e) => setSlipDiscountType(e.target.value as 'none' | 'percent' | 'flat')}
                            className="px-2.5 py-1.5 bg-white border border-stone-300 rounded-md"
                          >
                            <option value="none">No discount</option>
                            <option value="percent">Percent (%)</option>
                            <option value="flat">Flat (₹)</option>
                          </select>
                        </label>
                        {slipDiscountType !== 'none' && (
                          <label className="space-y-0.5">
                            <span className="text-[11px] font-semibold text-stone-600 block">
                              {slipDiscountType === 'percent' ? 'Discount %' : 'Discount ₹'}
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={slipDiscountType === 'percent' ? 100 : undefined}
                              value={slipDiscountValue}
                              onChange={(e) => setSlipDiscountValue(e.target.value)}
                              placeholder="0"
                              className="w-24 px-2.5 py-1.5 font-mono bg-white border border-stone-300 rounded-md"
                            />
                          </label>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplySlipBilling(selectedSlipOrder)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Update Bill
                      </button>
                    </div>
                  )}

                  {/* Print-Ready Packing Slip Sheet */}
                  <div
                    id="az-packing-slip-print"
                    className="bg-white rounded-xl border border-stone-300 p-5 sm:p-8 max-w-3xl mx-auto space-y-5 text-stone-900"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-stone-300">
                      <div className="flex items-start gap-3">
                        <img
                          src={SHOP_INFO.fssaiImage}
                          alt={`FSSAI Registration ${SHOP_INFO.fssai}`}
                          className="w-16 h-16 rounded-lg border border-stone-200 object-contain bg-[#FFFDF7] shrink-0"
                        />
                        <div className="space-y-0.5">
                          <h3 className="font-serif text-2xl font-bold text-stone-900">
                            {SHOP_INFO.name}
                          </h3>
                          <p className="text-xs text-stone-600">{SHOP_INFO.address}</p>
                          <p className="text-xs text-stone-600 font-mono tabular-nums">
                            {SHOP_INFO.phones.join(' · ')} · {SHOP_INFO.email}
                          </p>
                          <p className="text-[11px] font-mono font-semibold text-stone-700">
                            GSTIN: {SHOP_INFO.gstin} · FSSAI Reg: {SHOP_INFO.fssai}
                          </p>
                        </div>
                      </div>
                      <div className="sm:text-right text-xs space-y-0.5">
                        <div className="font-semibold text-stone-500">Packing Slip &amp; Bill</div>
                        <div className="font-mono text-base font-bold text-stone-900 tabular-nums">
                          {selectedSlipOrder.id}
                        </div>
                        <div className="text-stone-600">
                          {new Date(selectedSlipOrder.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Customer & Delivery Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pb-4 border-b border-stone-200">
                      <div className="space-y-1">
                        <div className="font-semibold text-stone-500">Customer</div>
                        <div className="text-sm font-bold text-stone-900">{selectedSlipOrder.customerName}</div>
                        <div className="font-mono text-stone-700 tabular-nums">{selectedSlipOrder.customerPhone}</div>
                        {selectedSlipOrder.customerAddress && (
                          <div className="text-stone-700 leading-relaxed">{selectedSlipOrder.customerAddress}</div>
                        )}
                        {!selectedSlipOrder.customerAddress && selectedSlipOrder.areaLabel && (
                          <div className="text-stone-700">
                            {selectedSlipOrder.areaLabel}
                            {selectedSlipOrder.pincode ? ` – ${selectedSlipOrder.pincode}` : ''}
                          </div>
                        )}
                        {selectedSlipOrder.deliveryMode === 'delivery' &&
                          selectedSlipOrder.deliveryMapUrl &&
                          /^https:\/\/www\.google\.com\/maps/i.test(selectedSlipOrder.deliveryMapUrl) && (
                            <a
                              href={selectedSlipOrder.deliveryMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#06281E] hover:underline pt-1"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>
                                Open Delivery Pin in Google Maps
                                {typeof selectedSlipOrder.deliveryDistanceKm === 'number'
                                  ? ` (${selectedSlipOrder.deliveryDistanceKm.toFixed(1)} km)`
                                  : ''}
                              </span>
                            </a>
                          )}
                      </div>

                      <div className="space-y-1 sm:text-right">
                        <div className="font-semibold text-stone-500">Fulfillment &amp; Payment</div>
                        <div className="font-bold text-stone-900">
                          {selectedSlipOrder.deliveryMode === 'pickup'
                            ? 'Store Pickup (Free)'
                            : selectedSlipOrder.deliveryFee > 0
                              ? `Hyderabad Delivery (+₹${selectedSlipOrder.deliveryFee.toLocaleString('en-IN')})`
                              : `Free Delivery (≤${getEffectiveStoreRules(storeSettings).deliveryRadiusKm} km)`}
                        </div>
                        <div className="text-stone-700">{selectedSlipOrder.deliverySlot}</div>
                        <div className="text-stone-800 font-semibold">
                          {formatPaymentLabel(selectedSlipOrder.paymentMethod)}
                        </div>
                        <div className="text-stone-600">Status: {selectedSlipOrder.status}</div>
                      </div>
                    </div>

                    {selectedSlipOrder.orderNotes && (
                      <div className="text-xs text-stone-700 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2">
                        <strong className="text-stone-900">Notes:</strong> {selectedSlipOrder.orderNotes}
                      </div>
                    )}

                    {/* Item Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-stone-300 text-left text-stone-500">
                            <th className="py-2 pr-2 font-semibold w-8">Chk</th>
                            <th className="py-2 pr-3 font-semibold">Item &amp; Pack Size</th>
                            <th className="py-2 px-2 font-semibold text-right w-14">Qty</th>
                            <th className="py-2 px-2 font-semibold text-right w-20">Rate</th>
                            <th className="py-2 pl-2 font-semibold text-right w-24">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {selectedSlipOrder.items.map((it) => {
                            const amount = it.product.price * it.quantity;
                            return (
                              <tr key={it.product.id}>
                                <td className="py-2.5 pr-2 align-top">
                                  <span className="inline-block w-3.5 h-3.5 border border-stone-400 rounded-xs mt-0.5" />
                                </td>
                                <td className="py-2.5 pr-3 align-top">
                                  <div className="font-semibold text-stone-900">{it.product.name}</div>
                                  <div className="text-[11px] text-stone-500">
                                    {it.product.packageSize}
                                    {it.product.regionalName ? ` · ${it.product.regionalName}` : ''}
                                  </div>
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums align-top">
                                  {it.quantity}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono text-stone-600 tabular-nums align-top">
                                  ₹{it.product.price.toLocaleString('en-IN')}
                                </td>
                                <td className="py-2.5 pl-2 text-right font-mono font-bold text-stone-900 tabular-nums align-top">
                                  ₹{amount.toLocaleString('en-IN')}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Totals (GST calculated internally in grandTotal, hidden from printed bill) */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-3 border-t border-stone-300">
                      <div className="text-[11px] text-stone-500 space-y-2">
                        <p>{selectedSlipOrder.items.length} line item(s) · {selectedSlipOrder.items.reduce((s, it) => s + it.quantity, 0)} total units</p>
                        <p className="max-w-xs text-[10px] leading-snug">{SHOP_INFO.imageDisclaimer}</p>
                        <div className="pt-2 border-t border-dashed border-stone-300 w-48">
                          Packed / Checked By
                        </div>
                      </div>

                      <div className="w-full sm:w-64 space-y-1.5 text-xs">
                        {selectedSlipOrder.discountAmount && selectedSlipOrder.discountAmount > 0 ? (
                          <div className="flex justify-between text-emerald-800 font-semibold">
                            <span>{selectedSlipOrder.discountLabel || 'Discount'}</span>
                            <span className="font-mono tabular-nums">-₹{selectedSlipOrder.discountAmount.toLocaleString('en-IN')}</span>
                          </div>
                        ) : null}
                        <div className="flex justify-between text-stone-600">
                          <span>Delivery</span>
                          <span className="font-mono">
                            {selectedSlipOrder.deliveryFee === 0 ? 'FREE' : `₹${selectedSlipOrder.deliveryFee.toLocaleString('en-IN')}`}
                          </span>
                        </div>
                        <div className="flex justify-between text-base font-bold text-stone-900 pt-1.5 border-t border-stone-300">
                          <span>Total Payable</span>
                          <span className="font-mono tabular-nums">₹{selectedSlipOrder.grandTotal.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeTab === 'orders' ? (
                <div className="space-y-4">
                  {/* Live Sync Status & Error Notice */}
                  {isCloudAuthMode && (
                    isTablesMissing || cloudSyncError ? (
                      renderSetupBanner()
                    ) : (
                      <div className="rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 bg-[#EBF3EE] border-emerald-900/15 text-[#06281E]">
                        <span className="font-medium">
                          {cloudReady
                            ? `Live sync active${lastSyncedAt ? ` · Last updated ${lastSyncedAt}` : ''} (auto-refreshes every 15s)`
                            : 'Connecting to cloud orders...'}
                        </span>
                        {onRefreshCloud && (
                          <button
                            type="button"
                            onClick={onRefreshCloud}
                            className="font-bold underline cursor-pointer shrink-0"
                          >
                            Sync Now
                          </button>
                        )}
                      </div>
                    )
                  )}

                  {/* Quick One-Tap Status Filter Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {(
                      [
                        { id: 'all' as const, label: 'All', count: orders.length },
                        { id: 'Confirmed' as const, label: 'New', count: metrics.statusCounts.Confirmed },
                        { id: 'Packing at Godown' as const, label: 'Packing', count: metrics.statusCounts['Packing at Godown'] },
                        { id: 'Out for Delivery' as const, label: 'Out / Ready', count: metrics.statusCounts['Out for Delivery'] },
                        { id: 'Delivered' as const, label: 'Delivered', count: metrics.statusCounts.Delivered },
                        { id: 'Cancelled' as const, label: 'Cancelled', count: metrics.statusCounts.Cancelled }
                      ] as const
                    ).map((pill) => {
                      const active = orderStatusFilter === pill.id;
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => setOrderStatusFilter(pill.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border flex items-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#06281E] text-[#F5E1B5] border-[#06281E]'
                              : 'bg-white text-stone-700 border-stone-200 hover:border-emerald-700'
                          }`}
                        >
                          <span>{pill.label}</span>
                          <span className={`font-mono text-[10px] ${active ? 'text-[#EBC986]' : 'text-stone-400'}`}>
                            {pill.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search order ID, customer, phone, or pincode..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                      />
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
                      No orders match your filter.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => {
                        const nextAction = getNextStepAction(order);
                        return (
                          <div
                            key={order.id}
                            className={`bg-white rounded-xl border p-4 space-y-3 ${
                              order.status === 'Cancelled'
                                ? 'border-rose-200 opacity-85'
                                : order.status === 'Confirmed'
                                ? 'border-emerald-700/50 shadow-2xs'
                                : 'border-stone-200'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-stone-100">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap text-xs">
                                  <span className="font-mono text-sm font-bold text-[#06281E] tabular-nums">{order.id}</span>
                                  <span aria-hidden="true" className="text-stone-300">·</span>
                                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${getStatusBadgeClass(order.status)}`}>
                                    {order.status === 'Out for Delivery' && order.deliveryMode === 'pickup'
                                      ? 'Ready for Pickup'
                                      : order.status}
                                  </span>
                                  {order.status === 'Cancelled' && order.cancelledBy && (
                                    <span className="text-[10px] text-rose-700 font-medium">
                                      ({order.cancelledBy === 'customer' ? 'by customer' : 'by store'})
                                    </span>
                                  )}
                                </div>
                                {order.status === 'Cancelled' && order.cancellationReason && (
                                  <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-2 py-0.5">
                                    <span>Reason: {order.cancellationReason}</span>
                                  </div>
                                )}
                                <div className="text-[11px] text-stone-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                  <span>{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                                  <span>·</span>
                                  <span>{formatPaymentLabel(order.paymentMethod)}</span>
                                  {order.paymentStatus === 'paid' && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold text-[10px] border border-emerald-200">
                                      Paid · Razorpay
                                    </span>
                                  )}
                                  <span>
                                    {order.deliveryMode === 'pickup'
                                      ? '· Store Pickup'
                                      : order.deliveryFee > 0
                                        ? `· Hyderabad Delivery (+₹${order.deliveryFee.toLocaleString('en-IN')})`
                                        : '· Free ≤5 km'}
                                  </span>
                                  {order.razorpayPaymentId && /^pay_[A-Za-z0-9]+$/.test(order.razorpayPaymentId) && (
                                    <span className="font-mono text-[10px] text-stone-600">
                                      ({order.razorpayPaymentId})
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span className={`font-mono text-sm sm:text-base font-bold tabular-nums mr-1 ${order.status === 'Cancelled' ? 'text-stone-400 line-through' : 'text-[#D91F26]'}`}>
                                  ₹{order.grandTotal.toLocaleString('en-IN')}
                                </span>

                                {nextAction && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateOrderStatus(order.id, nextAction.status);
                                      flashFeedback(`Order ${order.id} → ${nextAction.label}`);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{nextAction.label}</span>
                                  </button>
                                )}

                                {order.status === 'Delivered' && (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 px-2 py-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Completed
                                  </span>
                                )}

                                {order.status === 'Cancelled' && (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 px-2 py-1">
                                    <XCircle className="w-3.5 h-3.5" />
                                    Cancelled
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                              <div className="space-y-1 text-stone-600">
                                <div className="font-bold text-stone-900">{order.customerName}</div>
                                <a href={`tel:${order.customerPhone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 text-[#06281E] font-mono hover:underline tabular-nums">
                                  <Phone className="w-3 h-3" />
                                  {order.customerPhone}
                                </a>
                                {order.customerAddress && <div className="text-stone-600">{order.customerAddress}</div>}
                                {order.deliveryMode === 'delivery' &&
                                  order.deliveryMapUrl &&
                                  /^https:\/\/www\.google\.com\/maps/i.test(order.deliveryMapUrl) && (
                                    <a
                                      href={order.deliveryMapUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2 py-1 mt-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-[#06281E] hover:bg-emerald-100"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>
                                        Open Delivery Pin
                                        {typeof order.deliveryDistanceKm === 'number'
                                          ? ` (${order.deliveryDistanceKm.toFixed(1)} km)`
                                          : ''}
                                      </span>
                                    </a>
                                  )}
                                <div className="text-[11px] text-stone-500">{order.deliverySlot}</div>
                              </div>

                              <div className="bg-stone-50 rounded-lg p-2.5 space-y-1 text-[11px]">
                                {order.items.map((it) => (
                                  <div key={it.product.id} className="flex justify-between gap-2">
                                    <span className="text-stone-700">
                                      {it.quantity}× {it.product.shortName || it.product.name}
                                    </span>
                                    <span className="font-mono font-semibold text-stone-900 shrink-0 tabular-nums">
                                      ₹{(it.product.price * it.quantity).toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Secondary Lazy Actions Row */}
                            <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openPackingSlip(order)}
                                  className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                                >
                                  <Printer className="w-3.5 h-3.5 text-[#06281E]" />
                                  <span>Packing Slip</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyStatusUpdate(order)}
                                  className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                                >
                                  <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>Copy Update</span>
                                </button>
                                <a
                                  href={`tel:${order.customerPhone.replace(/[^\d+]/g, '')}`}
                                  className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                                >
                                  <Phone className="w-3.5 h-3.5 text-[#06281E]" />
                                  <span>Call</span>
                                </a>
                                {onEditOrder && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteOrderId(null);
                                      if (editingOrderId === order.id) {
                                        setEditingOrderId(null);
                                        return;
                                      }
                                      setOrderDraft({
                                        customerName: order.customerName,
                                        customerPhone: order.customerPhone,
                                        customerAddress: order.customerAddress || '',
                                        deliverySlot: order.deliverySlot,
                                        orderNotes: order.orderNotes || '',
                                        status: order.status,
                                      });
                                      setEditingOrderId(order.id);
                                    }}
                                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                                      editingOrderId === order.id
                                        ? 'border-[#06281E] bg-[#06281E] text-[#F5E1B5]'
                                        : 'border-stone-300 bg-white hover:bg-stone-50 text-stone-800'
                                    }`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                  </button>
                                )}
                                {onDeleteOrder && (
                                  confirmDeleteOrderId === order.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onDeleteOrder(order.id);
                                          setConfirmDeleteOrderId(null);
                                          setEditingOrderId((prev) => (prev === order.id ? null : prev));
                                          flashFeedback(`Removed order ${order.id}`);
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                                      >
                                        Confirm Remove
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteOrderId(null)}
                                        className="px-2 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 text-xs font-semibold cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingOrderId(null);
                                        setConfirmDeleteOrderId(order.id);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Remove</span>
                                    </button>
                                  )
                                )}
                              </div>

                              <select
                                value={order.status}
                                onChange={(e) => {
                                  onUpdateOrderStatus(order.id, e.target.value as OrderStatus);
                                  flashFeedback(`Order ${order.id} → ${e.target.value}`);
                                }}
                                aria-label={`Change status for ${order.id}`}
                                className="px-2.5 py-1.5 text-xs font-semibold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] cursor-pointer"
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                            </div>

                            {editingOrderId === order.id && onEditOrder && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!orderDraft.customerName.trim() || !orderDraft.customerPhone.trim()) {
                                    flashFeedback('Name and phone are required');
                                    return;
                                  }
                                  onEditOrder(order.id, orderDraft);
                                  setEditingOrderId(null);
                                  flashFeedback(`Order ${order.id} saved`);
                                }}
                                className="pt-3 border-t border-stone-200 space-y-2.5 text-xs bg-stone-50/70 -mx-4 px-4 pb-1 rounded-b-xl"
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <label className="space-y-1">
                                    <span className="font-semibold text-stone-700">Customer Name</span>
                                    <input
                                      type="text"
                                      required
                                      value={orderDraft.customerName}
                                      onChange={(e) => setOrderDraft((d) => ({ ...d, customerName: e.target.value }))}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-900"
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="font-semibold text-stone-700">Phone Number</span>
                                    <input
                                      type="text"
                                      required
                                      value={orderDraft.customerPhone}
                                      onChange={(e) => setOrderDraft((d) => ({ ...d, customerPhone: e.target.value }))}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white font-mono text-stone-900"
                                    />
                                  </label>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <label className="space-y-1">
                                    <span className="font-semibold text-stone-700">Address / Landmark</span>
                                    <input
                                      type="text"
                                      value={orderDraft.customerAddress}
                                      onChange={(e) => setOrderDraft((d) => ({ ...d, customerAddress: e.target.value }))}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-900"
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="font-semibold text-stone-700">Delivery Slot / Time</span>
                                    <input
                                      type="text"
                                      value={orderDraft.deliverySlot}
                                      onChange={(e) => setOrderDraft((d) => ({ ...d, deliverySlot: e.target.value }))}
                                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-900"
                                    />
                                  </label>
                                </div>
                                <label className="space-y-1 block">
                                  <span className="font-semibold text-stone-700">Order Notes</span>
                                  <input
                                    type="text"
                                    value={orderDraft.orderNotes}
                                    onChange={(e) => setOrderDraft((d) => ({ ...d, orderNotes: e.target.value }))}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-900"
                                  />
                                </label>
                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                  <button
                                    type="submit"
                                    className="px-3.5 py-1.5 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] font-bold cursor-pointer"
                                  >
                                    Save Order
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingOrderId(null)}
                                    className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-semibold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : null}

              {/* QUOTES TAB */}
              {activeTab === 'quotes' && (
                <div className="space-y-3">
                  {quotes.length === 0 ? (
                    <div className="bg-white rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
                      No event or paper-list quotes submitted yet.
                    </div>
                  ) : (
                    quotes.map((q) => {
                      const hasPhoto = Boolean(q.attachedListPhoto);
                      const hasTypedText = Boolean(
                        q.customGroceryList &&
                        q.customGroceryList.trim() &&
                        !q.customGroceryList.trim().startsWith('• Order list attached as photo slip')
                      );
                      return (
                        <div key={q.id} className="bg-white rounded-xl border border-stone-200 p-4 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-stone-100">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-xs sm:text-sm font-bold text-[#06281E] tabular-nums">{q.id}</span>
                                <span aria-hidden="true" className="text-stone-300">·</span>
                                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${getStatusBadgeClass(q.status)}`}>
                                  {q.status}
                                </span>
                                {hasPhoto && hasTypedText ? (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-[#06281E] border border-emerald-200">
                                    Photo + Digital Bill
                                  </span>
                                ) : hasPhoto ? (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                                    Bill Photo Attached
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200">
                                    Typed List
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-500 mt-0.5 tabular-nums">
                                {q.guestCount} guests · {q.menuType} · Event {q.eventDate || 'TBD'}
                              </div>
                            </div>
                            <select
                              value={q.status}
                              onChange={(e) => {
                                onUpdateQuoteStatus(q.id, e.target.value as WeddingQuoteRecord['status']);
                                flashFeedback(`Quote ${q.id} → ${e.target.value}`);
                              }}
                              aria-label={`Update status for quote ${q.id}`}
                              className="px-2.5 py-1.5 text-xs font-semibold bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] cursor-pointer"
                            >
                              {QUOTE_STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-3.5 text-xs items-start">
                            {q.attachedListPhoto && (
                              <button
                                type="button"
                                onClick={() => setLightboxQuote(q)}
                                className="group relative w-full sm:w-32 h-36 sm:h-32 rounded-xl overflow-hidden border-2 border-emerald-900/20 hover:border-[#06281E] bg-stone-100 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                                aria-label={`Open full bill photo for quote ${q.id}`}
                              >
                                <img
                                  src={q.attachedListPhoto}
                                  alt={`Uploaded bill photo for ${q.fullName}`}
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute inset-x-0 bottom-0 bg-[#05231A]/85 text-[#F5E1B5] text-[10px] font-bold py-1 px-1.5 flex items-center justify-center gap-1">
                                  <ZoomIn className="w-3 h-3" />
                                  <span>View Full Bill</span>
                                </span>
                              </button>
                            )}
                            <div className="flex-1 space-y-2 min-w-0 w-full">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="text-stone-700">
                                  <strong className="text-stone-900">{q.fullName}</strong> ·{' '}
                                  <a href={`tel:${q.phoneNumber.replace(/[^\d+]/g, '')}`} className="font-mono text-[#06281E] hover:underline tabular-nums">
                                    {q.phoneNumber}
                                  </a>
                                </div>
                                {q.attachedListPhoto && (
                                  <button
                                    type="button"
                                    onClick={() => setLightboxQuote(q)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#06281E] hover:underline cursor-pointer"
                                  >
                                    <ZoomIn className="w-3.5 h-3.5" />
                                    <span>Open Photo + Digital Bill</span>
                                  </button>
                                )}
                              </div>
                              <div>
                                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-1">
                                  {hasPhoto ? 'Converted Digital Bill / Written List' : 'Written List'}
                                </div>
                                <pre className="bg-stone-50 border border-stone-200 rounded-lg p-2.5 font-mono text-[11px] text-stone-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
                                  {q.customGroceryList}
                                </pre>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* CATALOG & QUICK RATE SHEET TAB */}
              {activeTab === 'catalog' && (
                <div className="space-y-4">
                  {/* Toolbar */}
                  <div className="flex flex-col md:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search English, Urdu, or Telugu name..."
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                      />
                    </div>
                    <select
                      value={catalogCategory}
                      onChange={(e) => setCatalogCategory(e.target.value as 'all' | 'pending' | ProductCategory)}
                      className="px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                    >
                      <option value="all">All Categories</option>
                      <option value="pending">Rate on Request ({metrics.pendingPriceItems})</option>
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>

                    {/* Segmented View Toggle */}
                    <div className="inline-flex items-center bg-stone-200/80 p-1 rounded-lg shrink-0">
                      <button
                        type="button"
                        onClick={() => setCatalogView('list')}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                          catalogView === 'list' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                        <span>Cards</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatalogView('sheet')}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                          catalogView === 'sheet' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        <Table className="w-3.5 h-3.5" />
                        <span>Rate Sheet</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddForm((prev) => !prev)}
                      className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Item</span>
                    </button>
                  </div>

                  {/* Unsaved Rate Sheet Bar */}
                  {catalogView === 'sheet' && dirtyDraftCount > 0 && (
                    <div className="sticky top-0 z-10 bg-[#06281E] text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-md">
                      <span className="text-xs font-semibold tabular-nums">
                        {dirtyDraftCount} item{dirtyDraftCount === 1 ? '' : 's'} edited — not saved yet
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setRateDrafts({})}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-100 hover:bg-white/10 cursor-pointer"
                        >
                          Discard
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveBatchRates}
                          className="px-4 py-1.5 rounded-lg bg-[#EBC986] hover:bg-[#f5e1b5] text-[#05231A] text-xs font-bold cursor-pointer"
                        >
                          Save All Changes
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Add New Item Panel */}
                  {showAddForm && (
                    <form
                      onSubmit={handleCreateProduct}
                      className="bg-white rounded-xl border border-[#06281E]/30 p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-base font-bold text-[#06281E]">Add New Store Item</h3>
                        <button
                          type="button"
                          onClick={() => setShowAddForm(false)}
                          className="text-xs text-stone-500 hover:text-stone-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      {newFormError && (
                        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                          {newFormError}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Item Name *</span>
                          <input
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="e.g. Organic Honey"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Urdu / Telugu Name</span>
                          <input
                            type="text"
                            value={newRegional}
                            onChange={(e) => setNewRegional(e.target.value)}
                            placeholder="Optional"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Category</span>
                          <select
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          >
                            {CATEGORY_OPTIONS.map((c) => (
                              <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Pack Size</span>
                          <input
                            type="text"
                            value={newSize}
                            onChange={(e) => setNewSize(e.target.value)}
                            placeholder="e.g. 500 g jar"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Selling Price (₹)</span>
                          <input
                            type="number"
                            min={0}
                            disabled={newPending}
                            value={newPrice}
                            onChange={(e) => setNewPrice(e.target.value)}
                            placeholder="e.g. 240"
                            className="w-full px-3 py-2 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] disabled:opacity-50"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">MRP (₹, optional)</span>
                          <input
                            type="number"
                            min={0}
                            disabled={newPending}
                            value={newMrp}
                            onChange={(e) => setNewMrp(e.target.value)}
                            placeholder="Optional strikethrough"
                            className="w-full px-3 py-2 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] disabled:opacity-50"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">GST Rate (%)</span>
                          <input
                            type="number"
                            min={0}
                            max={28}
                            step={0.5}
                            value={newGstRate}
                            onChange={(e) => setNewGstRate(e.target.value)}
                            placeholder="0 or 5"
                            className="w-full px-3 py-2 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                      </div>

                      {/* Brand, Shelf Life & Ingredients for New Item */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Brand (optional)</span>
                          <input
                            type="text"
                            value={newBrand}
                            onChange={(e) => setNewBrand(e.target.value)}
                            placeholder="e.g. Aashirvaad or Unbranded"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Shelf Life (optional)</span>
                          <input
                            type="text"
                            value={newShelfLife}
                            onChange={(e) => setNewShelfLife(e.target.value)}
                            placeholder="e.g. 6 Months / 123 Days"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Ingredients (optional)</span>
                          <input
                            type="text"
                            value={newIngredients}
                            onChange={(e) => setNewIngredients(e.target.value)}
                            placeholder="e.g. 100% Raw Peanuts"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                      </div>

                      {/* Description for New Item */}
                      <label className="block space-y-1 text-xs">
                        <span className="font-semibold text-stone-700">Product Description</span>
                        <textarea
                          rows={2}
                          value={newDescription}
                          onChange={(e) => setNewDescription(e.target.value)}
                          placeholder="Short details about quality, usage, origin or pack info..."
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] leading-relaxed"
                        />
                      </label>

                      {/* Multi-Photo Uploader for New Item (Front, Back & Extra Photos) */}
                      <div className="space-y-2.5 p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-semibold text-stone-800">
                            Product Photos (Front, Back &amp; Extra Photos)
                          </span>
                          <span className="text-[10px] text-stone-500">
                            Select multiple: 1st Front · 2nd Back · FSSAI last
                          </span>
                        </div>
                        <input
                          ref={newCameraInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => handleImagePick(e, 'front')}
                          className="hidden"
                        />
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleImagePick(e, 'front')}
                          className="hidden"
                        />
                        <input
                          ref={newBackCameraInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => handleImagePick(e, 'back')}
                          className="hidden"
                        />
                        <input
                          ref={newBackGalleryInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleImagePick(e, 'back')}
                          className="hidden"
                        />
                        <input
                          ref={newExtraGalleryInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleNewExtraImagesPick}
                          className="hidden"
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-stone-200">
                            <img src={newImage} alt="Front preview" className="w-11 h-11 rounded-lg object-contain bg-stone-50 border border-stone-100 shrink-0" />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="text-[11px] font-bold text-stone-800">Front Photo</div>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  disabled={newPhotoBusy}
                                  onClick={() => newCameraInputRef.current?.click()}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-[10px] font-semibold cursor-pointer"
                                >
                                  {newPhotoBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
                                  <span>Snap</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={newPhotoBusy}
                                  onClick={() => fileInputRef.current?.click()}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-stone-300 bg-stone-50 hover:bg-stone-100 disabled:opacity-60 text-stone-700 text-[10px] font-semibold cursor-pointer"
                                >
                                  <Upload className="w-3 h-3" />
                                  <span>Upload</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-stone-200">
                            {newBackImage ? (
                              <img src={newBackImage} alt="Back preview" className="w-11 h-11 rounded-lg object-contain bg-stone-50 border border-stone-100 shrink-0" />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-stone-100 border border-dashed border-stone-300 flex items-center justify-center text-[9px] text-stone-500 font-semibold text-center leading-tight shrink-0">
                                Back
                              </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="text-[11px] font-bold text-stone-800">Back Photo</div>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  disabled={newPhotoBusy}
                                  onClick={() => newBackCameraInputRef.current?.click()}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-[10px] font-semibold cursor-pointer"
                                >
                                  <Camera className="w-3 h-3" />
                                  <span>Snap</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={newPhotoBusy}
                                  onClick={() => newBackGalleryInputRef.current?.click()}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-stone-300 bg-stone-50 hover:bg-stone-100 disabled:opacity-60 text-stone-700 text-[10px] font-semibold cursor-pointer"
                                >
                                  <Upload className="w-3 h-3" />
                                  <span>Upload</span>
                                </button>
                                {newBackImage && (
                                  <button
                                    type="button"
                                    onClick={() => setNewBackImage('')}
                                    className="px-1.5 py-1 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 text-[10px] font-semibold cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            disabled={newPhotoBusy || newGalleryImages.length >= MAX_EXTRA_PRODUCT_PHOTOS}
                            onClick={() => newExtraGalleryInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-50 text-stone-700 text-[11px] font-semibold cursor-pointer"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>Add Multiple Photos ({newGalleryImages.length}/{MAX_EXTRA_PRODUCT_PHOTOS})</span>
                          </button>
                          {newGalleryImages.map((src, idx) => (
                            <div key={`new-extra-${idx}`} className="relative w-10 h-10 rounded-lg border border-stone-200 bg-white overflow-hidden">
                              <img src={src} alt={`Extra ${idx + 1}`} className="w-full h-full object-contain" />
                              <button
                                type="button"
                                aria-label="Remove extra photo"
                                onClick={() => setNewGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                                className="absolute top-0 right-0 w-4 h-4 bg-rose-600 text-white flex items-center justify-center rounded-bl cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <label className="flex items-center gap-2 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={newPending}
                            onChange={(e) => setNewPending(e.target.checked)}
                            className="w-4 h-4 accent-[#06281E]"
                          />
                          <span className="font-medium text-stone-700">Rate on request</span>
                        </label>

                        <button
                          type="submit"
                          className="px-5 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-white text-xs font-bold cursor-pointer"
                        >
                          Save to Store
                        </button>
                      </div>
                    </form>
                  )}

                  {/* QUICK RATE SHEET VIEW */}
                  {catalogView === 'sheet' ? (
                    <div className="bg-white rounded-xl border border-stone-200 overflow-x-auto">
                      <table className="w-full text-xs border-collapse min-w-[600px]">
                        <thead>
                          <tr className="bg-stone-50 border-b border-stone-200 text-left text-stone-500">
                            <th className="py-2.5 px-3 font-semibold">Item</th>
                            <th className="py-2.5 px-2 font-semibold w-28 text-right">Price (₹)</th>
                            <th className="py-2.5 px-2 font-semibold w-28 text-right">MRP (₹)</th>
                            <th className="py-2.5 px-2 font-semibold w-20 text-right">GST %</th>
                            <th className="py-2.5 px-2 font-semibold w-20 text-center">Ask Rate</th>
                            <th className="py-2.5 px-3 font-semibold w-24 text-center">Stock</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {filteredCatalog.map((product) => {
                            const draft = rateDrafts[product.id];
                            const priceVal = draft ? draft.price : product.price > 0 ? String(product.price) : '';
                            const mrpVal = draft ? draft.mrp : product.mrp > 0 ? String(product.mrp) : '';
                            const gstVal = draft
                              ? draft.gstRate
                              : String(getBaseProductGstRate(product, storeSettings.defaultGstRate));
                            const pendingVal = draft ? draft.pricePending : Boolean(product.pricePending);
                            const stockVal = draft ? draft.inStock : product.inStock;
                            const isDirty = Boolean(draft);
                            return (
                              <tr key={product.id} className={isDirty ? 'bg-amber-50/60' : 'hover:bg-stone-50/70'}>
                                <td className="py-2 px-3">
                                  <div className="font-semibold text-stone-900 truncate max-w-[260px]">
                                    {product.name}
                                  </div>
                                  <div className="text-[11px] text-stone-500 truncate max-w-[260px]">
                                    {product.packageSize}
                                    {product.regionalName ? ` · ${product.regionalName}` : ''}
                                  </div>
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={pendingVal}
                                    value={priceVal}
                                    placeholder="—"
                                    onChange={(e) => updateRateDraftField(product, { price: e.target.value })}
                                    className="w-24 px-2 py-1.5 text-right font-mono tabular-nums bg-white border border-stone-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#06281E] disabled:bg-stone-100 disabled:text-stone-400"
                                  />
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={pendingVal}
                                    value={mrpVal}
                                    placeholder="—"
                                    onChange={(e) => updateRateDraftField(product, { mrp: e.target.value })}
                                    className="w-24 px-2 py-1.5 text-right font-mono tabular-nums bg-white border border-stone-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#06281E] disabled:bg-stone-100 disabled:text-stone-400"
                                  />
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    max={28}
                                    step={0.5}
                                    value={gstVal}
                                    aria-label={`GST rate for ${product.name}`}
                                    onChange={(e) => updateRateDraftField(product, { gstRate: e.target.value })}
                                    className="w-16 px-2 py-1.5 text-right font-mono tabular-nums bg-white border border-stone-300 rounded-md focus:outline-none focus:ring-1 focus:ring-[#06281E]"
                                  />
                                </td>
                                <td className="py-2 px-2 text-center">
                                  <input
                                    type="checkbox"
                                    checked={pendingVal}
                                    onChange={(e) => updateRateDraftField(product, { pricePending: e.target.checked })}
                                    className="w-4 h-4 accent-[#06281E] cursor-pointer"
                                    aria-label={`Ask rate for ${product.name}`}
                                  />
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => updateRateDraftField(product, { inStock: !stockVal })}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                      stockVal
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                                    }`}
                                  >
                                    {stockVal ? 'In Stock' : 'Out'}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {filteredCatalog.length === 0 && (
                        <div className="p-8 text-center text-xs text-stone-500">No items found.</div>
                      )}
                    </div>
                  ) : (
                    /* CARDS VIEW */
                    <div className="bg-white rounded-xl border border-stone-200 divide-y divide-stone-100 overflow-hidden">
                      {/* Shared hidden camera & gallery inputs for updating any existing product photo */}
                      <input
                        ref={rowCameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleRowPhotoSelected}
                        className="hidden"
                      />
                      <input
                        ref={rowGalleryInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleRowPhotoSelected}
                        className="hidden"
                      />
                      <input
                        ref={rowExtraGalleryInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleRowPhotoSelected}
                        className="hidden"
                      />
                      {filteredCatalog.map((product) => {
                        const isEditing = editingProductId === product.id;
                        const isCustom = customProductIds.includes(product.id);
                        const isUpdatingPhoto = photoUpdatingId === product.id;
                        const editExtras = Array.isArray(editDraft.galleryImages) ? editDraft.galleryImages : [];
                        const photoCount = getProductPhotoCount(product);
                        return (
                          <div key={product.id} className="p-3 sm:p-3.5">
                            {isEditing ? (
                              <div className="space-y-3 text-xs">
                                {/* Multi-Photo Manager: Front, Back & Extra Photos */}
                                <div className="space-y-2.5 p-3 rounded-xl bg-stone-50 border border-stone-200">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-stone-800">
                                      Product Photos (Front, Back &amp; Extra Gallery)
                                    </span>
                                    <span className="text-[10px] text-stone-500">
                                      Multi-select: 1st Front · 2nd Back · FSSAI last
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {/* Front Photo */}
                                    <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-stone-200">
                                      <img
                                        src={editDraft.image || product.image}
                                        alt={`${product.name} front`}
                                        className="w-12 h-12 rounded-lg object-contain bg-stone-50 border border-stone-100 shrink-0"
                                      />
                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="text-[11px] font-bold text-stone-800">Front Photo</div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <button
                                            type="button"
                                            disabled={isUpdatingPhoto}
                                            onClick={() => triggerProductPhotoPicker(product.id, 'camera', 'front')}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-[10px] font-semibold cursor-pointer"
                                          >
                                            {isUpdatingPhoto ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3" />}
                                            <span>Snap</span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isUpdatingPhoto}
                                            onClick={() => triggerProductPhotoPicker(product.id, 'gallery', 'front')}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-60 text-stone-700 text-[10px] font-semibold cursor-pointer"
                                          >
                                            <Upload className="w-3 h-3" />
                                            <span>Upload</span>
                                          </button>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Back Photo */}
                                    <div className="flex items-center gap-2.5 p-2 rounded-lg bg-white border border-stone-200">
                                      {editDraft.backImage ? (
                                        <img
                                          src={editDraft.backImage}
                                          alt={`${product.name} back`}
                                          className="w-12 h-12 rounded-lg object-contain bg-stone-50 border border-stone-100 shrink-0"
                                        />
                                      ) : (
                                        <div className="w-12 h-12 rounded-lg bg-stone-100 border border-dashed border-stone-300 flex items-center justify-center text-[10px] font-semibold text-stone-500 shrink-0">
                                          Back
                                        </div>
                                      )}
                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="text-[11px] font-bold text-stone-800">Back Photo (Label / Pack)</div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <button
                                            type="button"
                                            disabled={isUpdatingPhoto}
                                            onClick={() => triggerProductPhotoPicker(product.id, 'camera', 'back')}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-[10px] font-semibold cursor-pointer"
                                          >
                                            <Camera className="w-3 h-3" />
                                            <span>Snap</span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isUpdatingPhoto}
                                            onClick={() => triggerProductPhotoPicker(product.id, 'gallery', 'back')}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-60 text-stone-700 text-[10px] font-semibold cursor-pointer"
                                          >
                                            <Upload className="w-3 h-3" />
                                            <span>Upload</span>
                                          </button>
                                          {editDraft.backImage && (
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveEditBackPhoto(product.id)}
                                              className="px-1.5 py-1 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 text-[10px] font-semibold cursor-pointer"
                                            >
                                              Remove
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Additional Multiple Photos */}
                                  <div className="space-y-2 pt-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={isUpdatingPhoto || editExtras.length >= MAX_EXTRA_PRODUCT_PHOTOS}
                                        onClick={() => triggerProductPhotoPicker(product.id, 'gallery', 'extra')}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-50 text-stone-700 text-[11px] font-semibold cursor-pointer"
                                      >
                                        <ImagePlus className="w-3.5 h-3.5" />
                                        <span>Upload Multiple Photos ({editExtras.length}/{MAX_EXTRA_PRODUCT_PHOTOS})</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isUpdatingPhoto || editExtras.length >= MAX_EXTRA_PRODUCT_PHOTOS}
                                        onClick={() => triggerProductPhotoPicker(product.id, 'camera', 'extra')}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#06281E]/25 bg-[#EBF3EE] hover:bg-[#dcebe2] disabled:opacity-50 text-[#06281E] text-[11px] font-semibold cursor-pointer"
                                      >
                                        <Camera className="w-3.5 h-3.5" />
                                        <span>Snap Extra</span>
                                      </button>
                                    </div>
                                    {editExtras.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-2">
                                        {editExtras.map((src, idx) => (
                                          <div
                                            key={`${product.id}-extra-${idx}`}
                                            className="p-1 rounded-lg bg-white border border-stone-200 flex flex-col items-center gap-1"
                                          >
                                            <div className="relative w-14 h-14 rounded overflow-hidden bg-stone-50">
                                              <img src={src} alt={`Extra ${idx + 1}`} className="w-full h-full object-contain" />
                                              <button
                                                type="button"
                                                aria-label="Remove photo"
                                                onClick={() => handleRemoveEditExtraPhoto(product.id, idx)}
                                                className="absolute top-0 right-0 w-4 h-4 bg-rose-600 text-white flex items-center justify-center rounded-bl cursor-pointer"
                                              >
                                                <X className="w-2.5 h-2.5" />
                                              </button>
                                            </div>
                                            <button
                                              type="button"
                                              onClick={() => handlePromoteExtraToFront(product.id, idx)}
                                              className="text-[9px] font-bold text-[#06281E] hover:underline cursor-pointer"
                                            >
                                              Make Front
                                            </button>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                                <label className="sm:col-span-4 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Name</span>
                                  <input
                                    type="text"
                                    value={editDraft.name ?? ''}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-md"
                                  />
                                </label>
                                <label className="sm:col-span-2 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Pack Size</span>
                                  <input
                                    type="text"
                                    value={editDraft.packageSize ?? ''}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, packageSize: e.target.value }))}
                                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-md"
                                  />
                                </label>
                                <label className="sm:col-span-2 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Price (₹)</span>
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={Boolean(editDraft.pricePending)}
                                    value={editDraft.price ?? 0}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, price: Number(e.target.value) }))}
                                    className="w-full px-2.5 py-1.5 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-md disabled:opacity-50"
                                  />
                                </label>
                                <label className="sm:col-span-2 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">GST %</span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={28}
                                    step={0.5}
                                    value={editDraft.gstRate ?? getBaseProductGstRate(product, storeSettings.defaultGstRate)}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, gstRate: Number(e.target.value) }))}
                                    className="w-full px-2.5 py-1.5 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-md"
                                  />
                                </label>
                                <label className="sm:col-span-2 flex items-center gap-1.5 pb-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(editDraft.pricePending)}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, pricePending: e.target.checked }))}
                                    className="accent-[#06281E]"
                                  />
                                  <span className="text-[11px] font-medium text-stone-700">Ask rate</span>
                                </label>
                                <label className="sm:col-span-4 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Brand (optional)</span>
                                  <input
                                    type="text"
                                    value={editDraft.brand ?? ''}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, brand: e.target.value }))}
                                    placeholder="Leave blank for auto / Unbranded"
                                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-md"
                                  />
                                </label>
                                <label className="sm:col-span-3 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Shelf Life (optional)</span>
                                  <input
                                    type="text"
                                    value={editDraft.shelfLife ?? ''}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, shelfLife: e.target.value }))}
                                    placeholder="e.g. 6 Months"
                                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-md"
                                  />
                                </label>
                                <label className="sm:col-span-5 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Ingredients (optional)</span>
                                  <input
                                    type="text"
                                    value={editDraft.ingredients ?? ''}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, ingredients: e.target.value }))}
                                    placeholder="e.g. 100% Whole Wheat"
                                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-md"
                                  />
                                </label>
                                <label className="sm:col-span-10 space-y-0.5">
                                  <span className="text-[10px] font-semibold text-stone-500">Product Description</span>
                                  <textarea
                                    rows={2}
                                    value={editDraft.description ?? ''}
                                    onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
                                    placeholder="Describe quality, taste, usage, pack contents..."
                                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-md leading-relaxed"
                                  />
                                </label>
                                <div className="sm:col-span-2 flex items-center gap-1.5 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => saveEdit(product.id)}
                                    className="px-3 py-1.5 rounded-md bg-[#06281E] text-white font-bold cursor-pointer"
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingProductId(null)}
                                    className="px-2 py-1.5 rounded-md border border-stone-300 text-stone-600 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            </div>
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={product.image}
                                    alt={product.name}
                                    className="w-10 h-10 rounded-lg object-contain bg-stone-50 border border-stone-200 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className={`text-xs sm:text-sm font-bold truncate ${product.inStock ? 'text-stone-900' : 'text-stone-400 line-through'}`}>
                                        {product.name}
                                      </span>
                                      {!product.inStock && (
                                        <span className="text-[10px] font-semibold text-rose-700 shrink-0">
                                          · Out
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-stone-500 truncate">
                                      {product.packageSize}
                                      {product.regionalName ? ` · ${product.regionalName}` : ''}
                                      <span className="font-mono ml-1.5 text-stone-600">
                                        · GST {getBaseProductGstRate(product, storeSettings.defaultGstRate)}%
                                      </span>
                                      <span className={`ml-1.5 font-semibold ${product.backImage ? 'text-emerald-700' : 'text-stone-400'}`}>
                                        · {photoCount} photo{photoCount === 1 ? '' : 's'}{product.backImage ? ' (Back ✓)' : ''}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                                  {product.pricePending ? (
                                    <span className="text-[11px] font-bold text-amber-800">Rate pending</span>
                                  ) : (
                                    <span className="font-mono text-xs sm:text-sm font-bold text-[#D91F26] tabular-nums">
                                      ₹{product.price.toLocaleString('en-IN')}
                                    </span>
                                  )}

                                  <button
                                    type="button"
                                    disabled={isUpdatingPhoto}
                                    onClick={() => triggerProductPhotoPicker(product.id, 'camera')}
                                    title="Snap real product photo"
                                    aria-label={`Snap photo for ${product.name}`}
                                    className="p-1.5 rounded-lg border border-[#06281E]/25 bg-[#EBF3EE] hover:bg-[#dcebe2] disabled:opacity-60 text-[#06281E] cursor-pointer"
                                  >
                                    {isUpdatingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isUpdatingPhoto}
                                    onClick={() => triggerProductPhotoPicker(product.id, 'gallery')}
                                    title="Upload front, back & extra photos (multi-select)"
                                    aria-label={`Upload photos for ${product.name}`}
                                    className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 disabled:opacity-60 text-stone-700 cursor-pointer"
                                  >
                                    <ImagePlus className="w-3.5 h-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateProduct(product.id, { inStock: !product.inStock });
                                      flashFeedback(product.inStock ? 'Marked Out of Stock' : 'Marked In Stock');
                                    }}
                                    title={product.inStock ? 'Mark out of stock' : 'Mark in stock'}
                                    className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-600 cursor-pointer"
                                  >
                                    {product.inStock ? <Eye className="w-3.5 h-3.5 text-emerald-700" /> : <EyeOff className="w-3.5 h-3.5 text-rose-600" />}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => startEdit(product)}
                                    title="Edit name, price or photo"
                                    className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>

                                  {isCustom && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteCustomProduct(product.id);
                                        flashFeedback('Custom item removed');
                                      }}
                                      title="Delete custom item"
                                      className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {filteredCatalog.length === 0 && (
                        <div className="p-8 text-center text-xs text-stone-500">No items found.</div>
                      )}
                    </div>
                  )}

                  {/* Reset Defaults */}
                  <div className="flex items-center justify-between pt-2 text-[11px] text-stone-500">
                    <span className="tabular-nums">Showing {Math.min(filteredCatalog.length, 120)} of {filteredCatalog.length} items</span>
                    {confirmReset ? (
                      <div className="flex items-center gap-2">
                        <span className="text-rose-700 font-semibold">Reset all price edits?</span>
                        <button
                          type="button"
                          onClick={() => {
                            onResetCatalog();
                            setRateDrafts({});
                            setConfirmReset(false);
                            flashFeedback('Catalog reset to defaults');
                          }}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          Yes, Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-2.5 py-1 rounded border border-stone-300 text-stone-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1 hover:text-stone-900 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset Catalog Defaults</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* REVIEWS TAB */}
              {activeTab === 'reviews' && (
                <div className="max-w-3xl space-y-4">
                  <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-stone-900">
                          Customer Reviews ({reviews.length})
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Choose how many reviews appear on the homepage (default 3). Edit any review text, add your own, or remove samples anytime.
                        </p>
                      </div>
                      {onAddReview && !addingReview && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReviewId(null);
                            setReviewFormError('');
                            setReviewDraft({
                              authorName: '',
                              area: '',
                              rating: 5,
                              orderType: 'Daily Kirana',
                              comment: '',
                              createdAt: new Date().toISOString(),
                            });
                            setAddingReview(true);
                          }}
                          className="px-3.5 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Review</span>
                        </button>
                      )}
                    </div>

                    {/* Homepage Display Count Control */}
                    <div className="pt-3 border-t border-stone-100 flex flex-wrap items-end justify-between gap-3">
                      <div className="space-y-1.5">
                        <span className="text-xs font-bold text-stone-800 block">
                          Reviews Shown on Homepage
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[3, 6, 9, 12].map((preset) => {
                            const active = Number(reviewsCountDraft) === preset;
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setReviewsCountDraft(String(preset))}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#06281E] border-[#06281E] text-[#F5E1B5]'
                                    : 'bg-stone-50 border-stone-300 text-stone-700 hover:bg-stone-100'
                                }`}
                              >
                                {preset}
                              </button>
                            );
                          })}
                          <input
                            type="number"
                            min={1}
                            max={50}
                            step={1}
                            aria-label="Number of reviews shown on homepage"
                            value={reviewsCountDraft}
                            onChange={(e) => setReviewsCountDraft(e.target.value)}
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-stone-50 text-xs font-mono font-bold text-stone-900 focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const clamped = Math.max(1, Math.min(50, Math.round(Number(reviewsCountDraft) || 3)));
                          setReviewsCountDraft(String(clamped));
                          onUpdateStoreSettings({
                            reviewsDisplayCount: clamped,
                            updatedAt: new Date().toISOString(),
                          });
                          flashFeedback(`Homepage now shows ${clamped} review${clamped === 1 ? '' : 's'}`);
                        }}
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Count</span>
                      </button>
                    </div>
                  </div>

                  {/* Inline Add New Review Form */}
                  {addingReview && onAddReview && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const cleanName = reviewDraft.authorName.trim();
                        const cleanComment = reviewDraft.comment.trim();
                        if (cleanName.length < 2) {
                          setReviewFormError('Enter a name (at least 2 letters).');
                          return;
                        }
                        if (cleanComment.length < 8) {
                          setReviewFormError('Write a review message (at least 8 characters).');
                          return;
                        }
                        setReviewFormBusy(true);
                        setReviewFormError('');
                        const res = await onAddReview({
                          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                          authorName: cleanName.slice(0, 60),
                          area: reviewDraft.area.trim().slice(0, 60) || undefined,
                          rating: Math.max(1, Math.min(5, reviewDraft.rating)),
                          orderType: reviewDraft.orderType,
                          comment: cleanComment.slice(0, 600),
                          createdAt: new Date().toISOString(),
                        });
                        setReviewFormBusy(false);
                        if (!res.ok) {
                          setReviewFormError(res.errorMessage || 'Could not save review right now.');
                          return;
                        }
                        setAddingReview(false);
                        flashFeedback('Review added to homepage');
                      }}
                      className="bg-white rounded-xl border-2 border-[#06281E]/25 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-serif text-base font-bold text-stone-900">Add New Review</h4>
                        <button
                          type="button"
                          onClick={() => setAddingReview(false)}
                          className="p-1 rounded text-stone-400 hover:text-stone-700 cursor-pointer"
                          aria-label="Cancel adding review"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <label className="space-y-1">
                          <span className="font-bold text-stone-700">Customer Name *</span>
                          <input
                            type="text"
                            maxLength={60}
                            value={reviewDraft.authorName}
                            onChange={(e) => setReviewDraft((d) => ({ ...d, authorName: e.target.value }))}
                            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-stone-700">Area</span>
                          <input
                            type="text"
                            maxLength={60}
                            value={reviewDraft.area}
                            onChange={(e) => setReviewDraft((d) => ({ ...d, area: e.target.value }))}
                            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-bold text-stone-700">Order Type</span>
                          <select
                            value={reviewDraft.orderType}
                            onChange={(e) =>
                              setReviewDraft((d) => ({ ...d, orderType: e.target.value as StoreReview['orderType'] }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                          >
                            {ORDER_REVIEW_TYPES.map((type) => (
                              <option key={type} value={type}>{type}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-stone-700 mr-2">Stars:</span>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewDraft((d) => ({ ...d, rating: n }))}
                            className="p-0.5 cursor-pointer"
                            aria-label={`Set ${n} stars`}
                          >
                            <Star
                              className={`w-5 h-5 ${
                                n <= reviewDraft.rating ? 'text-[#C59B27] fill-[#C59B27]' : 'text-stone-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <label className="space-y-1 text-xs block">
                        <span className="font-bold text-stone-700">Review Text *</span>
                        <textarea
                          rows={3}
                          maxLength={600}
                          value={reviewDraft.comment}
                          onChange={(e) => setReviewDraft((d) => ({ ...d, comment: e.target.value }))}
                          className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                        />
                      </label>
                      {reviewFormError && <p className="text-xs text-rose-700 font-medium">{reviewFormError}</p>}
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={reviewFormBusy}
                          className="px-4 py-2 rounded-lg bg-[#06281E] text-[#F5E1B5] text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          {reviewFormBusy ? 'Saving...' : 'Save Review'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAddingReview(false)}
                          className="px-3.5 py-2 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {reviews.length === 0 ? (
                    <div className="bg-white rounded-xl border border-stone-200 p-8 text-center text-xs text-stone-500">
                      No reviews currently displayed.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((rev) => {
                        const isEditing = editingReviewId === rev.id;
                        if (isEditing && onSaveReview) {
                          return (
                            <form
                              key={rev.id}
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const cleanName = reviewDraft.authorName.trim();
                                const cleanComment = reviewDraft.comment.trim();
                                if (cleanName.length < 2) {
                                  setReviewFormError('Enter a name (at least 2 letters).');
                                  return;
                                }
                                if (cleanComment.length < 8) {
                                  setReviewFormError('Write a review message (at least 8 characters).');
                                  return;
                                }
                                setReviewFormBusy(true);
                                setReviewFormError('');
                                const res = await onSaveReview(rev.id, {
                                  id: rev.id,
                                  authorName: cleanName.slice(0, 60),
                                  area: reviewDraft.area.trim().slice(0, 60) || undefined,
                                  rating: Math.max(1, Math.min(5, reviewDraft.rating)),
                                  orderType: reviewDraft.orderType,
                                  comment: cleanComment.slice(0, 600),
                                  createdAt: reviewDraft.createdAt || rev.createdAt,
                                });
                                setReviewFormBusy(false);
                                if (!res.ok) {
                                  setReviewFormError(res.errorMessage || 'Could not update review right now.');
                                  return;
                                }
                                setEditingReviewId(null);
                                flashFeedback('Review saved');
                              }}
                              className="bg-white rounded-xl border-2 border-[#06281E]/30 p-4 space-y-3"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                <label className="space-y-1">
                                  <span className="font-bold text-stone-700">Customer Name *</span>
                                  <input
                                    type="text"
                                    maxLength={60}
                                    value={reviewDraft.authorName}
                                    onChange={(e) => setReviewDraft((d) => ({ ...d, authorName: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                                  />
                                </label>
                                <label className="space-y-1">
                                  <span className="font-bold text-stone-700">Area</span>
                                  <input
                                    type="text"
                                    maxLength={60}
                                    value={reviewDraft.area}
                                    onChange={(e) => setReviewDraft((d) => ({ ...d, area: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                                  />
                                </label>
                                <label className="space-y-1">
                                  <span className="font-bold text-stone-700">Order Type</span>
                                  <select
                                    value={reviewDraft.orderType}
                                    onChange={(e) =>
                                      setReviewDraft((d) => ({
                                        ...d,
                                        orderType: e.target.value as StoreReview['orderType'],
                                      }))
                                    }
                                    className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                                  >
                                    {ORDER_REVIEW_TYPES.map((type) => (
                                      <option key={type} value={type}>{type}</option>
                                    ))}
                                  </select>
                                </label>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-xs font-bold text-stone-700 mr-2">Stars:</span>
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <button
                                    key={n}
                                    type="button"
                                    onClick={() => setReviewDraft((d) => ({ ...d, rating: n }))}
                                    className="p-0.5 cursor-pointer"
                                    aria-label={`Set ${n} stars`}
                                  >
                                    <Star
                                      className={`w-5 h-5 ${
                                        n <= reviewDraft.rating ? 'text-[#C59B27] fill-[#C59B27]' : 'text-stone-300'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                              <label className="space-y-1 text-xs block">
                                <span className="font-bold text-stone-700">Review Text *</span>
                                <textarea
                                  rows={3}
                                  maxLength={600}
                                  value={reviewDraft.comment}
                                  onChange={(e) => setReviewDraft((d) => ({ ...d, comment: e.target.value }))}
                                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-stone-50"
                                />
                              </label>
                              {reviewFormError && <p className="text-xs text-rose-700 font-medium">{reviewFormError}</p>}
                              <div className="flex items-center gap-2">
                                <button
                                  type="submit"
                                  disabled={reviewFormBusy}
                                  className="px-4 py-1.5 rounded-lg bg-[#06281E] text-[#F5E1B5] text-xs font-bold cursor-pointer disabled:opacity-60"
                                >
                                  {reviewFormBusy ? 'Saving...' : 'Save Changes'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingReviewId(null)}
                                  className="px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          );
                        }

                        return (
                          <div
                            key={rev.id}
                            className="bg-white rounded-xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-stone-900">{rev.authorName}</span>
                                {rev.area && <span className="text-stone-500">· {rev.area}</span>}
                                <span className="text-stone-400">· {rev.orderType}</span>
                                {rev.isStarter && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                    Starter sample
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <Star
                                    key={n}
                                    className={`w-3.5 h-3.5 ${
                                      n <= rev.rating ? 'text-[#C59B27] fill-[#C59B27]' : 'text-stone-200'
                                    }`}
                                  />
                                ))}
                                <span className="ml-2 text-[11px] text-stone-400">
                                  {new Date(rev.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                                </span>
                              </div>
                              <p className="text-xs text-stone-700 leading-relaxed">“{rev.comment}”</p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 self-start">
                              {onSaveReview && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAddingReview(false);
                                    setReviewFormError('');
                                    setReviewDraft({
                                      authorName: rev.authorName,
                                      area: rev.area || '',
                                      rating: rev.rating,
                                      orderType: rev.orderType,
                                      comment: rev.comment,
                                      createdAt: rev.createdAt,
                                    });
                                    setEditingReviewId(rev.id);
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                              )}
                              {onDeleteReview && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteReview(rev.id);
                                    flashFeedback('Review removed');
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
                  {/* Live Order Alerts & Diagnostics Card */}
                  <div className="bg-white rounded-xl border-2 border-[#06281E]/25 p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#06281E] text-[#F5E1B5] flex items-center justify-center shrink-0">
                        <Bell className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-stone-900">
                          Instant Order Alerts (Bell + Voice + Closed-Chrome Push)
                        </h3>
                        <p className="text-xs text-stone-600 mt-0.5">
                          Hear the shop bell and spoken voice alert whenever a tab is open, and get real background Chrome notifications even when Chrome is completely closed.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          unlockOwnerAlertAudio();
                          const next = { ...alertPrefs, soundEnabled: !alertPrefs.soundEnabled };
                          setAlertPrefs(next);
                          saveOwnerAlertPrefs(next);
                          if (next.soundEnabled) playOrderAlertChime('order');
                        }}
                        className={`px-4 py-3 rounded-xl border font-bold flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          alertPrefs.soundEnabled
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                            : 'bg-stone-50 border-stone-300 text-stone-700'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 text-left">
                          {alertPrefs.soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
                          <span>Order Bell Sound</span>
                        </span>
                        <SquashToggle checked={alertPrefs.soundEnabled} onLabel="ON" offLabel="OFF" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          unlockOwnerAlertAudio();
                          const next = { ...alertPrefs, voiceEnabled: !alertPrefs.voiceEnabled };
                          setAlertPrefs(next);
                          saveOwnerAlertPrefs(next);
                          if (next.voiceEnabled) {
                            speakOrderAlert('Voice order alerts enabled for Aziz and Company.');
                          }
                        }}
                        className={`px-4 py-3 rounded-xl border font-bold flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          alertPrefs.voiceEnabled
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                            : 'bg-stone-50 border-stone-300 text-stone-700'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 text-left">
                          <MessageSquare className={`w-4 h-4 shrink-0 ${alertPrefs.voiceEnabled ? 'text-emerald-700' : 'text-stone-500'}`} />
                          <span>Voice Announcement</span>
                        </span>
                        <SquashToggle checked={alertPrefs.voiceEnabled} onLabel="ON" offLabel="OFF" />
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          unlockOwnerAlertAudio();
                          const perm = await requestBrowserNotificationPermission();
                          setNotifPerm(perm);
                          const next = { ...alertPrefs, browserEnabled: perm === 'granted' };
                          setAlertPrefs(next);
                          saveOwnerAlertPrefs(next);
                          if (perm === 'granted') {
                            sendBrowserOrderNotification('Aziz&co. Alerts Active', 'You will get popups here whenever a new order arrives.');
                          }
                        }}
                        className={`px-4 py-3 rounded-xl border font-bold flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          notifPerm === 'granted'
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                            : notifPerm === 'denied'
                              ? 'bg-rose-50 border-rose-200 text-rose-800'
                              : 'bg-amber-50 border-amber-300 text-amber-950'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 text-left">
                          <Bell className="w-4 h-4 shrink-0" />
                          <span>Chrome Tab Popups</span>
                        </span>
                        <SquashToggle
                          checked={notifPerm === 'granted'}
                          tone={notifPerm === 'denied' ? 'rose' : 'emerald'}
                          onLabel="ON"
                          offLabel={notifPerm === 'denied' ? 'BLOCKED' : notifPerm === 'unsupported' ? 'N/A' : 'ENABLE'}
                        />
                      </button>

                      <button
                        type="button"
                        disabled={pushBusy || !pushState.supported}
                        onClick={async () => {
                          unlockOwnerAlertAudio();
                          setPushBusy(true);
                          setPushMessage('');
                          try {
                            const sessionRes = supabase ? await supabase.auth.getSession() : null;
                            const token = sessionRes?.data.session?.access_token || '';
                            if (!token) {
                              setPushMessage('Please sign in with the owner email in Chrome first.');
                              return;
                            }
                            if (pushState.subscribed) {
                              await disableBackgroundPush(token);
                              const refreshed = await getBackgroundPushStatus();
                              setPushState(refreshed);
                              setPushMessage('Background push disabled on this device.');
                            } else {
                              const res = await enableBackgroundPush(token);
                              const refreshed = await getBackgroundPushStatus();
                              setPushState(refreshed);
                              setNotifPerm(refreshed.permission);
                              if (res.ok) {
                                setPushMessage('Enabled! You will now receive Chrome order alerts even when the browser is closed.');
                              } else {
                                setPushMessage(res.error || 'Could not enable background push.');
                              }
                            }
                          } finally {
                            setPushBusy(false);
                          }
                        }}
                        className={`px-4 py-3 rounded-xl border font-bold flex items-center justify-between gap-3 cursor-pointer transition-colors disabled:opacity-60 ${
                          pushState.subscribed
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                            : notifPerm === 'denied'
                              ? 'bg-rose-50 border-rose-200 text-rose-800'
                              : 'bg-amber-50 border-amber-300 text-amber-950'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 text-left min-w-0">
                          {pushBusy ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Bell className="w-4 h-4 shrink-0" />}
                          <span>Background Push (Closed Tab &amp; Chrome)</span>
                        </span>
                        <SquashToggle
                          checked={pushState.subscribed}
                          tone={notifPerm === 'denied' || pushState.invalidKey ? 'rose' : pushState.subscribed ? 'emerald' : 'amber'}
                          onLabel="ACTIVE"
                          offLabel={
                            !pushState.supported
                              ? 'N/A'
                              : notifPerm === 'denied'
                                ? 'BLOCKED'
                                : !pushState.serverConfigured
                                  ? 'SETUP'
                                  : pushState.invalidKey
                                    ? 'KEY ERROR'
                                    : pushState.permissionDenied
                                      ? 'GRANT NEEDED'
                                      : !pushState.tableReady
                                        ? 'SQL NEEDED'
                                        : 'ENABLE'
                          }
                        />
                      </button>
                    </div>

                    {pushState.supported && pushState.serverConfigured && !pushState.tableReady && (
                      <div className={`rounded-xl border-2 p-3.5 text-xs space-y-2.5 ${
                        pushState.invalidKey
                          ? 'border-rose-300 bg-rose-50 text-rose-950'
                          : 'border-amber-300 bg-amber-50 text-amber-950'
                      }`}>
                        {pushState.invalidKey ? (
                          <>
                            <div className="font-bold">Vercel Key Fix Needed:</div>
                            <p className="text-[11px] leading-relaxed text-rose-900">
                              Supabase rejected <strong>SUPABASE_SERVICE_ROLE_KEY</strong>. In <strong>Supabase → Project Settings → API</strong>, copy the secret <strong>service_role</strong> key (<code>sb_secret_</code> or legacy JWT), update it in Vercel, and <strong>Redeploy</strong>.
                            </p>
                          </>
                        ) : pushState.permissionDenied ? (
                          <>
                            <div className="font-bold">Your Vercel keys are VALID! One tiny SQL permission line left:</div>
                            <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed text-amber-900">
                              <li>Tap <strong>Copy Grant SQL</strong> below.</li>
                              <li>Open <strong>Supabase → SQL Editor → New query</strong>, paste, and press <strong>Run</strong>.</li>
                              <li>Come back here, tap <strong>Re-check</strong>, then toggle <strong>Background Push</strong> ON.</li>
                            </ol>
                          </>
                        ) : (
                          <>
                            <div className="font-bold">One-time 10-second step to turn on Closed-Tab Push:</div>
                            <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed text-amber-900">
                              <li>Tap <strong>Copy Push SQL</strong> below.</li>
                              <li>Open <strong>Supabase → SQL Editor → New query</strong>, paste, and press <strong>Run</strong> (make sure it says <em>Success</em>).</li>
                              <li>Come back here, tap <strong>Re-check</strong>, then toggle <strong>Background Push</strong> ON.</li>
                            </ol>
                          </>
                        )}
                        {(pushState.checkStatus !== undefined || pushState.checkError) && (
                          <div className="rounded-lg bg-white/80 border border-stone-300 px-2.5 py-1.5 font-mono text-[10px] text-stone-800 break-words">
                            Server check: HTTP {pushState.checkStatus ?? '?'}
                            {pushState.checkError ? ` — ${pushState.checkError}` : ''}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {!pushState.invalidKey && (
                            <button
                              type="button"
                              onClick={() => {
                                const sql = pushState.permissionDenied
                                  ? `grant usage on schema public to service_role;\ngrant all on table public.owner_push_subscriptions to service_role;\nnotify pgrst, 'reload schema';`
                                  : `create table if not exists public.owner_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text unique not null check (length(endpoint) between 20 and 2000 and endpoint ~* '^https://'),
  p256dh text not null check (length(p256dh) between 20 and 256),
  auth text not null check (length(auth) between 8 and 128),
  user_agent text check (user_agent is null or length(user_agent) <= 300),
  created_at timestamptz not null default now()
);
alter table public.owner_push_subscriptions enable row level security;
revoke all on table public.owner_push_subscriptions from anon, authenticated;
grant usage on schema public to service_role;
grant all on table public.owner_push_subscriptions to service_role;
grant select, insert, update, delete on table public.owner_push_subscriptions to authenticated;
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_az_owner') then
    drop policy if exists "Owner manages push subscriptions" on public.owner_push_subscriptions;
    execute 'create policy "Owner manages push subscriptions" on public.owner_push_subscriptions for all to authenticated using (public.is_az_owner()) with check (public.is_az_owner())';
  end if;
exception when others then
  null;
end $$;
notify pgrst, 'reload schema';`;
                                navigator.clipboard?.writeText(sql).then(
                                  () => {
                                    setSqlCopied(true);
                                    flashFeedback(pushState.permissionDenied ? 'Grant SQL copied! Paste in Supabase SQL Editor' : 'Push SQL copied! Paste in Supabase SQL Editor');
                                    window.setTimeout(() => setSqlCopied(false), 3000);
                                  },
                                  () => {
                                    setPushMessage('Could not copy automatically — please run the grant SQL in Supabase SQL Editor.');
                                  }
                                );
                              }}
                              className="px-3.5 py-2 rounded-lg bg-amber-900 hover:bg-amber-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {sqlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{sqlCopied ? 'Copied!' : pushState.permissionDenied ? 'Copy Grant SQL' : 'Copy Push SQL'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={pushBusy}
                            onClick={async () => {
                              setPushBusy(true);
                              try {
                                const refreshed = await getBackgroundPushStatus();
                                setPushState(refreshed);
                                setNotifPerm(refreshed.permission);
                                if (refreshed.tableReady) {
                                  setPushMessage('Database ready! Now tap Background Push above to turn it ON.');
                                } else if (refreshed.permissionDenied) {
                                  setPushMessage('Your Vercel key works — just run the 3-line Grant SQL in Supabase SQL Editor, then tap Re-check.');
                                } else if (refreshed.invalidKey) {
                                  setPushMessage(`Supabase key error (HTTP ${refreshed.checkStatus ?? '?'}): ${refreshed.checkError || 'Check SUPABASE_SERVICE_ROLE_KEY in Vercel and redeploy.'}`);
                                } else {
                                  setPushMessage(`Not ready yet (HTTP ${refreshed.checkStatus ?? '?'}): ${refreshed.checkError || 'Paste the copied SQL in Supabase SQL Editor and press Run.'}`);
                                }
                              } finally {
                                setPushBusy(false);
                              }
                            }}
                            className={`px-3 py-2 rounded-lg border bg-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                              pushState.invalidKey
                                ? 'border-rose-400 hover:bg-rose-100 text-rose-950'
                                : 'border-amber-400 hover:bg-amber-100 text-amber-950'
                            }`}
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${pushBusy ? 'animate-spin' : ''}`} />
                            <span>Re-check</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {pushMessage && (
                      <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-800">
                        {pushMessage}
                      </div>
                    )}

                    <div className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-[11px] leading-relaxed text-stone-600 space-y-1">
                      <p>
                        <strong>How sound works:</strong> When a tab is open in Chrome, you hear the loud <strong>shop bell + spoken voice</strong>. When Chrome is completely closed, Android/Windows plays your <strong>device notification sound</strong> (browsers block custom bell/voice while closed).
                      </p>
                      <p>
                        <strong>Not hearing sound?</strong> Check <strong>Windows Settings → System → Notifications → Google Chrome → Play a sound</strong> (turn Focus/Do Not Disturb OFF), or on Android check <strong>App info → Chrome → Notifications → Sound ON</strong>. For a loud ringtone anytime, keep <strong>Telegram</strong> alerts turned on too.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          unlockOwnerAlertAudio();
                          playOrderAlertChime('order');
                          if (alertPrefs.voiceEnabled) {
                            window.setTimeout(() => {
                              speakOrderAlert('New order received on Aziz and Company for rupees 2450.');
                            }, 700);
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-bold text-stone-800 cursor-pointer"
                      >
                        Play Bell + Voice
                      </button>
                      <button
                        type="button"
                        disabled={testingAlerts}
                        onClick={async () => {
                          unlockOwnerAlertAudio();
                          setTestingAlerts(true);
                          setTestAlertStatus(null);
                          playOrderAlertChime('order');
                          if (alertPrefs.voiceEnabled) {
                            window.setTimeout(() => {
                              speakOrderAlert('Test order alert received on Aziz and Company.');
                            }, 700);
                          }
                          const browserOk = sendBrowserOrderNotification(
                            'Test Order Alert — Aziz&co.',
                            'Bell, voice & phone popup alerts are working!'
                          );
                          try {
                            const resp = await fetch('/api/notify-owner', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ event: 'test_alert' }),
                            });
                            const data = await resp.json().catch(() => ({}));
                            setTestAlertStatus({
                              push: data?.channels?.push,
                              telegram: data?.channels?.telegram,
                              whatsapp: data?.channels?.whatsapp,
                              browser: browserOk ? 'Sent popup!' : notifPerm === 'denied' ? 'Blocked in browser settings' : 'Tap "Enable" above for popups',
                            });
                          } catch {
                            setTestAlertStatus({
                              browser: browserOk ? 'Sent popup!' : 'Not enabled yet',
                              error: 'Could not reach alert server right now.',
                            });
                          } finally {
                            setTestingAlerts(false);
                          }
                        }}
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {testingAlerts && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{testingAlerts ? 'Testing...' : 'Send Test Alert (All Channels)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={testingAlerts}
                        onClick={() => {
                          unlockOwnerAlertAudio();
                          setPushMessage('Close this tab or lock your phone now — a Chrome push alert will arrive in 5 seconds!');
                          setTestAlertStatus(null);
                          void fetch('/api/notify-owner', {
                            method: 'POST',
                            keepalive: true,
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ event: 'test_alert', delaySeconds: 5 }),
                          })
                            .then((r) => r.json().catch(() => ({})))
                            .then((data) => {
                              setTestAlertStatus({
                                push: data?.channels?.push,
                                telegram: data?.channels?.telegram,
                                whatsapp: data?.channels?.whatsapp,
                              });
                            })
                            .catch(() => {});
                        }}
                        className="px-3.5 py-2 rounded-lg border border-emerald-700/40 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 text-xs font-bold text-emerald-950 cursor-pointer"
                      >
                        Test Closed-Tab (5s)
                      </button>
                    </div>

                    {testAlertStatus && (
                      <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs space-y-1.5">
                        {testAlertStatus.browser && (
                          <div><strong>Chrome Tab Popup:</strong> {testAlertStatus.browser}</div>
                        )}
                        {testAlertStatus.push && (
                          <div className={testAlertStatus.push.status === 'sent' ? 'text-emerald-800' : 'text-amber-900'}>
                            <strong>Background Push:</strong> {testAlertStatus.push.status.toUpperCase()} — {testAlertStatus.push.detail}
                          </div>
                        )}
                        {testAlertStatus.telegram && (
                          <div className={testAlertStatus.telegram.status === 'sent' ? 'text-emerald-800' : 'text-amber-900'}>
                            <strong>Telegram:</strong> {testAlertStatus.telegram.status.toUpperCase()} — {testAlertStatus.telegram.detail}
                          </div>
                        )}
                        {testAlertStatus.whatsapp && (
                          <div className={testAlertStatus.whatsapp.status === 'sent' ? 'text-emerald-800' : 'text-stone-700'}>
                            <strong>WhatsApp:</strong> {testAlertStatus.whatsapp.status.toUpperCase()} — {testAlertStatus.whatsapp.detail}
                          </div>
                        )}
                        {testAlertStatus.error && (
                          <div className="text-rose-700">{testAlertStatus.error}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Real AI Phone Call Setup Card (Bolna / Vapi / Retell) */}
                  <div className="bg-white rounded-xl border-2 border-[#C8A152]/35 p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-[#06281E] flex items-center justify-center shrink-0">
                          <Phone className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-serif text-base font-bold text-stone-900">
                            Real AI Phone Call Agent (Bolna / Vapi / Retell)
                          </h3>
                          <p className="text-xs text-stone-600 mt-0.5">
                            Connect a real <strong>+91</strong> AI phone number so customers tap <strong>AI Call to Order</strong>, talk in their phone dialer, and their order lands straight in your <strong>Quotes</strong> tab + Telegram alert.
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                          import.meta.env.VITE_AI_ORDER_PHONE
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {import.meta.env.VITE_AI_ORDER_PHONE ? 'Connected' : 'Setup Needed'}
                      </span>
                    </div>

                    <div className="rounded-lg bg-stone-50 border border-stone-200 p-3 text-xs text-stone-700 space-y-1.5">
                      <div><strong>1.</strong> Rent an Indian <strong>+91</strong> number &amp; agent in <strong>Bolna</strong> (with Exotel/Plivo) or <strong>Vapi</strong>.</div>
                      <div><strong>2.</strong> Paste the <strong>Call Script</strong> and <strong>Webhook URL</strong> below into your agent settings.</div>
                      <div><strong>3.</strong> Paste that phone number in Vercel as <code>VITE_AI_ORDER_PHONE</code> and redeploy.</div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/api/ai-call-order`;
                          navigator.clipboard?.writeText(url).then(() => {
                            setAiCopyTarget('url');
                            window.setTimeout(() => setAiCopyTarget(null), 2000);
                          }).catch(() => {});
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer transition-colors"
                      >
                        {aiCopyTarget === 'url' ? 'Copied Webhook URL!' : 'Copy Webhook URL'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const script = [
                            'You are the polite phone order assistant for Aziz&co. (Alinagar, Jahanuma Road, Hyderabad, since 1977). Speak naturally in English, Hindi, or Urdu matching the caller.',
                            'Follow these steps strictly in order:',
                            '1. Greet warmly: "Assalamu Alaikum! Welcome to Aziz&co. What items would you like to order today?"',
                            '2. Collect every item and quantity clearly (confirm weights/packs).',
                            '3. Ask: "May I have your good name please?"',
                            '4. Ask: "Which area or location should we deliver to? (Free delivery within 5 km; charges apply after 5 km all over Hyderabad. Store pickup is also available.)"',
                            '5. Ask: "Till what time do you need this order?"',
                            '6. Ask: "Would you like Cash on Delivery or Online Payment?"',
                            '7. Call the webhook URL POST https://www.azizco.store/api/ai-call-order with JSON: { customerName, customerPhone, areaLabel, deliverySlot, deliveryMode, paymentMethod, items }.',
                            '8. Finish warmly: "Thank you! Please open the Aziz&co. website, review your items in the cart, and tap Confirm Order to place your order. Assalamu Alaikum!"',
                          ].join('\n');
                          navigator.clipboard?.writeText(script).then(() => {
                            setAiCopyTarget('script');
                            window.setTimeout(() => setAiCopyTarget(null), 2000);
                          }).catch(() => {});
                        }}
                        className="px-3.5 py-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-bold cursor-pointer transition-colors"
                      >
                        {aiCopyTarget === 'script' ? 'Copied AI Call Script!' : 'Copy AI Call Script'}
                      </button>
                    </div>
                  </div>

                  {/* Delivery Rules & Shop Map Pin Card */}
                  <div className="bg-white rounded-xl border-2 border-emerald-900/20 p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#06281E] flex items-center justify-center shrink-0">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-stone-900">
                          Delivery Rules &amp; Shop Map Pin
                        </h3>
                        <p className="text-xs text-stone-600 mt-0.5">
                          Delivery is <strong>FREE within the free radius (default 5 km)</strong>. Beyond that distance, orders are still delivered <strong>all over Hyderabad</strong> with automatic distance charges (<strong>₹10/extra km, min ₹30, max ₹300</strong>).
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1 text-xs">
                        <span className="font-bold text-stone-800 block">Minimum Online Order (₹)</span>
                        <input
                          type="number"
                          min={0}
                          max={1000000}
                          step={50}
                          value={minOrderDraft}
                          onChange={(e) => setMinOrderDraft(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                        />
                        <span className="text-[11px] text-stone-500 block">
                          Blocks checkout below this amount.
                        </span>
                      </label>

                      <label className="space-y-1 text-xs">
                        <span className="font-bold text-stone-800 block">Free Delivery Radius (km)</span>
                        <input
                          type="number"
                          min={0.5}
                          max={50}
                          step={0.5}
                          value={radiusKmDraft}
                          onChange={(e) => setRadiusKmDraft(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono bg-stone-50 border border-stone-300 rounded-lg focus:ring-2 focus:ring-emerald-800 focus:outline-none"
                        />
                        <span className="text-[11px] text-stone-500 block">
                          Beyond this distance, Hyderabad delivery charges apply automatically.
                        </span>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-stone-800">
                        Exact Shop Location Pin
                      </div>
                      <DeliveryMapPicker
                        mode="shop"
                        heightClass="h-[220px]"
                        shopLat={shopLatDraft}
                        shopLng={shopLngDraft}
                        radiusKm={Math.max(0.5, Math.min(50, Number(radiusKmDraft) || 5))}
                        value={{
                          lat: shopLatDraft,
                          lng: shopLngDraft,
                          distanceKm: 0,
                          mapUrl: buildGoogleMapsPinUrl(shopLatDraft, shopLngDraft),
                        }}
                        onChange={(pin) => {
                          setShopLatDraft(pin.lat);
                          setShopLngDraft(pin.lng);
                        }}
                      />
                      <p className="text-[11px] text-stone-500 font-mono">
                        Pin: {shopLatDraft.toFixed(6)}, {shopLngDraft.toFixed(6)}
                      </p>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const parsedMin = Math.max(0, Math.min(1000000, Math.round(Number(minOrderDraft) || 0)));
                          const parsedRadius = Math.max(
                            0.5,
                            Math.min(50, Math.round((Number(radiusKmDraft) || 5) * 10) / 10)
                          );
                          setMinOrderDraft(String(parsedMin));
                          setRadiusKmDraft(String(parsedRadius));
                          onUpdateStoreSettings({
                            minOnlineOrder: parsedMin,
                            deliveryRadiusKm: parsedRadius,
                            shopLat: Number(shopLatDraft.toFixed(6)),
                            shopLng: Number(shopLngDraft.toFixed(6)),
                            updatedAt: new Date().toISOString(),
                          });
                          flashFeedback(
                            `Saved: min ₹${parsedMin.toLocaleString('en-IN')}, radius ${parsedRadius} km & shop pin`
                          );
                        }}
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Delivery Rules</span>
                      </button>
                    </div>
                  </div>

                  {/* GST & Discount Billing Controls */}
                  <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                    <div>
                      <h3 className="font-serif text-base font-bold text-stone-900">
                        GST &amp; Discount Controls
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Atta &amp; Pulses automatically stay at <strong>0% GST</strong>. Everything else uses the default rate below (you can override GST % per item inside Rates).
                      </p>
                      <p className="text-[11px] font-mono text-stone-600 mt-1">
                        GSTIN: {SHOP_INFO.gstin} · FSSAI Reg: {SHOP_INFO.fssai}
                      </p>
                    </div>

                    <label className="flex items-start justify-between gap-4 cursor-pointer pt-1">
                      <div>
                        <span className="text-xs sm:text-sm font-semibold text-stone-900 block">
                          Enable GST on Bills
                        </span>
                        <span className="text-[11px] text-stone-500 block">
                          Turn off to issue bills without GST.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={storeSettings.gstEnabled}
                        onChange={(e) => {
                          onUpdateStoreSettings({
                            gstEnabled: e.target.checked,
                            updatedAt: new Date().toISOString()
                          });
                          flashFeedback(e.target.checked ? 'GST billing enabled' : 'GST billing disabled');
                        }}
                        className="mt-1 w-4 h-4 accent-[#06281E] shrink-0"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-stone-100">
                      <label className="space-y-1">
                        <span className="font-semibold text-stone-700">Default GST Rate (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={28}
                          step={0.5}
                          value={defaultGstDraft}
                          onChange={(e) => setDefaultGstDraft(e.target.value)}
                          className="w-full px-3 py-2 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-stone-700">Bill Discount Type</span>
                        <select
                          value={storeDiscountTypeDraft}
                          onChange={(e) => setStoreDiscountTypeDraft(e.target.value as 'none' | 'percent' | 'flat')}
                          className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                        >
                          <option value="none">No discount</option>
                          <option value="percent">Percent (%) off bill</option>
                          <option value="flat">Flat (₹) off bill</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold text-stone-700">
                          {storeDiscountTypeDraft === 'percent' ? 'Discount (%)' : 'Discount (₹)'}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={storeDiscountTypeDraft === 'percent' ? 100 : undefined}
                          disabled={storeDiscountTypeDraft === 'none'}
                          value={storeDiscountValueDraft}
                          onChange={(e) => setStoreDiscountValueDraft(e.target.value)}
                          placeholder="0"
                          className="w-full px-3 py-2 font-mono tabular-nums bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E] disabled:opacity-50"
                        />
                      </label>
                    </div>

                    {(() => {
                      const sampleRate = Math.max(0, Number(defaultGstDraft) || 0);
                      const sampleGst = storeSettings.gstEnabled ? Math.round(3000 * (sampleRate / 100)) : 0;
                      const sampleBefore = 3000 + sampleGst;
                      const rawD = Math.max(0, Number(storeDiscountValueDraft) || 0);
                      const sampleDisc =
                        storeDiscountTypeDraft === 'percent'
                          ? Math.round(sampleBefore * (Math.min(100, rawD) / 100))
                          : storeDiscountTypeDraft === 'flat'
                          ? Math.min(sampleBefore, Math.round(rawD))
                          : 0;
                      const sampleTotal = Math.max(0, sampleBefore - sampleDisc);
                      return (
                        <div className="bg-stone-50 rounded-lg border border-stone-200 px-3 py-2 text-[11px] text-stone-700 font-mono flex flex-wrap items-center justify-between gap-2">
                          <span>Example (₹3,000 taxable order): ₹3,000 + ₹{sampleGst} GST − ₹{sampleDisc} discount</span>
                          <span className="font-bold text-[#06281E]">= ₹{sampleTotal.toLocaleString('en-IN')}</span>
                        </div>
                      );
                    })()}

                    <div>
                      <button
                        type="button"
                        onClick={handleSaveGstDiscountSettings}
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer"
                      >
                        Save GST &amp; Discount
                      </button>
                    </div>
                  </div>

                  {/* Offer Popup Poster */}
                  <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-base font-bold text-stone-900">
                          Offer Popup Poster
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Upload an offer photo or flyer. It pops up when customers open the site (with an easy <strong>X</strong> button to close) and also appears inside Store Updates.
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0 ${
                          storeSettings.offerPopupEnabled && storeSettings.offerPopupImage
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {storeSettings.offerPopupEnabled && storeSettings.offerPopupImage ? 'Live' : 'Off'}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-start">
                      <div className="w-full sm:w-36 aspect-square rounded-xl border border-dashed border-stone-300 bg-[#FAF9F5] overflow-hidden flex items-center justify-center shrink-0">
                        {offerImageDraft ? (
                          <img
                            src={offerImageDraft}
                            alt="Offer poster preview"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="text-center px-3 text-[11px] text-stone-400">
                            <ImagePlus className="w-6 h-6 mx-auto mb-1 text-stone-300" />
                            <span>No poster yet</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 w-full space-y-3 text-xs">
                        <input
                          ref={offerFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleOfferPosterPick}
                          className="hidden"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={offerPhotoBusy}
                            onClick={() => offerFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EBF3EE] hover:bg-emerald-100 text-[#06281E] font-bold cursor-pointer disabled:opacity-60"
                          >
                            {offerPhotoBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            <span>{offerImageDraft ? 'Replace Poster Photo' : 'Upload Poster Photo'}</span>
                          </button>
                          {offerImageDraft && (
                            <button
                              type="button"
                              onClick={handleRemoveOfferPoster}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <label className="block space-y-1">
                          <span className="font-semibold text-stone-700">Short Caption (Optional)</span>
                          <input
                            type="text"
                            maxLength={80}
                            value={offerTitleDraft}
                            onChange={(e) => setOfferTitleDraft(e.target.value)}
                            placeholder="e.g. Weekend Dry Fruits Special Offer"
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>

                        <label className="block space-y-1">
                          <span className="font-semibold text-stone-700">When Visitor Taps Poster</span>
                          <select
                            value={offerLinkDraft}
                            onChange={(e) => setOfferLinkDraft(e.target.value as OfferPopupLinkPage)}
                            className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          >
                            <option value="daily">Open Retail Shopping</option>
                            <option value="functions">Open Functions &amp; Events</option>
                            <option value="budget">Open Budget List</option>
                            <option value="quote">Open Event Quote Form</option>
                            <option value="none">Just show poster (no button)</option>
                          </select>
                        </label>

                        <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                          <span className="font-semibold text-stone-800">Show popup when site opens</span>
                          <input
                            type="checkbox"
                            checked={offerEnabledDraft}
                            disabled={!offerImageDraft}
                            onChange={(e) => setOfferEnabledDraft(e.target.checked)}
                            className="w-4 h-4 accent-[#06281E] shrink-0 disabled:opacity-40"
                          />
                        </label>

                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={handleSaveOfferPopup}
                            className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer"
                          >
                            Save Offer Popup
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Store Reels Videos (up to 3 — auto-shown after How to Order in 3 Easy Steps) */}
                  <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2">
                          <Film className="w-4 h-4 text-[#06281E]" />
                          <span>Store Reels Videos (Up to 3)</span>
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Upload MP4/WebM/MOV videos or paste Instagram Reel links. As soon as you save at least 1 video, the Reels section appears automatically after <strong>How to Order in 3 Easy Steps</strong>.
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0 ${
                          (storeSettings.reelVideos || []).filter((r) => r && r.url).length > 0
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {(storeSettings.reelVideos || []).filter((r) => r && r.url).length > 0
                          ? `Live (${(storeSettings.reelVideos || []).filter((r) => r && r.url).length}/3)`
                          : 'Hidden'}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {reelsDraft.map((reel, idx) => (
                        <div
                          key={reel.id || `slot-${idx}`}
                          className="rounded-xl border border-stone-200 bg-[#FAF9F5] p-3.5 space-y-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#06281E]">Reel {idx + 1}</span>
                            <div className="flex items-center gap-2">
                              <input
                                ref={(el) => {
                                  reelFileRefs.current[idx] = el;
                                }}
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                onChange={(e) => void handleReelFilePick(idx, e)}
                                className="hidden"
                              />
                              <button
                                type="button"
                                disabled={reelUploadingSlot === idx}
                                onClick={() => reelFileRefs.current[idx]?.click()}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EBF3EE] hover:bg-emerald-100 text-[#06281E] font-bold cursor-pointer disabled:opacity-60"
                              >
                                {reelUploadingSlot === idx ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5" />
                                )}
                                <span>{reel.url ? 'Replace Video' : 'Upload Video'}</span>
                              </button>
                              {(reel.url || reel.caption) && (
                                <button
                                  type="button"
                                  onClick={() => handleClearReelSlot(idx)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Clear</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <label className="block space-y-1">
                              <span className="font-semibold text-stone-700">Video / Instagram Reel Link</span>
                              <input
                                type="url"
                                value={reel.url}
                                onChange={(e) =>
                                  setReelsDraft((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, url: e.target.value } : it))
                                  )
                                }
                                placeholder="https://www.instagram.com/reel/..."
                                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                              />
                            </label>
                            <label className="block space-y-1">
                              <span className="font-semibold text-stone-700">Short Caption (Optional)</span>
                              <input
                                type="text"
                                maxLength={80}
                                value={reel.caption || ''}
                                onChange={(e) =>
                                  setReelsDraft((prev) =>
                                    prev.map((it, i) => (i === idx ? { ...it, caption: e.target.value } : it))
                                  )
                                }
                                placeholder="e.g. Fresh Dry Fruits Unpacking"
                                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-stone-500">
                        Tip: If uploading files for the first time, run the latest SQL update in Supabase.
                      </span>
                      <button
                        type="button"
                        onClick={handleSaveReels}
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer"
                      >
                        Save Reel Videos
                      </button>
                    </div>
                  </div>

                  {/* Shop Notice & Delivery Toggles */}
                  <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                    <div>
                      <h3 className="font-serif text-base font-bold text-stone-900">
                        Store Notice &amp; Delivery Controls
                      </h3>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Show a quick note to shoppers or pause same-day delivery when the counter is busy.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-stone-700 block">
                        Today&apos;s Shop Notice (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={noticeDraft}
                        onChange={(e) => setNoticeDraft(e.target.value)}
                        placeholder="e.g. Closed 1:00–2:30 PM for Jumma · Orders resume after"
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleSaveNotice}
                          className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer"
                        >
                          Save Notice
                        </button>
                        {storeSettings.noticeBanner && (
                          <button
                            type="button"
                            onClick={() => {
                              setNoticeDraft('');
                              onUpdateStoreSettings({ noticeBanner: '', updatedAt: new Date().toISOString() });
                              flashFeedback('Shop notice cleared');
                            }}
                            className="px-3 py-2 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-100 space-y-3">
                      <label className="flex items-start justify-between gap-4 cursor-pointer">
                        <div>
                          <span className="text-xs sm:text-sm font-semibold text-stone-900 block">
                            Pause Same-Day Delivery Slots
                          </span>
                          <span className="text-[11px] text-stone-500 block">
                            Hides &quot;Today&quot; delivery slots at checkout and sets earliest slot to Tomorrow Morning.
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={storeSettings.sameDayPaused}
                          onChange={(e) => {
                            onUpdateStoreSettings({
                              sameDayPaused: e.target.checked,
                              updatedAt: new Date().toISOString()
                            });
                            flashFeedback(e.target.checked ? 'Same-day delivery paused' : 'Same-day delivery active');
                          }}
                          className="mt-1 w-4 h-4 accent-[#06281E] shrink-0"
                        />
                      </label>

                      <label className="flex items-start justify-between gap-4 cursor-pointer pt-2 border-t border-stone-100">
                        <div>
                          <span className="text-xs sm:text-sm font-semibold text-stone-900 block">
                            Pause Online Ordering Temporarily
                          </span>
                          <span className="text-[11px] text-stone-500 block">
                            Shoppers can still browse items and rates, but checkout asks them to call or visit the store.
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={storeSettings.onlineOrderingPaused}
                          onChange={(e) => {
                            onUpdateStoreSettings({
                              onlineOrderingPaused: e.target.checked,
                              updatedAt: new Date().toISOString()
                            });
                            flashFeedback(e.target.checked ? 'Online ordering paused' : 'Online ordering resumed');
                          }}
                          className="mt-1 w-4 h-4 accent-rose-600 shrink-0"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Owner Account / Security */}
                  {isCloudAuthMode ? (
                    <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3">
                      <div>
                        <h3 className="font-serif text-base font-bold text-stone-900">
                          Owner Account &amp; Cloud Sync
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Signed in as <strong className="text-stone-800">{ownerEmail}</strong>.
                        </p>
                      </div>
                      <p className={`text-xs px-3 py-2 rounded-lg border ${cloudReady ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                        {cloudReady
                          ? 'Live database connected — orders, quotes, prices, stock, and notices sync across all devices automatically.'
                          : 'Database tables not detected yet — copy the Setup SQL below and run it in Supabase SQL Editor once to activate cross-device sync.'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {!cloudReady && (
                          <button
                            type="button"
                            onClick={handleCopySetupSql}
                            className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Setup SQL</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-800 cursor-pointer"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleChangePin} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                      <div>
                        <h3 className="font-serif text-base font-bold text-stone-900">
                          Change Owner PIN
                        </h3>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Replace the default PIN with your own 4–8 digit passcode.
                        </p>
                      </div>

                      {pinChangeMsg && (
                        <div
                          className={`text-xs px-3 py-2 rounded-lg border font-medium ${
                            pinChangeMsg.type === 'ok'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          {pinChangeMsg.text}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Current PIN</span>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={8}
                            value={currentPinDraft}
                            onChange={(e) => {
                              setCurrentPinDraft(e.target.value.replace(/\D/g, ''));
                              setPinChangeMsg(null);
                            }}
                            className="w-full px-3 py-2 font-mono bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">New PIN</span>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={8}
                            value={newPinDraft}
                            onChange={(e) => {
                              setNewPinDraft(e.target.value.replace(/\D/g, ''));
                              setPinChangeMsg(null);
                            }}
                            className="w-full px-3 py-2 font-mono bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="font-semibold text-stone-700">Confirm New PIN</span>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={8}
                            value={confirmPinDraft}
                            onChange={(e) => {
                              setConfirmPinDraft(e.target.value.replace(/\D/g, ''));
                              setPinChangeMsg(null);
                            }}
                            className="w-full px-3 py-2 font-mono bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#06281E] hover:bg-[#0b3e2f] text-[#F5E1B5] text-xs font-bold cursor-pointer"
                      >
                        Update PIN
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {lightboxQuote?.attachedListPhoto && (
        <BillPhotoLightbox
          isOpen={Boolean(lightboxQuote)}
          onClose={() => setLightboxQuote(null)}
          imageUrl={lightboxQuote.attachedListPhoto}
          title={`Bill Photo · ${lightboxQuote.id}`}
          subtitle={`${lightboxQuote.fullName} · ${lightboxQuote.phoneNumber} · ${lightboxQuote.guestCount} guests`}
          digitalBillText={lightboxQuote.customGroceryList}
          downloadName={`azizco-bill-${lightboxQuote.id}.jpg`}
        />
      )}
    </div>
  );
};
