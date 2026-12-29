import type { Timestamp } from 'firebase/firestore';

export type CategoryId = string;
export type CurrencyCode = 'BDT' | 'USD' | 'EUR' | 'GBP' | 'INR' | 'AED';
export type LanguageCode = 'en' | 'bn';
export type ThemeMode = 'dark' | 'light';

/**
 * STRICT SINGLE-OWNER ROLE MODEL
 * Exactly two roles exist in BX MOBILE ZONE:
 * - 'customer': Standard storefront shoppers & service clients
 * - 'super_admin': Website owner inside the separate /bx-control-center portal
 * No provider, vendor, seller, or multi-vendor roles exist.
 */
export type UserRole = 'customer' | 'super_admin';

export type ServiceMode = 'in-person' | 'remote' | 'hybrid';
export type ServiceStatus = 'draft' | 'published' | 'inactive' | 'archived';
export type ItemType = 'physical' | 'digital' | 'service' | 'rental' | 'credit' | 'license' | 'firmware';
export type AvailabilityStatus = 'in_stock' | 'out_of_stock' | 'preorder' | 'on_demand';
export type ProductStatus = 'draft' | 'published' | 'archived';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'ready_for_delivery'
  | 'service_in_progress'
  | 'completed'
  | 'closed'
  | 'cancelled'
  | 'rejected'
  | 'disputed'
  | 'refunded';

export type PaymentMethod =
  | 'bkash_sandbox'
  | 'nagad_sandbox'
  | 'rocket_sandbox'
  | 'upay_sandbox'
  | 'cellfin_sandbox'
  | 'bank_transfer_bd'
  | 'sslcommerz_sandbox'
  | 'card_sandbox'
  | 'stripe_sandbox'
  | 'pay_on_completion';

export interface BdMfsAccountConfig {
  enabled: boolean;
  accountNumber: string;
  accountType: 'Personal' | 'Merchant' | 'Agent';
}

export interface BdBankConfig {
  enabled: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch?: string;
  routingNumber?: string;
}

export interface BdPaymentSettings {
  bkash?: BdMfsAccountConfig;
  nagad?: BdMfsAccountConfig;
  rocket?: BdMfsAccountConfig;
  upay?: BdMfsAccountConfig;
  cellfin?: BdMfsAccountConfig;
  bank?: BdBankConfig;
  sslcommerzEnabled?: boolean;
  cardEnabled?: boolean;
  stripeEnabled?: boolean;
  payOnCompletionEnabled?: boolean;
  instructionsEn?: string;
  instructionsBn?: string;
}

export type DepositPaymentMethod = Exclude<PaymentMethod, 'pay_on_completion'>;
export type DepositStatus = 'pending' | 'approved' | 'rejected';

export type PaymentStatus = 'sandbox_pending' | 'sandbox_authorized' | 'failed' | 'refunded';

export type AccountSection =
  | 'overview'
  | 'wallet'
  | 'profile'
  | 'orders'
  | 'order-detail'
  | 'wishlist'
  | 'cart'
  | 'addresses'
  | 'notifications'
  | 'support'
  | 'security';

export type AdminSection =
  | 'login'
  | 'dashboard'
  | 'categories'
  | 'products'
  | 'services'
  | 'orders'
  | 'customers'
  | 'payments'
  | 'deposits'
  | 'refunds'
  | 'reviews'
  | 'support'
  | 'analytics'
  | 'content'
  | 'coupons'
  | 'inventory'
  | 'notifications'
  | 'settings'
  | 'audit-logs';

