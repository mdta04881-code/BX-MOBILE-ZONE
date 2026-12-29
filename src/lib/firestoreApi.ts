import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import { CATALOG_TREE, FLAT_DEFAULT_SUBCATEGORIES } from './catalogTree.ts';
import { STARTER_PRODUCTS, STARTER_SERVICES } from './starterCatalog.ts';
import type {
  AuditLogRecord,
  AvailabilityStatus,
  CartItem,
  CategoryRecord,
  CouponRecord,
  CurrencyCode,
  DepositPaymentMethod,
  InventoryRecord,
  ItemType,
  LanguageCode,
  NotificationRecord,
  OrderHistoryRecord,
  OrderItemSnapshotRecord,
  OrderMessageRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  ProductRecord,
  ProductStatus,
  ProductVariantOption,
  RefundRecord,
  RentalDurationOption,
  ReviewRecord,
  SavedAddressRecord,
  SavedDeviceRecord,
  ServiceMode,
  ServicePackage,
  ServiceRecord,
  ServiceStatus,
  SiteSettingsRecord,
  SubcategoryRecord,
  SupportTicketRecord,
  UserProfileRecord,
  UserRole,
  WalletDepositRecord,
  WishlistItemRecord,
} from '../types/marketplace.ts';

const clampStr = (val: string | undefined, max: number) => (val ?? '').trim().slice(0, max);

const safeId = (raw: string) =>
  raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || `item-${Date.now()}`;

function sortByCreatedDesc<T extends { createdAt?: { toMillis?: () => number } }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() ?? 0;
    const tb = b.createdAt?.toMillis?.() ?? 0;
    return tb - ta;
  });
}

function normalizeUserRole(raw?: string): UserRole {
  return raw === 'super_admin' || raw === 'admin' ? 'super_admin' : 'customer';
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `BXM-${y}${m}${d}-${rand}`;
}

export function generateDepositNumber(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `DEP-${y}${m}${d}-${rand}`;
}

export function computeEffectiveProductPrice(
  product: ProductRecord,
  variantLabel?: string,
): { unitPriceBdt: number; sku?: string } {
  if (variantLabel) {
    const rentalHit = product.rentalDurations?.find(
      (r) => `${r.label} (${r.hours}h)` === variantLabel || r.label === variantLabel,
    );
    if (rentalHit) return { unitPriceBdt: Math.max(0, Math.round(rentalHit.priceBdt)), sku: product.sku };
    const varHit = product.variants?.find((v) => v.label === variantLabel);
    if (varHit) return { unitPriceBdt: Math.max(0, Math.round(varHit.priceBdt)), sku: varHit.sku || product.sku };
  }
  if (typeof product.salePriceBdt === 'number' && product.salePriceBdt >= 0 && product.salePriceBdt < product.priceBdt) {
    return { unitPriceBdt: Math.round(product.salePriceBdt), sku: product.sku };
  }
  if (product.discountPercent && product.discountPercent > 0) {
    return {
      unitPriceBdt: Math.max(0, Math.round(product.priceBdt * (1 - product.discountPercent / 100))),
      sku: product.sku,
    };
  }
  return { unitPriceBdt: Math.max(0, Math.round(product.priceBdt)), sku: product.sku };
}

/* =========================================================================
 * Audit Log & Notifications Helpers
 * ========================================================================= */
async function writeAuditLog(
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string,
  actorEmail?: string,
): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorId,
      actorEmail: clampStr(actorEmail, 160),
      action: clampStr(action, 80),
      targetType: clampStr(targetType, 60),
      targetId: clampStr(targetId, 120),
      summary: clampStr(summary, 400),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not break user flow if optional audit write fails
  }
}

export async function pushNotification(
  userId: string,
  title: string,
  message: string,
  type: NotificationRecord['type'],
): Promise<void> {
  try {
    await addDoc(collection(db, 'notifications'), {
      userId,
      title: clampStr(title, 120),
      message: clampStr(message, 500),
      type,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking notification
  }
}

/* =========================================================================
 * Auth, Profile & Authoritative Role Resolution (NO Auto-Admin Promotion!)
 * ========================================================================= */
const BOOTSTRAP_OWNER_UID = 'eQSAoPRDnySyk60h7mSDvQQvDnq1';
const BOOTSTRAP_OWNER_EMAIL = 'mdta04881@gmail.com';

export async function resolveIsSuperAdmin(
  uid: string,
  emailVerified: boolean,
  email?: string | null,
): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (uid === BOOTSTRAP_OWNER_UID && (email ?? '').toLowerCase() === BOOTSTRAP_OWNER_EMAIL) {
    return true;
  }
  try {
    const [adminSnap, roleSnap] = await Promise.all([
      getDoc(doc(db, 'admins', uid)).catch(() => null),
      getDoc(doc(db, 'roles', uid)).catch(() => null),
    ]);
    if (adminSnap?.exists()) return true;
    if (roleSnap?.exists()) {
      const roleVal = String(roleSnap.data()?.role ?? '');
      if (roleVal === 'super_admin' || roleVal === 'admin') return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  language: LanguageCode,
  currency: CurrencyCode,
): Promise<UserProfileRecord> {
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfileRecord;
      return { ...data, uid, role: normalizeUserRole(data.role) };
    }
    // Every new Google Sign-In strictly starts as 'customer'. Never auto-grant super_admin.
    const payload: Record<string, unknown> = {
      uid,
      email: clampStr(email, 160),
      displayName: clampStr(displayName || email.split('@')[0] || 'Customer', 80),
      phone: '',
      country: 'Bangladesh',
      language,
      currency,
      role: 'customer',
      accountStatus: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      uid,
      email: String(payload.email),
      displayName: String(payload.displayName),
      phone: '',
      country: 'Bangladesh',
      language,
      currency,
      role: 'customer',
      accountStatus: 'active',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<Pick<UserProfileRecord, 'displayName' | 'phone' | 'country' | 'language' | 'currency'>>,
): Promise<void> {
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) clean.displayName = clampStr(patch.displayName, 80);
    if (patch.phone !== undefined) clean.phone = clampStr(patch.phone, 32);
    if (patch.country !== undefined) clean.country = clampStr(patch.country, 80);
    if (patch.language !== undefined) clean.language = patch.language;
    if (patch.currency !== undefined) clean.currency = patch.currency;
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

/* =========================================================================
 * Site Settings (Public Read, Super Admin Write)
 * ========================================================================= */
export async function fetchPublicSettings(): Promise<SiteSettingsRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'public'));
    if (snap.exists()) return snap.data() as SiteSettingsRecord;
    const legacy = await getDoc(doc(db, 'settings', 'platform')).catch(() => null);
    if (legacy?.exists()) return legacy.data() as SiteSettingsRecord;
    return null;
  } catch {
    return null;
  }
}

