export type ProductCategory = 
  | 'all'
  | 'flour-grains'
  | 'oils-ghee'
  | 'spices-masalas'
  | 'pulses-staples'
  | 'pantry-snacks'
  | 'wedding-bulk'
  | 'dry-fruits';

export interface Product {
  id: string;
  name: string;
  shortName?: string;
  subtitle?: string;
  regionalName?: string;
  category: ProductCategory;
  packageSize: string;
  packBadge?: string;
  unit: string;
  price: number;
  mrp: number;
  pricePending?: boolean;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  isBulk: boolean;
  bestSeller?: boolean;
  bulkTierInfo?: string;
  image: string;
  backImage?: string;
  galleryImages?: string[];
  description: string;
  origin?: string;
  brand?: string;
  shelfLife?: string;
  ingredients?: string;
  weddingRecommended?: boolean;
  gstRate?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface BulkEstimationItem {
  name: string;
  category: string;
  recommendedQty: number;
  unit: string;
  approxRate: number;
  approxTotal: number;
  packingSpec: string;
}

export interface BulkEstimationResult {
  guestCount: number;
  eventType: string;
  includeDessert: boolean;
  items: BulkEstimationItem[];
  estimatedTotal: number;
}

export interface QuoteFormData {
  fullName: string;
  phoneNumber: string;
  email: string;
  eventDate: string;
  guestCount: number;
  menuType: string;
  deliveryLocation: string;
  customGroceryList: string;
  preferredCallTime: string;
  urgentDispatch: boolean;
}

export type OrderStatus = 'Confirmed' | 'Packing at Godown' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export interface OrderGstBreakdown {
  zeroRatedSubtotal: number;
  taxableSubtotal: number;
  gstRate: number;
}

export interface Order {
  id: string;
  userId?: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  gstEnabled?: boolean;
  gstAmount?: number;
  gstBreakdown?: OrderGstBreakdown;
  discountType?: 'none' | 'percent' | 'flat';
  discountValue?: number;
  discountAmount?: number;
  discountLabel?: string;
  grandTotal: number;
  deliveryMode: 'delivery' | 'pickup';
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  areaLabel?: string;
  pincode?: string;
  deliverySlot: string;
  paymentMethod: 'cod' | 'upi' | 'credit';
  paymentStatus?: 'paid' | 'pending' | 'cod';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  orderNotes?: string;
  status: OrderStatus;
  estimatedDelivery: string;
  cancelledAt?: string;
  cancelledBy?: 'customer' | 'owner';
  cancellationReason?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  deliveryDistanceKm?: number;
  deliveryMapUrl?: string;
}

export interface StoreReview {
  id: string;
  authorName: string;
  area?: string;
  rating: number;
  orderType: 'Daily Kirana' | 'Dry Fruits' | 'Function & Event Supply' | 'Wholesale Order';
  comment: string;
  createdAt: string;
  isStarter?: boolean;
}

export type OfferPopupLinkPage = 'none' | 'daily' | 'functions' | 'budget' | 'quote';

export interface ReelVideoItem {
  id: string;
  url: string;
  caption?: string;
  posterUrl?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  ownerPin: string;
  noticeBanner: string;
  sameDayPaused: boolean;
  onlineOrderingPaused: boolean;
  gstEnabled: boolean;
  defaultGstRate: number;
  discountType: 'none' | 'percent' | 'flat';
  discountValue: number;
  offerPopupEnabled?: boolean;
  offerPopupImage?: string;
  offerPopupTitle?: string;
  offerPopupLinkPage?: OfferPopupLinkPage;
  offerPopupUpdatedAt?: string;
  reelVideos?: ReelVideoItem[];
  minOnlineOrder?: number;
  deliveryRadiusKm?: number;
  shopLat?: number;
  shopLng?: number;
  reviewsDisplayCount?: number;
  updatedAt?: string;
}

export interface WeddingQuoteRecord {
  id: string;
  userId?: string;
  createdAt: string;
  fullName: string;
  phoneNumber: string;
  eventDate: string;
  guestCount: number;
  menuType: string;
  deliveryLocation: string;
  customGroceryList: string;
  urgentDispatch: boolean;
  status: 'Received' | 'Approved' | 'Dispatched';
  estimatedCost: number;
  attachedListPhoto?: string;
  source?: 'manual' | 'scanned-photo';
}

export interface ScannedListItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  notes?: string;
  uncertain: boolean;
  checked: boolean;
}

export interface CustomerProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  deliveryLocation: string;
  wishlist: string[];
  updatedAt?: string;
}