export type AppRoute =
  // Public Customer Storefront
  | { page: 'home' }
  | { page: 'shop'; category?: string; subcategory?: string; query?: string; dealsOnly?: boolean }
  | { page: 'categories' }
  | { page: 'category-detail'; slug: string }
  | { page: 'products'; category?: string; query?: string }
  | { page: 'product-detail'; slug: string }
  | { page: 'services'; category?: string; query?: string }
  | { page: 'service-detail'; slug: string }
  | { page: 'search'; query?: string }
  | { page: 'deals' }
  | { page: 'deposit' }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderNumber: string }
  | { page: 'booking'; serviceId: string; packageIndex?: number }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'faq' }
  | { page: 'privacy-policy' }
  | { page: 'terms' }
  | { page: 'refund-policy' }
  | { page: 'shipping-policy' }
  // Customer Authentication & Account
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'forgot-password' }
  | { page: 'account'; section: AccountSection; orderId?: string }
  // Separate Super Admin Portal (/bx-control-center)
  | { page: 'admin'; section: AdminSection };

export interface CategoryRecord {
  id: string;
  slug: string;
  parentId?: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  icon?: string;
  imageUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  provenance?: 'verified_reference_structure' | 'proposed_category' | 'custom';
  order: number;
  published?: boolean;
  active: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SubcategoryRecord {
  id: string;
  categoryId: string;
  parentId?: string;
  slug?: string;
  nameEn: string;
  nameBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  order: number;
  published: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductVariantOption {
  label: string;
  priceBdt: number;
  stock?: number;
  sku?: string;
}

export interface RentalDurationOption {
  label: string;
  hours: number;
  priceBdt: number;
}

export interface ProductRecord {
  id: string;
  slug?: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn: string;
  descriptionBn?: string;
  categoryId: string;
  subcategoryId?: string;
  subcategoryName?: string;
  itemType: ItemType;
  brand?: string;
  sku?: string;
  priceBdt: number;
  salePriceBdt?: number;
  discountPercent?: number;
  currency?: CurrencyCode;
  stock?: number;
  lowStockThreshold?: number;
  availability: AvailabilityStatus;
  deliveryEstimate?: string;
  imageUrls?: string[];
  variants?: ProductVariantOption[];
  rentalDurations?: RentalDurationOption[];
  attributes?: Record<string, string>;
  tags?: string[];
  keywords?: string[];
  seoTitle?: string;
  seoDescription?: string;
  status: ProductStatus;
  published: boolean;
  featured?: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServicePackage {
  name: string;
  priceBdt: number;
  deliveryDays: number;
  summary: string;
}

export interface ServiceRecord {
  id: string;
  slug?: string;
  categoryId: string;
  subcategory: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn: string;
  descriptionBn?: string;
  instructions?: string;
  requirements?: string;
  basePriceBdt: number;
  deliveryDays: number;
  durationLabel?: string;
  serviceMode: ServiceMode;
  availability?: AvailabilityStatus;
  imageUrl?: string;
  ratingAvg?: number;
  ratingCount?: number;
  status: ServiceStatus;
  featured?: boolean;
  packages?: ServicePackage[];
  createdBy?: string;
  updatedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  country?: string;
  language: LanguageCode;
  currency: CurrencyCode;
  role: UserRole;
  walletBalanceBdt?: number;
  accountStatus?: 'active' | 'suspended';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SavedAddressRecord {
  id: string;
  ownerId: string;
  label: string;
  country: string;
  city: string;
  street: string;
  postalCode?: string;
  phone?: string;
  createdAt?: Timestamp;
}

export interface SavedDeviceRecord {
  id: string;
  ownerId: string;
  brand: string;
  model: string;
  osVersion?: string;
  notes?: string;
  createdAt?: Timestamp;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'refund' | 'support' | 'system';
  read: boolean;
  createdAt?: Timestamp;
}

export interface WishlistItemRecord {
  id: string;
  ownerId: string;
  itemId: string;
  itemType: 'product' | 'service';
  title: string;
  priceBdt: number;
  imageUrl?: string;
  createdAt?: Timestamp;
}

export interface CartItem {
  key: string;
  itemId: string;
  itemType: ItemType;
  title: string;
  categoryId: string;
  variantLabel?: string;
  unitPriceBdt: number;
  quantity: number;
  imageUrl?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  serviceId: string;
  serviceTitle: string;
  categoryId: string;
  packageName: string;
  subtotalBdt: number;
  discountBdt?: number;
  shippingBdt?: number;
  taxBdt?: number;
  priceBdt: number;
  couponCode?: string;
  currency: CurrencyCode;
  displayAmount: number;
  bookingDate: string;
  deliveryEstimate?: string;
  customerNotes?: string;
  adminInternalNote?: string;
  adminCustomerNote?: string;
  deviceInfo?: string;
  serviceAddress?: string;
  contactPhone?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentMode: 'sandbox';
  status: OrderStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItemSnapshotRecord {
  id: string;
  orderId: string;
  customerId: string;
  itemId: string;
  itemType: ItemType;
  titleSnapshot: string;
  variantSnapshot?: string;
  skuSnapshot?: string;
  unitPriceBdt: number;
  quantity: number;
  subtotalBdt: number;
  createdAt?: Timestamp;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber?: string;
  customerId: string;
  method: PaymentMethod;
  amountBdt: number;
  currency: CurrencyCode;
  status: PaymentStatus;
  mode: 'sandbox';
  reference?: string;
  senderNumber?: string;
  trxId?: string;
  gatewayPayloadNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WalletDepositRecord {
  id: string;
  depositNumber: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  method: DepositPaymentMethod;
  amountBdt: number;
  currency: CurrencyCode;
  senderNumber?: string;
  trxId?: string;
  customerNote?: string;
  status: DepositStatus;
  mode: 'sandbox';
  adminNote?: string;
  reviewedBy?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  orderNumber?: string;
  customerId: string;
  amountBdt: number;
  reason: string;
  status: 'requested' | 'approved' | 'processed' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderHistoryRecord {
  id: string;
  orderId: string;
  status: OrderStatus;
  note: string;
  actorId: string;
  createdAt?: Timestamp;
}

export interface OrderMessageRecord {
  id: string;
  orderId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt?: Timestamp;
}

export interface ReviewRecord {
  id: string;
  orderId: string;
  itemId: string;
  itemType: 'product' | 'service';
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  status?: 'published' | 'hidden';
  createdAt?: Timestamp;
}

export interface SupportTicketRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  orderId?: string;
  type: 'support' | 'dispute' | 'refund' | 'contact';
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  adminResponse?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CouponRecord {
  id: string;
  code: string;
  description?: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderBdt?: number;
  maxUses?: number;
  usedCount: number;
  active: boolean;
  expiresAt?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InventoryRecord {
  id: string;
  productId: string;
  productTitle: string;
  sku?: string;
  quantity: number;
  lowStockThreshold: number;
  status: AvailabilityStatus;
  note?: string;
  updatedAt?: Timestamp;
}

export interface SiteSettingsRecord {
  siteName?: string;
  logoUrl?: string;
  faviconUrl?: string;
  supportEmail?: string;
  supportPhone?: string;
  defaultCurrency: CurrencyCode;
  defaultLanguage: LanguageCode;
  shippingFlatBdt?: number;
  taxPercent?: number;
  enableExchangeConversion?: boolean;
  verifiedRatesFromBdt?: Partial<Record<CurrencyCode, number>>;
  heroEyebrowEn?: string;
  heroEyebrowBn?: string;
  heroTitleEn?: string;
  heroTitleBn?: string;
  heroSubtitleEn?: string;
  heroSubtitleBn?: string;
  announcementEn?: string;
  announcementBn?: string;
  aboutEn?: string;
  aboutBn?: string;
  seoDescription?: string;
  bdPayments?: BdPaymentSettings;
  paymentMode: 'sandbox';
  updatedAt?: Timestamp;
}

export type PlatformSettingsRecord = SiteSettingsRecord;

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: Timestamp;
}