export async function saveSiteSettings(
  actorId: string,
  settings: Partial<SiteSettingsRecord>,
  actorEmail?: string,
): Promise<void> {
  try {
    const ref = doc(db, 'siteSettings', 'public');
    const clean: Record<string, unknown> = {
      siteName: clampStr(settings.siteName || 'BX MOBILE ZONE', 80),
      supportEmail: clampStr(settings.supportEmail, 120),
      supportPhone: clampStr(settings.supportPhone, 40),
      defaultCurrency: settings.defaultCurrency || 'BDT',
      defaultLanguage: settings.defaultLanguage || 'en',
      shippingFlatBdt: Math.max(0, Math.round(Number(settings.shippingFlatBdt ?? 0))),
      taxPercent: Math.min(50, Math.max(0, Number(settings.taxPercent ?? 0))),
      enableExchangeConversion: Boolean(settings.enableExchangeConversion),
      verifiedRatesFromBdt: settings.verifiedRatesFromBdt ?? {},
      heroEyebrowEn: clampStr(settings.heroEyebrowEn, 120),
      heroEyebrowBn: clampStr(settings.heroEyebrowBn, 120),
      heroTitleEn: clampStr(settings.heroTitleEn, 160),
      heroTitleBn: clampStr(settings.heroTitleBn, 160),
      heroSubtitleEn: clampStr(settings.heroSubtitleEn, 320),
      heroSubtitleBn: clampStr(settings.heroSubtitleBn, 320),
      announcementEn: clampStr(settings.announcementEn, 220),
      announcementBn: clampStr(settings.announcementBn, 220),
      aboutEn: clampStr(settings.aboutEn, 1500),
      aboutBn: clampStr(settings.aboutBn, 1500),
      seoDescription: clampStr(settings.seoDescription, 280),
      bdPayments: settings.bdPayments ?? {},
      paymentMode: 'sandbox',
      updatedAt: serverTimestamp(),
    };
    if (settings.logoUrl) clean.logoUrl = clampStr(settings.logoUrl, 400);
    await setDoc(ref, clean, { merge: true });
    await writeAuditLog(actorId, 'settings_updated', 'siteSettings', 'public', 'Updated website settings', actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteSettings/public');
  }
}

/* =========================================================================
 * Categories & Subcategories
 * ========================================================================= */
export async function fetchCategories(): Promise<CategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), where('active', '==', true), limit(100)));
    if (snap.empty) {
      return CATALOG_TREE.map(({ subcategories: _s, gradientClass: _g, ...cat }) => cat);
    }
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch {
    return CATALOG_TREE.map(({ subcategories: _s, gradientClass: _g, ...cat }) => cat);
  }
}

export async function fetchAllCategoriesAdmin(): Promise<CategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(200)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function fetchSubcategories(): Promise<SubcategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'subcategories'), where('published', '==', true), limit(400)));
    if (snap.empty) return FLAT_DEFAULT_SUBCATEGORIES;
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SubcategoryRecord, 'id'>) }))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch {
    return FLAT_DEFAULT_SUBCATEGORIES;
  }
}

export async function fetchAllSubcategoriesAdmin(): Promise<SubcategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'subcategories'), limit(500)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SubcategoryRecord, 'id'>) }))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subcategories');
  }
}

