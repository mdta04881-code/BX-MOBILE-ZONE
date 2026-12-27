import type { Timestamp } from 'firebase/firestore';

export type CategoryId = string;
export type CurrencyCode = 'BDT' | 'USD' | 'EUR' | 'GBP' | 'INR' | 'AED';
export type LanguageCode = 'en' | 'bn';
export type ThemeMode = 'dark' | 'light';
export type UserRole = 'customer' | 'provider' | 'admin';
export type ServiceMode = 'in-person' | 'remote' | 'hybrid';
export type ServiceStatus = 'pending' | 'approved' | 'rejected' | 'inactive';
export type ItemType = 'physical' | 'digital' | 'service' | 'rental' | 'credit' | 'license' | 'firmware';
export type AvailabilityStatus = 'in_stock' | 'out_of_stock' | 'preorder' | 'on_demand';
export type ProductStatus = 'draft' | 'pending' | 'published' | 'archived' | 'rejected';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'assigned'
  | 'in_progress'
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
  | 'card_sandbox'
  | 'stripe_sandbox'
  | 'pay_on_completion';

export type PaymentStatus = 'sandbox_pending' | 'sandbox_authorized' | 'refunded';

export type AppRoute =
  | { page: 'home' }
  | { page: 'categories' }
  | { page: 'services'; category?: string; subcategory?: string; query?: string }
  | { page: 'service-detail'; serviceId: string }
  | { page: 'product-detail'; productId: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderNumber: string }
  | { page: 'providers' }
  | { page: 'provider-profile'; providerId: string }
  | { page: 'become-provider' }
  | { page: 'booking'; serviceId: string; packageIndex?: number }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'help' }
  | { page: 'faq' }
  | { page: 'terms' }
  | { page: 'privacy' }
  | { page: 'refund' }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'forgot-password' }
  | { page: 'dashboard'; section?: 'customer' | 'provider' | 'admin'; tab?: string };

export interface CategoryRecord {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  icon?: string;
  imageUrl?: string;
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
  discountPercent?: number;
  stock?: number;
  lowStockThreshold?: number;
  availability: AvailabilityStatus;
  deliveryEstimate?: string;
  imageUrls?: string[];
  variants?: ProductVariantOption[];
  rentalDurations?: RentalDurationOption[];
  providerId?: string;
  providerName?: string;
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
  providerId: string;
  providerName: string;
  categoryId: string;
  subcategory: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn: string;
  descriptionBn?: string;
  basePriceBdt: number;
  deliveryDays: number;
  serviceMode: ServiceMode;
  country?: string;
  imageUrl?: string;
  ratingAvg?: number;
  ratingCount?: number;
  status: ServiceStatus;
  isDemo?: boolean;
  packages?: ServicePackage[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicProviderRecord {
  id: string;
  ownerId: string;
  businessName: string;
  headline?: string;
  bio?: string;
  country: string;
  city?: string;
  categories: string[];
  skills?: string[];
  verified: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  completedJobs?: number;
  responseTime?: string;
  available: boolean;
  isDemo?: boolean;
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
  type: 'order' | 'provider' | 'support' | 'system';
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
  providerId: string;
  providerName: string;
}

export interface ProviderApplicationRecord {
  id: string;
  applicantId: string;
  businessName: string;
  country: string;
  city?: string;
  phone: string;
  categories: string[];
  skills?: string[];
  experienceYears?: number;
  bio: string;
  verificationNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  providerId: string;
  providerName: string;
  serviceId: string;
  serviceTitle: string;
  categoryId: string;
  packageName: string;
  priceBdt: number;
  commissionBdt: number;
  currency: CurrencyCode;
  displayAmount: number;
  bookingDate: string;
  deliveryEstimate?: string;
  customerNotes?: string;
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
  unitPriceBdt: number;
  quantity: number;
  subtotalBdt: number;
  createdAt?: Timestamp;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  customerId: string;
  method: PaymentMethod;
  amountBdt: number;
  currency: CurrencyCode;
  status: PaymentStatus;
  mode: 'sandbox';
  reference?: string;
  createdAt?: Timestamp;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  customerId: string;
  amountBdt: number;
  reason: string;
  status: 'requested' | 'approved' | 'processed' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProviderAssignmentRecord {
  id: string;
  orderId: string;
  providerId: string;
  assignedBy: string;
  note?: string;
  createdAt?: Timestamp;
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
  serviceId: string;
  providerId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp;
}

export interface PayoutRequestRecord {
  id: string;
  providerId: string;
  providerName: string;
  amountBdt: number;
  method: 'bkash' | 'nagad' | 'rocket' | 'bank_transfer' | 'international_wire';
  accountNote: string;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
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

export interface SiteSettingsRecord {
  siteName?: string;
  logoUrl?: string;
  faviconUrl?: string;
  supportEmail?: string;
  supportPhone?: string;
  defaultCurrency: CurrencyCode;
  defaultLanguage: LanguageCode;
  commissionPercent: number;
  heroTitleEn?: string;
  heroTitleBn?: string;
  announcementEn?: string;
  announcementBn?: string;
  seoDescription?: string;
  paymentMode: 'sandbox';
  updatedAt?: Timestamp;
}

export type PlatformSettingsRecord = SiteSettingsRecord;

export interface AuditLogRecord {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: Timestamp;
}