export async function initializeCategoryTree(actorId: string, actorEmail?: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const cat of CATALOG_TREE) {
      batch.set(
        doc(db, 'categories', cat.id),
        {
          slug: cat.slug,
          nameEn: cat.nameEn,
          nameBn: cat.nameBn,
          descriptionEn: cat.descriptionEn,
          descriptionBn: cat.descriptionBn,
          icon: cat.icon ?? 'Package',
          order: cat.order,
          published: true,
          active: true,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      cat.subcategories.forEach((sub, idx) => {
        batch.set(
          doc(db, 'subcategories', sub.id),
          {
            categoryId: cat.id,
            slug: sub.id,
            nameEn: sub.nameEn,
            nameBn: sub.nameBn,
            descriptionEn: sub.descriptionEn ?? '',
            descriptionBn: sub.descriptionBn ?? '',
            order: idx + 1,
            published: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      });
    }
    await batch.commit();
    await writeAuditLog(
      actorId,
      'category_tree_initialized',
      'categories',
      'all',
      `Initialized ${CATALOG_TREE.length} categories and ${FLAT_DEFAULT_SUBCATEGORIES.length} subcategories`,
      actorEmail,
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'categories');
  }
}

export async function seedFullStarterCatalog(
  actorId: string,
  actorEmail?: string,
): Promise<{ categories: number; products: number; services: number }> {
  try {
    const batch = writeBatch(db);

    for (const cat of CATALOG_TREE) {
      batch.set(
        doc(db, 'categories', cat.id),
        {
          slug: cat.slug,
          nameEn: cat.nameEn,
          nameBn: cat.nameBn,
          descriptionEn: cat.descriptionEn,
          descriptionBn: cat.descriptionBn,
          icon: cat.icon ?? 'Package',
          imageUrl: cat.imageUrl ?? '',
          order: cat.order,
          published: true,
          active: true,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      cat.subcategories.forEach((sub, idx) => {
        batch.set(
          doc(db, 'subcategories', sub.id),
          {
            categoryId: cat.id,
            slug: sub.id,
            nameEn: sub.nameEn,
            nameBn: sub.nameBn,
            descriptionEn: sub.descriptionEn ?? '',
            descriptionBn: sub.descriptionBn ?? '',
            order: idx + 1,
            published: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      });
    }

    for (const p of STARTER_PRODUCTS) {
      batch.set(
        doc(db, 'products', p.id),
        {
          slug: p.id,
          titleEn: p.titleEn,
          titleBn: p.titleBn,
          descriptionEn: p.descriptionEn,
          descriptionBn: p.descriptionBn,
          categoryId: p.categoryId,
          subcategoryId: p.subcategoryId,
          subcategoryName: p.subcategoryName,
          itemType: p.itemType,
          brand: p.brand ?? '',
          sku: p.sku,
          priceBdt: p.priceBdt,
          ...(typeof p.salePriceBdt === 'number' ? { salePriceBdt: p.salePriceBdt } : {}),
          discountPercent: p.discountPercent ?? 0,
          currency: 'BDT',
          stock: p.stock,
          lowStockThreshold: p.lowStockThreshold,
          availability: p.availability,
          deliveryEstimate: p.deliveryEstimate,
          imageUrls: p.imageUrls,
          variants: p.variants ?? [],
          rentalDurations: p.rentalDurations ?? [],
          tags: p.tags,
          status: 'published',
          published: true,
          featured: Boolean(p.featured),
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      batch.set(
        doc(db, 'inventory', p.id),
        {
          productId: p.id,
          productTitle: p.titleEn,
          sku: p.sku,
          quantity: p.stock,
          lowStockThreshold: p.lowStockThreshold,
          status: p.availability,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }

    for (const s of STARTER_SERVICES) {
      batch.set(
        doc(db, 'services', s.id),
        {
          slug: s.id,
          titleEn: s.titleEn,
          titleBn: s.titleBn,
          descriptionEn: s.descriptionEn,
          descriptionBn: s.descriptionBn,
          categoryId: s.categoryId,
          subcategory: s.subcategory,
          basePriceBdt: s.basePriceBdt,
          deliveryDays: s.deliveryDays,
          durationLabel: s.durationLabel,
          serviceMode: s.serviceMode,
          availability: s.availability,
          imageUrl: s.imageUrl,
          instructions: s.instructions,
          requirements: s.requirements,
          status: 'published',
          featured: Boolean(s.featured),
          packages: s.packages,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }

    await batch.commit();
    await writeAuditLog(
      actorId,
      'starter_catalog_loaded',
      'catalog',
      'all',
      `Loaded ${CATALOG_TREE.length} categories, ${STARTER_PRODUCTS.length} products, and ${STARTER_SERVICES.length} services`,
      actorEmail,
    );
    return {
      categories: CATALOG_TREE.length,
      products: STARTER_PRODUCTS.length,
      services: STARTER_SERVICES.length,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'starter-catalog');
  }
}

export async function adminUpsertCategory(
  actorId: string,
  input: {
    id?: string;
    nameEn: string;
    nameBn?: string;
    descriptionEn?: string;
    descriptionBn?: string;
    icon?: string;
    order?: number;
    active?: boolean;
    provenance?: CategoryRecord['provenance'];
  },
  actorEmail?: string,
): Promise<string> {
  const id = input.id ? safeId(input.id) : safeId(input.nameEn);
  try {
    await setDoc(
      doc(db, 'categories', id),
      {
        slug: id,
        nameEn: clampStr(input.nameEn, 100),
        nameBn: clampStr(input.nameBn || input.nameEn, 120),
        descriptionEn: clampStr(input.descriptionEn, 320),
        descriptionBn: clampStr(input.descriptionBn, 320),
        icon: clampStr(input.icon || 'Package', 40),
        order: Number(input.order ?? 99),
        published: input.active ?? true,
        active: input.active ?? true,
        provenance: input.provenance || 'custom',
        updatedBy: actorId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await writeAuditLog(actorId, 'category_saved', 'categories', id, `Saved category ${input.nameEn}`, actorEmail);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `categories/${id}`);
  }
}

export async function adminDeleteCategory(actorId: string, categoryId: string, actorEmail?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await writeAuditLog(actorId, 'category_deleted', 'categories', categoryId, `Deleted category ${categoryId}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function adminUpsertSubcategory(
  actorId: string,
  input: { id?: string; categoryId: string; parentId?: string; nameEn: string; nameBn?: string; order?: number; published?: boolean },
  actorEmail?: string,
): Promise<string> {
  const id = input.id ? safeId(input.id) : safeId(`${input.categoryId}-${input.nameEn}`);
  try {
    await setDoc(
      doc(db, 'subcategories', id),
      {
        categoryId: input.categoryId,
        parentId: input.parentId || '',
        slug: id,
        nameEn: clampStr(input.nameEn, 100),
        nameBn: clampStr(input.nameBn || input.nameEn, 120),
        order: Number(input.order ?? 99),
        published: input.published ?? true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await writeAuditLog(actorId, 'subcategory_saved', 'subcategories', id, `Saved subcategory ${input.nameEn}`, actorEmail);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `subcategories/${id}`);
  }
}

export async function adminDeleteSubcategory(actorId: string, subcategoryId: string, actorEmail?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'subcategories', subcategoryId));
    await writeAuditLog(actorId, 'subcategory_deleted', 'subcategories', subcategoryId, `Deleted subcategory ${subcategoryId}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `subcategories/${subcategoryId}`);
  }
}

/* =========================================================================
 * Products & Inventory
 * ========================================================================= */
export async function fetchPublishedProducts(categoryId?: string): Promise<ProductRecord[]> {
  try {
    const q = categoryId
      ? query(collection(db, 'products'), where('published', '==', true), where('categoryId', '==', categoryId), limit(120))
      : query(collection(db, 'products'), where('published', '==', true), limit(160));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function fetchProductByIdOrSlug(idOrSlug: string): Promise<ProductRecord | null> {
  try {
    const direct = await getDoc(doc(db, 'products', idOrSlug));
    if (direct.exists()) return { id: direct.id, ...(direct.data() as Omit<ProductRecord, 'id'>) };
    const bySlug = await getDocs(query(collection(db, 'products'), where('slug', '==', idOrSlug), limit(1)));
    if (!bySlug.empty) {
      const hit = bySlug.docs[0];
      return { id: hit.id, ...(hit.data() as Omit<ProductRecord, 'id'>) };
    }
    return null;
  } catch {
    return null;
  }
}

export async function adminUpsertProduct(
  actorId: string,
  input: {
    id?: string;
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
    stock?: number;
    lowStockThreshold?: number;
    availability: AvailabilityStatus;
    deliveryEstimate?: string;
    imageUrls?: string[];
    variants?: ProductVariantOption[];
    rentalDurations?: RentalDurationOption[];
    tags?: string[];
    seoTitle?: string;
    seoDescription?: string;
    status: ProductStatus;
    featured?: boolean;
  },
  actorEmail?: string,
): Promise<string> {
  const id = input.id ? safeId(input.id) : safeId(`${input.titleEn}-${Date.now().toString(36).slice(-4)}`);
  const published = input.status === 'published';
  const stockNum = typeof input.stock === 'number' ? Math.max(0, Math.round(input.stock)) : undefined;
  const lowThreshold = typeof input.lowStockThreshold === 'number' ? Math.max(0, Math.round(input.lowStockThreshold)) : 5;
  try {
    const payload: Record<string, unknown> = {
      slug: id,
      titleEn: clampStr(input.titleEn, 140),
      titleBn: clampStr(input.titleBn, 160),
      descriptionEn: clampStr(input.descriptionEn, 3000),
      descriptionBn: clampStr(input.descriptionBn, 3000),
      categoryId: input.categoryId,
      subcategoryId: clampStr(input.subcategoryId, 80),
      subcategoryName: clampStr(input.subcategoryName, 100),
      itemType: input.itemType,
      brand: clampStr(input.brand, 80),
      sku: clampStr(input.sku, 60),
      priceBdt: Math.max(0, Math.round(Number(input.priceBdt || 0))),
      discountPercent: Math.min(90, Math.max(0, Number(input.discountPercent || 0))),
      currency: 'BDT',
      availability: input.availability,
      deliveryEstimate: clampStr(input.deliveryEstimate, 100),
      imageUrls: (input.imageUrls ?? []).filter((u) => /^https?:\/\//i.test(u) || u.startsWith('/')).slice(0, 8),
      variants: input.variants ?? [],
      rentalDurations: input.rentalDurations ?? [],
      tags: (input.tags ?? []).map((t) => clampStr(t, 40)).filter(Boolean).slice(0, 16),
      seoTitle: clampStr(input.seoTitle, 140),
      seoDescription: clampStr(input.seoDescription, 280),
      status: input.status,
      published,
      featured: Boolean(input.featured),
      lowStockThreshold: lowThreshold,
      updatedBy: actorId,
      updatedAt: serverTimestamp(),
    };
    if (typeof input.salePriceBdt === 'number' && input.salePriceBdt > 0) {
      payload.salePriceBdt = Math.round(input.salePriceBdt);
    }
    if (stockNum !== undefined) {
      payload.stock = stockNum;
    }
    if (!input.id) {
      payload.createdBy = actorId;
      payload.createdAt = serverTimestamp();
    }
    await setDoc(doc(db, 'products', id), payload, { merge: true });

    if (stockNum !== undefined) {
      await setDoc(
        doc(db, 'inventory', id),
        {
          productId: id,
          productTitle: clampStr(input.titleEn, 140),
          sku: clampStr(input.sku, 60),
          quantity: stockNum,
          lowStockThreshold: lowThreshold,
          status: stockNum <= 0 ? 'out_of_stock' : input.availability,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }

    await writeAuditLog(
      actorId,
      input.id ? 'product_updated' : 'product_created',
      'products',
      id,
      `${input.id ? 'Updated' : 'Created'} product: ${input.titleEn}`,
      actorEmail,
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
  }
}

export async function adminDeleteProduct(actorId: string, productId: string, actorEmail?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
    await deleteDoc(doc(db, 'inventory', productId)).catch(() => {});
    await writeAuditLog(actorId, 'product_deleted', 'products', productId, `Deleted product ${productId}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}

export async function adminAdjustInventory(
  actorId: string,
  productId: string,
  productTitle: string,
  sku: string | undefined,
  quantity: number,
  lowStockThreshold: number,
  note?: string,
  actorEmail?: string,
): Promise<void> {
  const safeQty = Math.max(0, Math.round(quantity));
  const availability: AvailabilityStatus = safeQty <= 0 ? 'out_of_stock' : 'in_stock';
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'products', productId), {
      stock: safeQty,
      lowStockThreshold: Math.max(0, Math.round(lowStockThreshold)),
      availability,
      updatedBy: actorId,
      updatedAt: serverTimestamp(),
    });
    batch.set(
      doc(db, 'inventory', productId),
      {
        productId,
        productTitle: clampStr(productTitle, 140),
        sku: clampStr(sku, 60),
        quantity: safeQty,
        lowStockThreshold: Math.max(0, Math.round(lowStockThreshold)),
        status: availability,
        note: clampStr(note, 200),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await batch.commit();
    await writeAuditLog(actorId, 'inventory_adjusted', 'inventory', productId, `Stock set to ${safeQty} for ${productTitle}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `inventory/${productId}`);
  }
}

/* =========================================================================
 * Services (Direct Single-Owner — NO Provider Assignment)
 * ========================================================================= */
export async function fetchPublishedServices(categoryId?: string): Promise<ServiceRecord[]> {
  try {
    const q = categoryId
      ? query(collection(db, 'services'), where('status', '==', 'published'), where('categoryId', '==', categoryId), limit(100))
      : query(collection(db, 'services'), where('status', '==', 'published'), limit(140));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function fetchServiceByIdOrSlug(idOrSlug: string): Promise<ServiceRecord | null> {
  try {
    const direct = await getDoc(doc(db, 'services', idOrSlug));
    if (direct.exists()) return { id: direct.id, ...(direct.data() as Omit<ServiceRecord, 'id'>) };
    const bySlug = await getDocs(query(collection(db, 'services'), where('slug', '==', idOrSlug), limit(1)));
    if (!bySlug.empty) {
      const hit = bySlug.docs[0];
      return { id: hit.id, ...(hit.data() as Omit<ServiceRecord, 'id'>) };
    }
    return null;
  } catch {
    return null;
  }
}

export async function adminUpsertService(
  actorId: string,
  input: {
    id?: string;
    titleEn: string;
    titleBn?: string;
    descriptionEn: string;
    descriptionBn?: string;
    instructions?: string;
    requirements?: string;
    categoryId: string;
    subcategory: string;
    basePriceBdt: number;
    deliveryDays: number;
    durationLabel?: string;
    serviceMode: ServiceMode;
    availability?: AvailabilityStatus;
    imageUrl?: string;
    status: ServiceStatus;
    featured?: boolean;
    packages?: ServicePackage[];
  },
  actorEmail?: string,
): Promise<string> {
  const id = input.id ? safeId(input.id) : safeId(`svc-${input.titleEn}-${Date.now().toString(36).slice(-4)}`);
  try {
    const payload: Record<string, unknown> = {
      slug: id,
      titleEn: clampStr(input.titleEn, 140),
      titleBn: clampStr(input.titleBn, 160),
      descriptionEn: clampStr(input.descriptionEn, 3000),
      descriptionBn: clampStr(input.descriptionBn, 3000),
      instructions: clampStr(input.instructions, 1200),
      requirements: clampStr(input.requirements, 1200),
      categoryId: input.categoryId,
      subcategory: clampStr(input.subcategory, 100),
      basePriceBdt: Math.max(0, Math.round(Number(input.basePriceBdt || 0))),
      deliveryDays: Math.max(1, Math.round(Number(input.deliveryDays || 1))),
      durationLabel: clampStr(input.durationLabel, 80),
      serviceMode: input.serviceMode,
      availability: input.availability || 'on_demand',
      imageUrl: input.imageUrl && (/^https?:\/\//i.test(input.imageUrl) || input.imageUrl.startsWith('/')) ? clampStr(input.imageUrl, 400) : '',
      status: input.status,
      featured: Boolean(input.featured),
      packages: input.packages ?? [],
      updatedBy: actorId,
      updatedAt: serverTimestamp(),
    };
    if (!input.id) {
      payload.createdBy = actorId;
      payload.createdAt = serverTimestamp();
    }
    await setDoc(doc(db, 'services', id), payload, { merge: true });
    await writeAuditLog(
      actorId,
      input.id ? 'service_updated' : 'service_created',
      'services',
      id,
      `${input.id ? 'Updated' : 'Created'} service: ${input.titleEn}`,
      actorEmail,
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `services/${id}`);
  }
}

export async function adminDeleteService(actorId: string, serviceId: string, actorEmail?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', serviceId));
    await writeAuditLog(actorId, 'service_deleted', 'services', serviceId, `Deleted service ${serviceId}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `services/${serviceId}`);
  }
}

/* =========================================================================
 * Coupons
 * ========================================================================= */
export async function validateCouponCode(code: string, subtotalBdt: number): Promise<{ coupon: CouponRecord; discountBdt: number } | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (!snap.exists()) return null;
    const coupon = { id: snap.id, ...(snap.data() as Omit<CouponRecord, 'id'>) };
    if (!coupon.active) return null;
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) return null;
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) return null;
    if (coupon.minOrderBdt && subtotalBdt < coupon.minOrderBdt) return null;
    const discountBdt =
      coupon.discountType === 'percent'
        ? Math.min(subtotalBdt, Math.round((subtotalBdt * coupon.discountValue) / 100))
        : Math.min(subtotalBdt, Math.round(coupon.discountValue));
    return { coupon, discountBdt };
  } catch {
    return null;
  }
}

export async function adminUpsertCoupon(
  actorId: string,
  input: Omit<CouponRecord, 'id' | 'usedCount' | 'createdAt' | 'updatedAt'>,
  actorEmail?: string,
): Promise<string> {
  const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  if (!code) throw new Error('Coupon code is required.');
  try {
    const existing = await getDoc(doc(db, 'coupons', code));
    await setDoc(
      doc(db, 'coupons', code),
      {
        code,
        description: clampStr(input.description, 200),
        discountType: input.discountType,
        discountValue: Math.max(0, Number(input.discountValue)),
        minOrderBdt: Math.max(0, Math.round(Number(input.minOrderBdt ?? 0))),
        maxUses: Math.max(0, Math.round(Number(input.maxUses ?? 0))),
        usedCount: existing.exists() ? Number(existing.data()?.usedCount ?? 0) : 0,
        active: Boolean(input.active),
        expiresAt: clampStr(input.expiresAt, 40),
        createdAt: existing.exists() ? existing.data()?.createdAt ?? serverTimestamp() : serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    await writeAuditLog(actorId, 'coupon_saved', 'coupons', code, `Saved coupon ${code}`, actorEmail);
    return code;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `coupons/${code}`);
  }
}

export async function adminDeleteCoupon(actorId: string, code: string, actorEmail?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', code));
    await writeAuditLog(actorId, 'coupon_deleted', 'coupons', code, `Deleted coupon ${code}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${code}`);
  }
}

/* =========================================================================
 * Wishlist, Addresses, Devices, Notifications
 * ========================================================================= */
export async function fetchUserWishlist(uid: string): Promise<WishlistItemRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'wishlist'), limit(120)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WishlistItemRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function addToWishlist(
  uid: string,
  item: { itemId: string; itemType: 'product' | 'service'; title: string; priceBdt: number; imageUrl?: string },
): Promise<void> {
  const docId = `${item.itemType}_${safeId(item.itemId)}`;
  try {
    await setDoc(doc(db, 'users', uid, 'wishlist', docId), {
      ownerId: uid,
      itemId: item.itemId,
      itemType: item.itemType,
      title: clampStr(item.title, 140),
      priceBdt: Math.max(0, Math.round(item.priceBdt)),
      imageUrl: clampStr(item.imageUrl, 360),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/wishlist/${docId}`);
  }
}

export async function removeFromWishlist(uid: string, wishlistDocId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'wishlist', wishlistDocId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/wishlist/${wishlistDocId}`);
  }
}

export async function fetchUserAddresses(uid: string): Promise<SavedAddressRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'addresses'), limit(50)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedAddressRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function addUserAddress(
  uid: string,
  addr: Omit<SavedAddressRecord, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  try {
    await addDoc(collection(db, 'users', uid, 'addresses'), {
      ownerId: uid,
      label: clampStr(addr.label, 40),
      country: clampStr(addr.country, 80),
      city: clampStr(addr.city, 80),
      street: clampStr(addr.street, 200),
      postalCode: clampStr(addr.postalCode, 20),
      phone: clampStr(addr.phone, 32),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/addresses`);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/addresses/${addressId}`);
  }
}

export async function fetchUserDevices(uid: string): Promise<SavedDeviceRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'devices'), limit(50)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedDeviceRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function addUserDevice(
  uid: string,
  dev: Omit<SavedDeviceRecord, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  try {
    await addDoc(collection(db, 'users', uid, 'devices'), {
      ownerId: uid,
      brand: clampStr(dev.brand, 60),
      model: clampStr(dev.model, 80),
      osVersion: clampStr(dev.osVersion, 40),
      notes: clampStr(dev.notes, 240),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/devices`);
  }
}

export async function deleteUserDevice(uid: string, deviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'devices', deviceId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/devices/${deviceId}`);
  }
}

export async function fetchUserNotifications(uid: string): Promise<NotificationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(60)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function markNotificationRead(uid: string, notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true, userId: uid });
  } catch {
    // Non-fatal
  }
}

/* =========================================================================
 * Orders — Re-verified Prices & Atomic Stock Decrement
 * ========================================================================= */
export async function createMarketplaceOrder(input: {
  customerId: string;
  customerName: string;
  customerEmail?: string;
  items: CartItem[];
  couponCode?: string;
  currency: CurrencyCode;
  settings?: SiteSettingsRecord | null;
  bookingDate: string;
  deliveryEstimate?: string;
  customerNotes?: string;
  deviceInfo?: string;
  serviceAddress?: string;
  contactPhone?: string;
  paymentMethod: PaymentMethod;
  paymentSenderNumber?: string;
  paymentTrxId?: string;
}): Promise<{ id: string; orderNumber: string; totalBdt: number }> {
  if (!input.items.length) throw new Error('Cart is empty.');

  // Re-fetch authoritative prices from Firestore instead of trusting cart/UI amounts!
  let verifiedSubtotal = 0;
  let hasPhysical = false;
  const verifiedItems: Array<{
    itemId: string;
    itemType: ItemType;
    title: string;
    variantLabel?: string;
    sku?: string;
    categoryId: string;
    unitPriceBdt: number;
    quantity: number;
    subtotalBdt: number;
    stockRefId?: string;
    currentStock?: number;
  }> = [];

  for (const item of input.items) {
    const qty = Math.max(1, Math.min(99, Math.round(item.quantity)));
    if (item.itemType === 'service') {
      const svc = await fetchServiceByIdOrSlug(item.itemId);
      if (!svc || svc.status !== 'published') {
        throw new Error(`Service "${item.title}" is no longer available.`);
      }
      const pkg = svc.packages?.find((p) => p.name === item.variantLabel);
      const unitPriceBdt = pkg ? Math.max(0, Math.round(pkg.priceBdt)) : Math.max(0, Math.round(svc.basePriceBdt));
      const sub = unitPriceBdt * qty;
      verifiedSubtotal += sub;
      verifiedItems.push({
        itemId: svc.id,
        itemType: 'service',
        title: svc.titleEn,
        variantLabel: pkg?.name || item.variantLabel,
        categoryId: svc.categoryId,
        unitPriceBdt,
        quantity: qty,
        subtotalBdt: sub,
      });
    } else {
      const prod = await fetchProductByIdOrSlug(item.itemId);
      if (!prod || !prod.published || prod.availability === 'out_of_stock') {
        throw new Error(`Product "${item.title}" is currently unavailable.`);
      }
      if (typeof prod.stock === 'number' && prod.stock < qty) {
        throw new Error(`Insufficient stock for "${prod.titleEn}" (${prod.stock} left).`);
      }
      if (prod.itemType === 'physical') hasPhysical = true;
      const { unitPriceBdt, sku } = computeEffectiveProductPrice(prod, item.variantLabel);
      const sub = unitPriceBdt * qty;
      verifiedSubtotal += sub;
      verifiedItems.push({
        itemId: prod.id,
        itemType: prod.itemType,
        title: prod.titleEn,
        variantLabel: item.variantLabel,
        sku,
        categoryId: prod.categoryId,
        unitPriceBdt,
        quantity: qty,
        subtotalBdt: sub,
        stockRefId: typeof prod.stock === 'number' ? prod.id : undefined,
        currentStock: prod.stock,
      });
    }
  }

  // Validate coupon against live Firestore document
  let discountBdt = 0;
  let appliedCouponCode = '';
  if (input.couponCode && input.couponCode.trim()) {
    const validated = await validateCouponCode(input.couponCode, verifiedSubtotal);
    if (validated) {
      discountBdt = validated.discountBdt;
      appliedCouponCode = validated.coupon.code;
    }
  }

  const shippingBdt = hasPhysical ? Math.max(0, Math.round(input.settings?.shippingFlatBdt ?? 0)) : 0;
  const taxableBase = Math.max(0, verifiedSubtotal - discountBdt);
  const taxPercent = Math.max(0, Math.min(50, Number(input.settings?.taxPercent ?? 0)));
  const taxBdt = Math.round((taxableBase * taxPercent) / 100);
  const totalBdt = Math.max(0, taxableBase + shippingBdt + taxBdt);

  const orderNumber = generateOrderNumber();
  const orderRef = doc(collection(db, 'orders'));
  const first = verifiedItems[0];
  const summaryTitle =
    verifiedItems.length === 1 ? first.title : `${first.title} (+${verifiedItems.length - 1} more)`;

  try {
    await runTransaction(db, async (tx) => {
      // Atomic stock decrement for tracked products
      for (const vi of verifiedItems) {
        if (vi.stockRefId) {
          const pRef = doc(db, 'products', vi.stockRefId);
          const pSnap = await tx.get(pRef);
          if (pSnap.exists() && typeof pSnap.data().stock === 'number') {
            const latestStock = Number(pSnap.data().stock);
            if (latestStock < vi.quantity) {
              throw new Error(`Insufficient stock for ${vi.title}`);
            }
            const nextStock = latestStock - vi.quantity;
            tx.update(pRef, {
              stock: nextStock,
              availability: nextStock <= 0 ? 'out_of_stock' : pSnap.data().availability,
              updatedAt: serverTimestamp(),
            });
            tx.set(
              doc(db, 'inventory', vi.stockRefId),
              {
                productId: vi.stockRefId,
                productTitle: vi.title,
                quantity: nextStock,
                status: nextStock <= 0 ? 'out_of_stock' : 'in_stock',
                updatedAt: serverTimestamp(),
              },
              { merge: true },
            );
          }
        }
      }

      tx.set(orderRef, {
        orderNumber,
        customerId: input.customerId,
        customerName: clampStr(input.customerName, 80),
        customerEmail: clampStr(input.customerEmail, 160),
        serviceId: first.itemId,
        serviceTitle: clampStr(summaryTitle, 140),
        categoryId: first.categoryId,
        packageName: clampStr(first.variantLabel || `${verifiedItems.length} item(s)`, 80),
        subtotalBdt: verifiedSubtotal,
        discountBdt,
        shippingBdt,
        taxBdt,
        priceBdt: totalBdt,
        couponCode: appliedCouponCode,
        currency: 'BDT',
        displayAmount: totalBdt,
        bookingDate: clampStr(input.bookingDate, 20),
        deliveryEstimate: clampStr(input.deliveryEstimate || 'Standard fulfillment', 80),
        customerNotes: clampStr(input.customerNotes, 600),
        deviceInfo: clampStr(input.deviceInfo, 160),
        serviceAddress: clampStr(input.serviceAddress, 240),
        contactPhone: clampStr(input.contactPhone, 32),
        paymentMethod: input.paymentMethod,
        paymentStatus: 'sandbox_pending',
        paymentMode: 'sandbox',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (appliedCouponCode) {
        tx.update(doc(db, 'coupons', appliedCouponCode), {
          usedCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
    });

    // Save immutable snapshots, payment record, history, and customer notification
    const batch = writeBatch(db);
    for (const vi of verifiedItems) {
      batch.set(doc(collection(db, 'orderItems')), {
        orderId: orderRef.id,
        customerId: input.customerId,
        itemId: vi.itemId,
        itemType: vi.itemType,
        titleSnapshot: clampStr(vi.title, 140),
        variantSnapshot: clampStr(vi.variantLabel, 100),
        skuSnapshot: clampStr(vi.sku, 60),
        unitPriceBdt: vi.unitPriceBdt,
        quantity: vi.quantity,
        subtotalBdt: vi.subtotalBdt,
        createdAt: serverTimestamp(),
      });
    }
    const cleanSender = clampStr(input.paymentSenderNumber, 48);
    const cleanTrxId = clampStr(input.paymentTrxId, 64).toUpperCase();
    batch.set(doc(collection(db, 'payments')), {
      orderId: orderRef.id,
      orderNumber,
      customerId: input.customerId,
      method: input.paymentMethod,
      amountBdt: totalBdt,
      currency: 'BDT',
      status: 'sandbox_pending',
      mode: 'sandbox',
      reference: cleanTrxId || `SBX-${orderNumber}`,
      senderNumber: cleanSender,
      trxId: cleanTrxId,
      gatewayPayloadNote: cleanTrxId
        ? `Customer submitted TrxID ${cleanTrxId}${cleanSender ? ` from ${cleanSender}` : ''} (pending verification)`
        : `Order placed via ${input.paymentMethod} (Sandbox Mode)`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'orders', orderRef.id, 'history')), {
      orderId: orderRef.id,
      status: 'pending',
      note: cleanTrxId
        ? `Order placed via ${input.paymentMethod.replace(/_/g, ' ')}. TrxID: ${cleanTrxId}${cleanSender ? ` (${cleanSender})` : ''} — awaiting verification.`
        : `Order placed in Sandbox Mode (${input.paymentMethod.replace(/_/g, ' ')}).`,
      actorId: input.customerId,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    await pushNotification(
      input.customerId,
      'Order Received',
      `Your order ${orderNumber} has been received (Sandbox Mode).`,
      'order',
    );
    return { id: orderRef.id, orderNumber, totalBdt };
  } catch (err) {
    if (err instanceof Error && !err.message.includes('permission')) throw err;
    handleFirestoreError(err, OperationType.CREATE, 'orders');
  }
}

export async function fetchCustomerOrders(customerId: string): Promise<OrderRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders'), where('customerId', '==', customerId), limit(100)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function fetchOrderByIdForUser(orderId: string): Promise<OrderRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'orders', orderId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<OrderRecord, 'id'>) };
  } catch {
    return null;
  }
}

export async function fetchOrderByNumberForUser(orderNumber: string, uid: string, isAdmin: boolean): Promise<OrderRecord | null> {
  const clean = orderNumber.trim().toUpperCase();
  if (!clean) return null;
  try {
    const q = isAdmin
      ? query(collection(db, 'orders'), where('orderNumber', '==', clean), limit(1))
      : query(collection(db, 'orders'), where('orderNumber', '==', clean), where('customerId', '==', uid), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const hit = snap.docs[0];
    return { id: hit.id, ...(hit.data() as Omit<OrderRecord, 'id'>) };
  } catch {
    return null;
  }
}

export async function fetchOrderItems(orderId: string, customerId?: string): Promise<OrderItemSnapshotRecord[]> {
  try {
    const q = customerId
      ? query(collection(db, 'orderItems'), where('orderId', '==', orderId), where('customerId', '==', customerId), limit(50))
      : query(collection(db, 'orderItems'), where('orderId', '==', orderId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderItemSnapshotRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchOrderHistory(orderId: string): Promise<OrderHistoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders', orderId, 'history'), orderBy('createdAt', 'desc'), limit(40)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderHistoryRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchOrderMessages(orderId: string): Promise<OrderMessageRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'orders', orderId, 'messages'), orderBy('createdAt', 'asc'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderMessageRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function sendOrderMessage(
  orderId: string,
  senderId: string,
  senderName: string,
  senderRole: UserRole,
  body: string,
): Promise<void> {
  try {
    await addDoc(collection(db, 'orders', orderId, 'messages'), {
      orderId,
      senderId,
      senderName: clampStr(senderName, 80),
      senderRole,
      body: clampStr(body, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}/messages`);
  }
}

export async function updateOrderStatusWithHistory(
  orderId: string,
  nextStatus: OrderStatus,
  note: string,
  actorId: string,
  customerId?: string,
  orderNumber?: string,
  adminInternalNote?: string,
  adminCustomerNote?: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const patch: Record<string, unknown> = {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    };
    if (adminInternalNote !== undefined) patch.adminInternalNote = clampStr(adminInternalNote, 600);
    if (adminCustomerNote !== undefined) patch.adminCustomerNote = clampStr(adminCustomerNote, 600);
    batch.update(doc(db, 'orders', orderId), patch);
    batch.set(doc(collection(db, 'orders', orderId, 'history')), {
      orderId,
      status: nextStatus,
      note: clampStr(note || `Order moved to ${nextStatus.replace(/_/g, ' ')}`, 300),
      actorId,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    if (customerId) {
      await pushNotification(
        customerId,
        'Order Status Updated',
        `Order ${orderNumber || orderId} is now ${nextStatus.replace(/_/g, ' ')}.`,
        'order',
      );
    }
    await writeAuditLog(actorId, 'order_status_updated', 'orders', orderId, `Order ${orderNumber || orderId} -> ${nextStatus}`);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

/* =========================================================================
 * Payments, Refunds, Reviews, Support
 * ========================================================================= */
export async function fetchCustomerPayments(customerId: string): Promise<PaymentRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'payments'), where('customerId', '==', customerId), limit(100)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function adminUpdatePaymentStatus(
  actorId: string,
  paymentId: string,
  orderId: string,
  customerId: string,
  nextStatus: PaymentRecord['status'],
  note?: string,
  actorEmail?: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payments', paymentId), {
      status: nextStatus,
      gatewayPayloadNote: clampStr(note, 200),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orders', orderId), {
      paymentStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await pushNotification(customerId, 'Payment Status Updated', `Payment status is now ${nextStatus.replace(/_/g, ' ')}.`, 'payment');
    await writeAuditLog(actorId, 'payment_status_updated', 'payments', paymentId, `Payment -> ${nextStatus}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${paymentId}`);
  }
}

/* =========================================================================
 * Wallet Deposits (All Working Payment Methods · Atomic Admin Credit)
 * ========================================================================= */
const ALLOWED_DEPOSIT_METHODS: DepositPaymentMethod[] = [
  'bkash_sandbox',
  'nagad_sandbox',
  'rocket_sandbox',
  'upay_sandbox',
  'cellfin_sandbox',
  'bank_transfer_bd',
  'sslcommerz_sandbox',
  'card_sandbox',
  'stripe_sandbox',
];

export async function createWalletDeposit(input: {
  customerId: string;
  customerName: string;
  customerEmail?: string;
  method: DepositPaymentMethod;
  amountBdt: number;
  senderNumber?: string;
  trxId?: string;
  customerNote?: string;
}): Promise<{ id: string; depositNumber: string; amountBdt: number }> {
  const cleanAmount = Math.round(Number(input.amountBdt));
  if (!Number.isFinite(cleanAmount) || cleanAmount < 10 || cleanAmount > 500000) {
    throw new Error('Deposit amount must be between BDT 10 and BDT 500,000.');
  }
  if (!ALLOWED_DEPOSIT_METHODS.includes(input.method)) {
    throw new Error('Selected payment method does not support wallet deposits.');
  }
  const depositNumber = generateDepositNumber();
  const cleanSender = clampStr(input.senderNumber, 48);
  const cleanTrxId = clampStr(input.trxId, 64).toUpperCase();
  try {
    const depRef = await addDoc(collection(db, 'walletDeposits'), {
      depositNumber,
      customerId: input.customerId,
      customerName: clampStr(input.customerName, 100),
      customerEmail: clampStr(input.customerEmail, 160),
      method: input.method,
      amountBdt: cleanAmount,
      currency: 'BDT',
      senderNumber: cleanSender,
      trxId: cleanTrxId,
      customerNote: clampStr(input.customerNote, 400),
      status: 'pending',
      mode: 'sandbox',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await pushNotification(
      input.customerId,
      'Deposit Request Submitted',
      `Deposit ${depositNumber} for BDT ${cleanAmount} is pending store verification.`,
      'payment',
    );
    return { id: depRef.id, depositNumber, amountBdt: cleanAmount };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'walletDeposits');
  }
}

export async function fetchCustomerDeposits(customerId: string): Promise<WalletDepositRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'walletDeposits'), where('customerId', '==', customerId), limit(100)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WalletDepositRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function adminReviewWalletDeposit(
  actorId: string,
  depositId: string,
  decision: 'approved' | 'rejected',
  adminNote?: string,
  actorEmail?: string,
): Promise<{ customerId: string; depositNumber: string; amountBdt: number }> {
  try {
    const depRef = doc(db, 'walletDeposits', depositId);
    const result = await runTransaction(db, async (tx) => {
      const depSnap = await tx.get(depRef);
      if (!depSnap.exists()) {
        throw new Error('Deposit request not found.');
      }
      const dep = depSnap.data() as Omit<WalletDepositRecord, 'id'>;
      if (dep.status !== 'pending') {
        throw new Error(`Deposit is already ${dep.status}.`);
      }
      tx.update(depRef, {
        status: decision,
        adminNote: clampStr(adminNote, 400),
        reviewedBy: actorId,
        updatedAt: serverTimestamp(),
      });
      if (decision === 'approved') {
        tx.update(doc(db, 'users', dep.customerId), {
          walletBalanceBdt: increment(Math.max(0, Math.round(dep.amountBdt))),
          updatedAt: serverTimestamp(),
        });
      }
      return {
        customerId: dep.customerId,
        depositNumber: dep.depositNumber,
        amountBdt: Math.round(dep.amountBdt),
      };
    });
    await pushNotification(
      result.customerId,
      decision === 'approved' ? 'Deposit Approved' : 'Deposit Rejected',
      decision === 'approved'
        ? `Your deposit ${result.depositNumber} (BDT ${result.amountBdt}) has been approved and credited to your wallet.`
        : `Your deposit ${result.depositNumber} (BDT ${result.amountBdt}) was rejected.${adminNote ? ` Note: ${clampStr(adminNote, 180)}` : ''}`,
      'payment',
    );
    await writeAuditLog(
      actorId,
      decision === 'approved' ? 'deposit_approved' : 'deposit_rejected',
      'walletDeposits',
      depositId,
      `${result.depositNumber} (BDT ${result.amountBdt}) -> ${decision}`,
      actorEmail,
    );
    return result;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('permission')) throw err;
    handleFirestoreError(err, OperationType.UPDATE, `walletDeposits/${depositId}`);
  }
}

export async function fetchCustomerRefunds(customerId: string): Promise<RefundRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'refunds'), where('customerId', '==', customerId), limit(60)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RefundRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function createRefundRequest(input: {
  orderId: string;
  orderNumber?: string;
  customerId: string;
  amountBdt: number;
  reason: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'refunds'), {
      orderId: input.orderId,
      orderNumber: clampStr(input.orderNumber, 40),
      customerId: input.customerId,
      amountBdt: Math.max(0, Math.round(input.amountBdt)),
      reason: clampStr(input.reason, 500),
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'refunds');
  }
}

export async function adminDecideRefund(
  actorId: string,
  refundId: string,
  orderId: string,
  customerId: string,
  status: RefundRecord['status'],
  adminNote?: string,
  actorEmail?: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'refunds', refundId), {
      status,
      adminNote: clampStr(adminNote, 400),
      updatedAt: serverTimestamp(),
    });
    if (status === 'processed') {
      batch.update(doc(db, 'orders', orderId), {
        status: 'refunded',
        paymentStatus: 'refunded',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await pushNotification(customerId, 'Refund Update', `Your refund request is now ${status}.`, 'refund');
    await writeAuditLog(actorId, 'refund_decided', 'refunds', refundId, `Refund -> ${status}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `refunds/${refundId}`);
  }
}

export async function fetchItemReviews(itemId: string): Promise<ReviewRecord[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'reviews'),
        where('itemId', '==', itemId),
        where('status', '==', 'published'),
        limit(60),
      ),
    );
    return sortByCreatedDesc(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) })),
    );
  } catch {
    return [];
  }
}

export async function submitOrderReview(input: {
  orderId: string;
  itemId: string;
  itemType: 'product' | 'service';
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'reviews'), {
      orderId: input.orderId,
      itemId: input.itemId,
      itemType: input.itemType,
      customerId: input.customerId,
      customerName: clampStr(input.customerName, 80),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      comment: clampStr(input.comment, 800),
      status: 'published',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'reviews');
  }
}

export async function adminModerateReview(
  actorId: string,
  reviewId: string,
  status: 'published' | 'hidden',
  actorEmail?: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { status });
    await writeAuditLog(actorId, 'review_moderated', 'reviews', reviewId, `Review set to ${status}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function adminDeleteReview(actorId: string, reviewId: string, actorEmail?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    await writeAuditLog(actorId, 'review_deleted', 'reviews', reviewId, `Deleted review ${reviewId}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

export async function fetchMySupportTickets(uid: string): Promise<SupportTicketRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'supportTickets'), where('ownerId', '==', uid), limit(60)));
    return sortByCreatedDesc(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketRecord, 'id'>) })));
  } catch {
    return [];
  }
}

export async function createSupportTicket(input: {
  ownerId: string;
  ownerName: string;
  orderId?: string;
  type: SupportTicketRecord['type'];
  subject: string;
  message: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'supportTickets'), {
      ownerId: input.ownerId,
      ownerName: clampStr(input.ownerName, 80),
      orderId: clampStr(input.orderId, 80),
      type: input.type,
      subject: clampStr(input.subject, 140),
      message: clampStr(input.message, 1500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'supportTickets');
  }
}

export async function adminUpdateTicketStatus(
  actorId: string,
  ticketId: string,
  ownerId: string,
  status: SupportTicketRecord['status'],
  adminResponse?: string,
  actorEmail?: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status,
      adminResponse: clampStr(adminResponse, 1200),
      updatedAt: serverTimestamp(),
    });
    await pushNotification(ownerId, 'Support Ticket Reply', `Your ticket status is now ${status.replace('_', ' ')}.`, 'support');
    await writeAuditLog(actorId, 'ticket_updated', 'supportTickets', ticketId, `Ticket -> ${status}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

/* =========================================================================
 * Super Admin Full Data Snapshot (NO provider/vendor/payout collections!)
 * ========================================================================= */
export async function fetchAdminSnapshot() {
  try {
    const [
      usersSnap,
      catsSnap,
      subsSnap,
      prodsSnap,
      svcsSnap,
      ordersSnap,
      paymentsSnap,
      depositsSnap,
      refundsSnap,
      reviewsSnap,
      ticketsSnap,
      couponsSnap,
      invSnap,
      auditSnap,
      settingsDoc,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'categories'), limit(200))),
      getDocs(query(collection(db, 'subcategories'), limit(400))),
      getDocs(query(collection(db, 'products'), limit(250))),
      getDocs(query(collection(db, 'services'), limit(200))),
      getDocs(query(collection(db, 'orders'), limit(250))),
      getDocs(query(collection(db, 'payments'), limit(250))),
      getDocs(query(collection(db, 'walletDeposits'), limit(250))),
      getDocs(query(collection(db, 'refunds'), limit(150))),
      getDocs(query(collection(db, 'reviews'), limit(150))),
      getDocs(query(collection(db, 'supportTickets'), limit(150))),
      getDocs(query(collection(db, 'coupons'), limit(100))),
      getDocs(query(collection(db, 'inventory'), limit(250))),
      getDocs(query(collection(db, 'auditLogs'), limit(150))),
      fetchPublicSettings(),
    ]);

    return {
      users: sortByCreatedDesc(usersSnap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfileRecord, 'uid'>) }))),
      categories: catsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }))
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
      subcategories: subsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SubcategoryRecord, 'id'>) }))
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
      products: sortByCreatedDesc(prodsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) }))),
      services: sortByCreatedDesc(svcsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) }))),
      orders: sortByCreatedDesc(ordersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }))),
      payments: sortByCreatedDesc(paymentsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))),
      deposits: sortByCreatedDesc(depositsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WalletDepositRecord, 'id'>) }))),
      refunds: sortByCreatedDesc(refundsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RefundRecord, 'id'>) }))),
      reviews: sortByCreatedDesc(reviewsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) }))),
      tickets: sortByCreatedDesc(ticketsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketRecord, 'id'>) }))),
      coupons: couponsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CouponRecord, 'id'>) })),
      inventory: invSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryRecord, 'id'>) })),
      auditLogs: sortByCreatedDesc(auditSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }))),
      settings: settingsDoc,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin-snapshot');
  }
}

export async function adminToggleUserStatus(
  actorId: string,
  targetUid: string,
  status: 'active' | 'suspended',
  actorEmail?: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      accountStatus: status,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(actorId, 'customer_status_updated', 'users', targetUid, `Account status -> ${status}`, actorEmail);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminBroadcastNotification(
  actorId: string,
  userIds: string[],
  title: string,
  message: string,
  actorEmail?: string,
): Promise<number> {
  const unique = Array.from(new Set(userIds)).slice(0, 100);
  if (unique.length === 0) return 0;
  try {
    const batch = writeBatch(db);
    for (const uid of unique) {
      batch.set(doc(collection(db, 'notifications')), {
        userId: uid,
        title: clampStr(title, 120),
        message: clampStr(message, 500),
        type: 'system',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await writeAuditLog(actorId, 'notification_broadcast', 'notifications', 'bulk', `Sent to ${unique.length} customer(s): ${title}`, actorEmail);
    return unique.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'notifications');
  }
}

export type AdminSnapshot = NonNullable<Awaited<ReturnType<typeof fetchAdminSnapshot>>>;
