import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './firebase.ts';
import { CATALOG_TREE, FLAT_DEFAULT_SUBCATEGORIES } from './catalogTree.ts';
import { DEMO_PROVIDERS_SEED, DEMO_SERVICES_SEED, STRICT_CATEGORIES } from './catalog.ts';
import type {
  AuditLogRecord,
  AvailabilityStatus,
  CartItem,
  CategoryId,
  CategoryRecord,
  CurrencyCode,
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
  PayoutRequestRecord,
  ProductRecord,
  ProductStatus,
  ProductVariantOption,
  ProviderApplicationRecord,
  ProviderAssignmentRecord,
  PublicProviderRecord,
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
  WishlistItemRecord,
} from '../types/marketplace.ts';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, 120) || 'item';
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || `cat-${Date.now()}`;
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  defaultLanguage: LanguageCode = 'en',
  defaultCurrency: CurrencyCode = 'BDT',
): Promise<UserProfileRecord> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileRecord;
    }
    const profileData = {
      uid,
      email: email.slice(0, 254),
      displayName: (displayName || email.split('@')[0] || 'User').slice(0, 100),
      language: defaultLanguage,
      currency: defaultCurrency,
      role: 'customer' as UserRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profileData);
    const created = await getDoc(ref);
    return created.data() as UserProfileRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ResolvedRoles {
  isAdmin: boolean;
  isProvider: boolean;
  primaryRole: UserRole;
}

/**
 * Authoritatively checks Firestore RBAC collections (`admins/{uid}`, `roles/{uid}`,
 * and verified `providers/{uid}`) after sign-in. Never grants admin from email strings.
 */
export async function resolveAuthorizedRoles(
  uid: string,
  emailVerified: boolean,
): Promise<ResolvedRoles> {
  if (!emailVerified) {
    return { isAdmin: false, isProvider: false, primaryRole: 'customer' };
  }
  const [adminSnap, roleSnap, providerSnap] = await Promise.all([
    getDoc(doc(db, 'admins', uid)).catch(() => null),
    getDoc(doc(db, 'roles', uid)).catch(() => null),
    getDoc(doc(db, 'providers', uid)).catch(() => null),
  ]);
  const roleDocData = roleSnap?.exists() ? (roleSnap.data() as { role?: string }) : null;
  const isAdmin = Boolean(adminSnap?.exists() || roleDocData?.role === 'admin');
  const isProvider = Boolean(
    isAdmin || roleDocData?.role === 'provider' || (providerSnap?.exists() && Boolean(providerSnap.data()?.verified)),
  );
  const primaryRole: UserRole = isAdmin ? 'admin' : isProvider ? 'provider' : 'customer';
  return { isAdmin, isProvider, primaryRole };
}

export async function updateProviderAvailability(
  providerId: string,
  available: boolean,
): Promise<void> {
  const path = `providers/${providerId}`;
  try {
    await updateDoc(doc(db, 'providers', providerId), {
      available,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfileRecord, 'displayName' | 'phone' | 'country' | 'language' | 'currency'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) payload.displayName = updates.displayName.trim().slice(0, 100);
    if (updates.phone !== undefined) payload.phone = updates.phone.trim().slice(0, 32);
    if (updates.country !== undefined) payload.country = updates.country.trim().slice(0, 80);
    if (updates.language !== undefined) payload.language = updates.language;
    if (updates.currency !== undefined) payload.currency = updates.currency;
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Site Settings (with fallback read from legacy platformSettings) ----------
export async function fetchPublicSettings(): Promise<SiteSettingsRecord | null> {
  try {
    const siteSnap = await getDoc(doc(db, 'siteSettings', 'public_config'));
    if (siteSnap.exists()) return siteSnap.data() as SiteSettingsRecord;
    const legacySnap = await getDoc(doc(db, 'platformSettings', 'public_config'));
    if (legacySnap.exists()) return legacySnap.data() as SiteSettingsRecord;
    return null;
  } catch (error) {
    console.warn('Could not read public site settings:', error);
    return null;
  }
}

export async function saveSiteSettings(
  actorId: string,
  settings: Omit<SiteSettingsRecord, 'updatedAt'>,
): Promise<void> {
  const path = 'siteSettings/public_config';
  try {
    const payload: Record<string, unknown> = {
      siteName: (settings.siteName ?? 'BX MOBILE ZONE').trim().slice(0, 80),
      logoUrl: (settings.logoUrl ?? '').trim().slice(0, 400),
      faviconUrl: (settings.faviconUrl ?? '').trim().slice(0, 400),
      supportEmail: (settings.supportEmail ?? '').trim().slice(0, 120),
      supportPhone: (settings.supportPhone ?? '').trim().slice(0, 40),
      defaultCurrency: settings.defaultCurrency,
      defaultLanguage: settings.defaultLanguage,
      commissionPercent: Math.max(0, Math.min(40, Number(settings.commissionPercent))),
      heroTitleEn: (settings.heroTitleEn ?? '').trim().slice(0, 160),
      heroTitleBn: (settings.heroTitleBn ?? '').trim().slice(0, 200),
      announcementEn: (settings.announcementEn ?? '').trim().slice(0, 260),
      announcementBn: (settings.announcementBn ?? '').trim().slice(0, 300),
      seoDescription: (settings.seoDescription ?? '').trim().slice(0, 300),
      paymentMode: 'sandbox',
      updatedAt: serverTimestamp(),
    };
    const batch = writeBatch(db);
    batch.set(doc(db, 'siteSettings', 'public_config'), payload);
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'UPDATE_SITE_SETTINGS',
      targetType: 'siteSettings',
      targetId: 'public_config',
      summary: 'Updated site branding, currency, commission, and sandbox config.',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export const savePlatformSettings = (settings: Omit<SiteSettingsRecord, 'updatedAt'>) =>
  saveSiteSettings('admin', settings);

// ---------- Categories & Subcategories ----------
export async function fetchCategories(): Promise<CategoryRecord[]> {
  try {
    const q = query(collection(db, 'categories'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return CATALOG_TREE.map(({ subcategories: _s, gradientClass: _g, ...cat }) => cat);
    }
    return snap.docs
      .map((d) => ({ ...(d.data() as CategoryRecord), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch {
    return CATALOG_TREE.map(({ subcategories: _s, gradientClass: _g, ...cat }) => cat);
  }
}

export async function fetchAllCategoriesAdmin(): Promise<CategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), limit(100)));
    return snap.docs
      .map((d) => ({ ...(d.data() as CategoryRecord), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function fetchSubcategories(): Promise<SubcategoryRecord[]> {
  try {
    const q = query(collection(db, 'subcategories'), where('published', '==', true), limit(250));
    const snap = await getDocs(q);
    if (snap.empty) return FLAT_DEFAULT_SUBCATEGORIES;
    return snap.docs
      .map((d) => ({ ...(d.data() as SubcategoryRecord), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch {
    return FLAT_DEFAULT_SUBCATEGORIES;
  }
}

export async function fetchAllSubcategoriesAdmin(): Promise<SubcategoryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'subcategories'), limit(300)));
    return snap.docs
      .map((d) => ({ ...(d.data() as SubcategoryRecord), id: d.id }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subcategories');
  }
}

export async function initializeCategoryTree(actorId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const cat of CATALOG_TREE) {
      batch.set(
        doc(db, 'categories', cat.id),
        {
          id: cat.id,
          slug: cat.slug,
          nameEn: cat.nameEn,
          nameBn: cat.nameBn,
          descriptionEn: cat.descriptionEn,
          descriptionBn: cat.descriptionBn,
          icon: cat.icon ?? 'Folder',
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
            id: sub.id,
            categoryId: cat.id,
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
    batch.set(
      doc(db, 'siteSettings', 'public_config'),
      {
        siteName: 'BX MOBILE ZONE',
        defaultCurrency: 'BDT',
        defaultLanguage: 'en',
        commissionPercent: 10,
        announcementEn: 'Payments operate in Sandbox Mode — no real charges are processed.',
        announcementBn: 'বর্তমানে পেমেন্ট স্যান্ডবক্স / টেস্ট মোডে চলে — কোনো আসল চার্জ কাটা হয় না।',
        paymentMode: 'sandbox',
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'INIT_13_CATEGORY_TREE',
      targetType: 'categories',
      targetId: 'catalog_tree',
      summary: `Initialized ${CATALOG_TREE.length} main categories and ${FLAT_DEFAULT_SUBCATEGORIES.length} subcategories (no fake products seeded).`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function adminUpsertCategory(
  actorId: string,
  input: {
    id?: string;
    nameEn: string;
    nameBn: string;
    descriptionEn: string;
    descriptionBn: string;
    icon?: string;
    imageUrl?: string;
    order: number;
    active: boolean;
  },
): Promise<string> {
  const slug = slugify(input.id || input.nameEn);
  const id = sanitizeId(slug);
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'categories', id),
      {
        id,
        slug,
        nameEn: input.nameEn.trim().slice(0, 120),
        nameBn: (input.nameBn.trim() || input.nameEn.trim()).slice(0, 160),
        descriptionEn: input.descriptionEn.trim().slice(0, 500),
        descriptionBn: input.descriptionBn.trim().slice(0, 600),
        icon: (input.icon ?? 'Folder').trim().slice(0, 60),
        imageUrl: (input.imageUrl ?? '').trim().slice(0, 500),
        order: Math.max(1, Math.round(input.order)),
        published: input.active,
        active: input.active,
        updatedBy: actorId,
        ...(input.id ? {} : { createdBy: actorId, createdAt: serverTimestamp() }),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: input.id ? 'UPDATE_CATEGORY' : 'CREATE_CATEGORY',
      targetType: 'category',
      targetId: id,
      summary: `${input.id ? 'Updated' : 'Created'} category "${input.nameEn}"`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${id}`);
  }
}

export async function adminDeleteCategory(actorId: string, categoryId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'categories', categoryId));
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'DELETE_CATEGORY',
      targetType: 'category',
      targetId: categoryId,
      summary: `Deleted category ${categoryId}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function adminUpsertSubcategory(
  actorId: string,
  input: {
    id?: string;
    categoryId: string;
    nameEn: string;
    nameBn?: string;
    descriptionEn?: string;
    order: number;
    published: boolean;
  },
): Promise<string> {
  const id = sanitizeId(input.id || slugify(`${input.categoryId}-${input.nameEn}`));
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'subcategories', id),
      {
        id,
        categoryId: sanitizeId(input.categoryId),
        nameEn: input.nameEn.trim().slice(0, 120),
        nameBn: (input.nameBn ?? '').trim().slice(0, 160),
        descriptionEn: (input.descriptionEn ?? '').trim().slice(0, 400),
        order: Math.max(1, Math.round(input.order)),
        published: input.published,
        ...(input.id ? {} : { createdAt: serverTimestamp() }),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: input.id ? 'UPDATE_SUBCATEGORY' : 'CREATE_SUBCATEGORY',
      targetType: 'subcategory',
      targetId: id,
      summary: `${input.id ? 'Updated' : 'Created'} subcategory "${input.nameEn}"`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subcategories/${id}`);
  }
}

export async function adminDeleteSubcategory(actorId: string, subcategoryId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'subcategories', subcategoryId));
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'DELETE_SUBCATEGORY',
      targetType: 'subcategory',
      targetId: subcategoryId,
      summary: `Deleted subcategory ${subcategoryId}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `subcategories/${subcategoryId}`);
  }
}

// ---------- Products (Physical, Digital, Rental, License, Credit, Firmware) ----------
export async function fetchPublishedProducts(categoryId?: string): Promise<ProductRecord[]> {
  try {
    const q = categoryId
      ? query(
          collection(db, 'products'),
          where('published', '==', true),
          where('categoryId', '==', categoryId),
          limit(100),
        )
      : query(collection(db, 'products'), where('published', '==', true), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchProductById(productId: string): Promise<ProductRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ProductRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${productId}`);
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
  },
): Promise<string> {
  const ref = input.id ? doc(db, 'products', input.id) : doc(collection(db, 'products'));
  const cleanImages = (input.imageUrls ?? [])
    .map((u) => u.trim())
    .filter((u) => u.length > 0)
    .slice(0, 8);
  const payload: Record<string, unknown> = {
    titleEn: input.titleEn.trim().slice(0, 140),
    titleBn: (input.titleBn ?? '').trim().slice(0, 160),
    descriptionEn: input.descriptionEn.trim().slice(0, 2000),
    descriptionBn: (input.descriptionBn ?? '').trim().slice(0, 2200),
    categoryId: sanitizeId(input.categoryId),
    subcategoryId: input.subcategoryId ? sanitizeId(input.subcategoryId) : '',
    subcategoryName: (input.subcategoryName ?? '').trim().slice(0, 120),
    itemType: input.itemType,
    brand: (input.brand ?? '').trim().slice(0, 80),
    sku: (input.sku ?? '').trim().slice(0, 64),
    priceBdt: Math.max(0, Math.min(50000000, Number(input.priceBdt))),
    discountPercent: Math.max(0, Math.min(95, Number(input.discountPercent ?? 0))),
    stock: Math.max(0, Math.round(Number(input.stock ?? 0))),
    lowStockThreshold: Math.max(0, Math.round(Number(input.lowStockThreshold ?? 5))),
    availability: input.availability,
    deliveryEstimate: (input.deliveryEstimate ?? 'Instant - 24h').trim().slice(0, 80),
    imageUrls: cleanImages,
    variants: (input.variants ?? []).slice(0, 12),
    rentalDurations: (input.rentalDurations ?? []).slice(0, 8),
    providerId: input.providerId ? sanitizeId(input.providerId) : 'bx_official',
    providerName: (input.providerName ?? 'BX MOBILE ZONE').trim().slice(0, 100),
    status: input.status,
    published: input.published && input.status === 'published',
    featured: Boolean(input.featured),
    updatedBy: actorId,
    updatedAt: serverTimestamp(),
  };
  if (!input.id) {
    payload.createdBy = actorId;
    payload.createdAt = serverTimestamp();
  }
  try {
    const batch = writeBatch(db);
    if (input.id) {
      batch.update(ref, payload);
    } else {
      batch.set(ref, payload);
    }
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: input.id ? 'UPDATE_PRODUCT' : 'CREATE_PRODUCT',
      targetType: 'product',
      targetId: ref.id,
      summary: `${input.id ? 'Updated' : 'Created'} product "${input.titleEn}" (${input.status})`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${ref.id}`);
  }
}

export async function adminDeleteProduct(actorId: string, productId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'products', productId));
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'DELETE_PRODUCT',
      targetType: 'product',
      targetId: productId,
      summary: `Deleted product ${productId}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

// ---------- Services ----------
export async function fetchApprovedServices(category?: CategoryId): Promise<ServiceRecord[]> {
  const path = 'services';
  try {
    const q = category
      ? query(
          collection(db, path),
          where('status', '==', 'approved'),
          where('categoryId', '==', category),
          limit(80),
        )
      : query(collection(db, path), where('status', '==', 'approved'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchServiceById(serviceId: string): Promise<ServiceRecord | null> {
  const path = `services/${serviceId}`;
  try {
    const snap = await getDoc(doc(db, 'services', serviceId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ServiceRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchVerifiedProviders(): Promise<PublicProviderRecord[]> {
  const path = 'providers';
  try {
    const q = query(collection(db, path), where('verified', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicProviderRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchProviderById(providerId: string): Promise<PublicProviderRecord | null> {
  const path = `providers/${providerId}`;
  try {
    const snap = await getDoc(doc(db, 'providers', providerId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<PublicProviderRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchServiceReviews(serviceId: string): Promise<ReviewRecord[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('serviceId', '==', serviceId),
      where('rating', '>=', 1),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function seedMarketplaceCatalog(actorId: string): Promise<void> {
  const path = 'categories';
  try {
    const batch = writeBatch(db);
    for (const cat of STRICT_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        id: cat.id,
        slug: cat.slug,
        nameEn: cat.nameEn,
        nameBn: cat.nameBn,
        descriptionEn: cat.descriptionEn,
        descriptionBn: cat.descriptionBn,
        order: cat.order,
        imageUrl: cat.imageUrl ?? '',
        active: true,
        published: true,
      });
    }
    for (const prov of DEMO_PROVIDERS_SEED) {
      batch.set(doc(db, 'providers', prov.id), {
        ownerId: prov.ownerId,
        businessName: prov.businessName,
        headline: prov.headline ?? '',
        bio: prov.bio ?? '',
        country: prov.country,
        city: prov.city ?? '',
        categories: prov.categories,
        skills: prov.skills ?? [],
        verified: true,
        ratingAvg: prov.ratingAvg ?? 0,
        ratingCount: prov.ratingCount ?? 0,
        completedJobs: prov.completedJobs ?? 0,
        responseTime: prov.responseTime ?? 'Under 1 hour',
        available: true,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const svc of DEMO_SERVICES_SEED) {
      batch.set(doc(db, 'services', svc.id), {
        providerId: svc.providerId,
        providerName: svc.providerName,
        categoryId: svc.categoryId,
        subcategory: svc.subcategory,
        titleEn: svc.titleEn,
        titleBn: svc.titleBn ?? '',
        descriptionEn: svc.descriptionEn,
        descriptionBn: svc.descriptionBn ?? '',
        basePriceBdt: svc.basePriceBdt,
        deliveryDays: svc.deliveryDays,
        serviceMode: svc.serviceMode,
        country: svc.country ?? 'Bangladesh',
        imageUrl: svc.imageUrl ?? '',
        ratingAvg: svc.ratingAvg ?? 0,
        ratingCount: svc.ratingCount ?? 0,
        status: 'approved',
        isDemo: true,
        packages: svc.packages ?? [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'SEED_DEMO_CATALOG',
      targetType: 'catalog',
      targetId: 'legacy_seed',
      summary: 'Initialized legacy demo services.',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Wishlist ----------
export async function fetchUserWishlist(uid: string): Promise<WishlistItemRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'wishlists', uid, 'items'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WishlistItemRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function addToWishlist(
  uid: string,
  item: Omit<WishlistItemRecord, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  const id = sanitizeId(`${item.itemType}_${item.itemId}`);
  try {
    await setDoc(doc(db, 'wishlists', uid, 'items', id), {
      ownerId: uid,
      itemId: sanitizeId(item.itemId),
      itemType: item.itemType,
      title: item.title.trim().slice(0, 160),
      priceBdt: Math.max(0, Number(item.priceBdt)),
      imageUrl: (item.imageUrl ?? '').trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wishlists/${uid}/items/${id}`);
  }
}

export async function removeFromWishlist(uid: string, wishlistDocId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'wishlists', uid, 'items', wishlistDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `wishlists/${uid}/items/${wishlistDocId}`);
  }
}

// ---------- Provider Applications & Listings ----------
export async function submitProviderApplication(
  applicantId: string,
  payload: {
    businessName: string;
    country: string;
    city: string;
    phone: string;
    categories: CategoryId[];
    skills: string[];
    experienceYears: number;
    bio: string;
    verificationNote: string;
  },
): Promise<void> {
  const path = `providerApplications/${applicantId}`;
  try {
    await setDoc(doc(db, 'providerApplications', applicantId), {
      applicantId,
      businessName: payload.businessName.trim().slice(0, 100),
      country: payload.country.trim().slice(0, 80),
      city: payload.city.trim().slice(0, 80),
      phone: payload.phone.trim().slice(0, 32),
      categories: payload.categories.slice(0, 13),
      skills: payload.skills.slice(0, 16).map((s) => s.trim().slice(0, 60)),
      experienceYears: Math.max(0, Math.min(60, Math.round(payload.experienceYears))),
      bio: payload.bio.trim().slice(0, 800),
      verificationNote: payload.verificationNote.trim().slice(0, 500),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchMyProviderApplication(uid: string): Promise<ProviderApplicationRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'providerApplications', uid));
    return snap.exists()
      ? ({ id: snap.id, ...(snap.data() as Omit<ProviderApplicationRecord, 'id'>) })
      : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `providerApplications/${uid}`);
  }
}

export async function fetchProviderServices(providerId: string): Promise<ServiceRecord[]> {
  const path = 'services';
  try {
    const q = query(collection(db, path), where('providerId', '==', providerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createServiceListing(input: {
  providerId: string;
  providerName: string;
  categoryId: CategoryId;
  subcategory: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn: string;
  descriptionBn?: string;
  basePriceBdt: number;
  deliveryDays: number;
  serviceMode: ServiceMode;
  country: string;
  imageUrl?: string;
  packages: ServicePackage[];
  isAdmin?: boolean;
}): Promise<string> {
  const path = 'services';
  try {
    const ref = doc(collection(db, path));
    await setDoc(ref, {
      providerId: input.providerId,
      providerName: input.providerName.trim().slice(0, 100),
      categoryId: input.categoryId,
      subcategory: input.subcategory.trim().slice(0, 100),
      titleEn: input.titleEn.trim().slice(0, 140),
      titleBn: (input.titleBn ?? '').trim().slice(0, 160),
      descriptionEn: input.descriptionEn.trim().slice(0, 1600),
      descriptionBn: (input.descriptionBn ?? '').trim().slice(0, 1800),
      basePriceBdt: Math.max(100, Math.min(50000000, Number(input.basePriceBdt))),
      deliveryDays: Math.max(1, Math.min(180, Math.round(input.deliveryDays))),
      serviceMode: input.serviceMode,
      country: input.country.trim().slice(0, 80),
      imageUrl: (input.imageUrl ?? '').slice(0, 500),
      ratingAvg: 0,
      ratingCount: 0,
      status: input.isAdmin ? 'approved' : 'pending',
      isDemo: false,
      packages: input.packages.slice(0, 4),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProviderServiceStatus(
  serviceId: string,
  status: ServiceStatus,
): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await updateDoc(doc(db, 'services', serviceId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Customer Addresses, Devices & Notifications ----------
export async function fetchUserAddresses(uid: string): Promise<SavedAddressRecord[]> {
  const path = `users/${uid}/addresses`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'addresses'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedAddressRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addUserAddress(
  uid: string,
  data: Omit<SavedAddressRecord, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  const path = `users/${uid}/addresses`;
  try {
    await addDoc(collection(db, 'users', uid, 'addresses'), {
      ownerId: uid,
      label: data.label.trim().slice(0, 60),
      country: data.country.trim().slice(0, 80),
      city: data.city.trim().slice(0, 80),
      street: data.street.trim().slice(0, 200),
      postalCode: (data.postalCode ?? '').trim().slice(0, 24),
      phone: (data.phone ?? '').trim().slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/addresses/${addressId}`);
  }
}

export async function fetchUserDevices(uid: string): Promise<SavedDeviceRecord[]> {
  const path = `users/${uid}/devices`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'devices'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedDeviceRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addUserDevice(
  uid: string,
  data: Omit<SavedDeviceRecord, 'id' | 'ownerId' | 'createdAt'>,
): Promise<void> {
  const path = `users/${uid}/devices`;
  try {
    await addDoc(collection(db, 'users', uid, 'devices'), {
      ownerId: uid,
      brand: data.brand.trim().slice(0, 60),
      model: data.model.trim().slice(0, 80),
      osVersion: (data.osVersion ?? '').trim().slice(0, 60),
      notes: (data.notes ?? '').trim().slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserDevice(uid: string, deviceId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'devices', deviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/devices/${deviceId}`);
  }
}

export async function fetchUserNotifications(uid: string): Promise<NotificationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'notifications'), limit(25)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function markNotificationRead(uid: string, notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/notifications/${notificationId}`);
  }
}

// ---------- Orders, Immutable Snapshots, Payments & Refunds ----------
export function generateOrderNumber(): string {
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `BXM-${stamp}-${code}`;
}

export async function createOrder(input: {
  customerId: string;
  customerName: string;
  service: ServiceRecord;
  packageName: string;
  priceBdt: number;
  commissionPercent: number;
  currency: CurrencyCode;
  displayAmount: number;
  bookingDate: string;
  deliveryEstimate: string;
  customerNotes: string;
  deviceInfo: string;
  serviceAddress: string;
  contactPhone: string;
  paymentMethod: PaymentMethod;
}): Promise<{ id: string; orderNumber: string }> {
  return createMarketplaceOrder({
    customerId: input.customerId,
    customerName: input.customerName,
    items: [
      {
        key: `${input.service.id}:${input.packageName}`,
        itemId: input.service.id,
        itemType: 'service',
        title: input.service.titleEn,
        categoryId: input.service.categoryId,
        variantLabel: input.packageName,
        unitPriceBdt: input.priceBdt,
        quantity: 1,
        imageUrl: input.service.imageUrl,
        providerId: input.service.providerId,
        providerName: input.service.providerName,
      },
    ],
    commissionPercent: input.commissionPercent,
    currency: input.currency,
    displayAmount: input.displayAmount,
    bookingDate: input.bookingDate,
    deliveryEstimate: input.deliveryEstimate,
    customerNotes: input.customerNotes,
    deviceInfo: input.deviceInfo,
    serviceAddress: input.serviceAddress,
    contactPhone: input.contactPhone,
    paymentMethod: input.paymentMethod,
  });
}

export async function createMarketplaceOrder(input: {
  customerId: string;
  customerName: string;
  items: CartItem[];
  commissionPercent: number;
  currency: CurrencyCode;
  displayAmount: number;
  bookingDate: string;
  deliveryEstimate: string;
  customerNotes: string;
  deviceInfo: string;
  serviceAddress: string;
  contactPhone: string;
  paymentMethod: PaymentMethod;
}): Promise<{ id: string; orderNumber: string }> {
  if (input.items.length === 0) throw new Error('Cart is empty');
  const orderNumber = generateOrderNumber();
  const orderId = sanitizeId(orderNumber);
  const path = `orders/${orderId}`;
  const primary = input.items[0];
  const totalBdt = input.items.reduce((sum, item) => sum + item.unitPriceBdt * item.quantity, 0);
  const commissionBdt = Math.round((totalBdt * Math.max(0, Math.min(40, input.commissionPercent))) / 100);
  const paymentStatus =
    input.paymentMethod === 'pay_on_completion' ? 'sandbox_pending' : 'sandbox_authorized';
  const summaryTitle =
    input.items.length === 1
      ? primary.title.slice(0, 160)
      : `${primary.title.slice(0, 110)} (+${input.items.length - 1} more)`.slice(0, 160);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), {
      orderNumber,
      customerId: input.customerId,
      customerName: input.customerName.trim().slice(0, 100),
      providerId: sanitizeId(primary.providerId || 'bx_official'),
      providerName: (primary.providerName || 'BX MOBILE ZONE').trim().slice(0, 100),
      serviceId: sanitizeId(primary.itemId),
      serviceTitle: summaryTitle,
      categoryId: sanitizeId(primary.categoryId),
      packageName: (primary.variantLabel || `${input.items.length} item(s)`).trim().slice(0, 80),
      priceBdt: Math.max(1, totalBdt),
      commissionBdt,
      currency: input.currency,
      displayAmount: Math.max(0.01, input.displayAmount),
      bookingDate: input.bookingDate.slice(0, 32),
      deliveryEstimate: input.deliveryEstimate.slice(0, 80),
      customerNotes: input.customerNotes.trim().slice(0, 1000),
      deviceInfo: input.deviceInfo.trim().slice(0, 240),
      serviceAddress: input.serviceAddress.trim().slice(0, 300),
      contactPhone: input.contactPhone.trim().slice(0, 32),
      paymentMethod: input.paymentMethod,
      paymentStatus,
      paymentMode: 'sandbox',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const item of input.items) {
      const itemRef = doc(collection(db, 'orderItems'));
      batch.set(itemRef, {
        orderId,
        customerId: input.customerId,
        itemId: sanitizeId(item.itemId),
        itemType: item.itemType,
        titleSnapshot: item.title.trim().slice(0, 160),
        variantSnapshot: (item.variantLabel ?? '').trim().slice(0, 120),
        unitPriceBdt: Math.max(0, item.unitPriceBdt),
        quantity: Math.max(1, Math.min(500, Math.round(item.quantity))),
        subtotalBdt: Math.max(0, item.unitPriceBdt * item.quantity),
        createdAt: serverTimestamp(),
      });
    }

    batch.set(doc(collection(db, 'payments')), {
      orderId,
      customerId: input.customerId,
      method: input.paymentMethod,
      amountBdt: Math.max(0, totalBdt),
      currency: input.currency,
      status: paymentStatus,
      mode: 'sandbox',
      reference: `SBX-${orderNumber}`,
      createdAt: serverTimestamp(),
    });

    batch.set(doc(collection(db, 'orders', orderId, 'history')), {
      orderId,
      status: 'pending',
      note: `Order placed with ${input.items.length} item(s) in Sandbox Mode.`,
      actorId: input.customerId,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return { id: orderId, orderNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCustomerOrders(customerId: string): Promise<OrderRecord[]> {
  try {
    const q = query(collection(db, 'orders'), where('customerId', '==', customerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchCustomerPayments(customerId: string): Promise<PaymentRecord[]> {
  try {
    const q = query(collection(db, 'payments'), where('customerId', '==', customerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchOrderItems(orderId: string, customerId?: string): Promise<OrderItemSnapshotRecord[]> {
  try {
    const q = customerId
      ? query(
          collection(db, 'orderItems'),
          where('orderId', '==', orderId),
          where('customerId', '==', customerId),
          limit(50),
        )
      : query(collection(db, 'orderItems'), where('orderId', '==', orderId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderItemSnapshotRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchCustomerRefunds(customerId: string): Promise<RefundRecord[]> {
  try {
    const q = query(collection(db, 'refunds'), where('customerId', '==', customerId), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RefundRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function createRefundRequest(input: {
  orderId: string;
  customerId: string;
  amountBdt: number;
  reason: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'refunds'), {
      orderId: sanitizeId(input.orderId),
      customerId: input.customerId,
      amountBdt: Math.max(1, input.amountBdt),
      reason: input.reason.trim().slice(0, 400),
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'refunds');
  }
}

export async function fetchProviderOrders(providerId: string): Promise<OrderRecord[]> {
  try {
    const q = query(collection(db, 'orders'), where('providerId', '==', providerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchOrderByNumberForUser(
  orderNumber: string,
  uid: string,
  isAdmin: boolean,
): Promise<OrderRecord | null> {
  const cleanId = sanitizeId(orderNumber.trim().toUpperCase());
  try {
    const snap = await getDoc(doc(db, 'orders', cleanId));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<OrderRecord, 'id'>;
    if (!isAdmin && data.customerId !== uid && data.providerId !== uid) return null;
    return { id: snap.id, ...data };
  } catch {
    return null;
  }
}

export async function updateOrderStatusWithHistory(
  orderId: string,
  status: OrderStatus,
  actorId: string,
  note: string,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'orders', orderId, 'history')), {
      orderId,
      status,
      note: note.trim().slice(0, 300),
      actorId,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOrderHistory(orderId: string): Promise<OrderHistoryRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders', orderId, 'history'), orderBy('createdAt', 'asc'), limit(40)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderHistoryRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchOrderMessages(orderId: string): Promise<OrderMessageRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders', orderId, 'messages'), orderBy('createdAt', 'asc'), limit(100)),
    );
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
  const path = `orders/${orderId}/messages`;
  try {
    await addDoc(collection(db, 'orders', orderId, 'messages'), {
      orderId,
      senderId,
      senderName: senderName.trim().slice(0, 100),
      senderRole,
      body: body.trim().slice(0, 1200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitOrderReview(input: {
  orderId: string;
  serviceId: string;
  providerId: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const path = 'reviews';
  try {
    await addDoc(collection(db, path), {
      orderId: input.orderId,
      serviceId: input.serviceId,
      providerId: input.providerId,
      customerId: input.customerId,
      customerName: input.customerName.trim().slice(0, 100),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------- Payouts & Support Tickets ----------
export async function fetchProviderPayouts(providerId: string): Promise<PayoutRequestRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payoutRequests'), where('providerId', '==', providerId), limit(30)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PayoutRequestRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payoutRequests');
  }
}

export async function createPayoutRequest(input: {
  providerId: string;
  providerName: string;
  amountBdt: number;
  method: PayoutRequestRecord['method'];
  accountNote: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'payoutRequests'), {
      providerId: input.providerId,
      providerName: input.providerName.trim().slice(0, 100),
      amountBdt: Math.max(100, Number(input.amountBdt)),
      method: input.method,
      accountNote: input.accountNote.trim().slice(0, 200),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payoutRequests');
  }
}

export async function fetchMySupportTickets(uid: string): Promise<SupportTicketRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'supportTickets'), where('ownerId', '==', uid), limit(30)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supportTickets');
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
    const payload: Record<string, unknown> = {
      ownerId: input.ownerId,
      ownerName: input.ownerName.trim().slice(0, 100),
      type: input.type,
      subject: input.subject.trim().slice(0, 140),
      message: input.message.trim().slice(0, 1200),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.orderId && input.orderId.trim()) {
      payload.orderId = input.orderId.trim().slice(0, 128);
    }
    await addDoc(collection(db, 'supportTickets'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'supportTickets');
  }
}

// ---------- Super Admin Operations ----------
export async function fetchAdminSnapshot() {
  try {
    const [
      usersSnap,
      appsSnap,
      providersSnap,
      categoriesSnap,
      subcategoriesSnap,
      productsSnap,
      servicesSnap,
      ordersSnap,
      paymentsSnap,
      commissionsSnap,
      payoutsSnap,
      refundsSnap,
      ticketsSnap,
      logsSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(120))),
      getDocs(query(collection(db, 'providerApplications'), limit(100))),
      getDocs(query(collection(db, 'providers'), limit(100))),
      getDocs(query(collection(db, 'categories'), limit(100))),
      getDocs(query(collection(db, 'subcategories'), limit(300))),
      getDocs(query(collection(db, 'products'), limit(150))),
      getDocs(query(collection(db, 'services'), limit(150))),
      getDocs(query(collection(db, 'orders'), limit(150))),
      getDocs(query(collection(db, 'payments'), limit(150))),
      getDocs(query(collection(db, 'commissions'), limit(150))),
      getDocs(query(collection(db, 'payoutRequests'), limit(100))),
      getDocs(query(collection(db, 'refunds'), limit(100))),
      getDocs(query(collection(db, 'supportTickets'), limit(100))),
      getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50))),
    ]);

    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfileRecord),
      applications: appsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProviderApplicationRecord, 'id'>) })),
      providers: providersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PublicProviderRecord, 'id'>) })),
      categories: categoriesSnap.docs
        .map((d) => ({ ...(d.data() as CategoryRecord), id: d.id }))
        .sort((a, b) => a.order - b.order),
      subcategories: subcategoriesSnap.docs
        .map((d) => ({ ...(d.data() as SubcategoryRecord), id: d.id }))
        .sort((a, b) => a.order - b.order),
      products: productsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })),
      services: servicesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRecord, 'id'>) })),
      orders: ordersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })),
      payments: paymentsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })),
      commissions: commissionsSnap.docs.map((d) => {
        const data = d.data() as {
          orderId: string;
          providerId: string;
          grossBdt: number;
          commissionBdt: number;
          netProviderBdt: number;
          ratePercent: number;
        };
        return { id: d.id, ...data };
      }),
      payouts: payoutsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PayoutRequestRecord, 'id'>) })),
      refunds: refundsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RefundRecord, 'id'>) })),
      tickets: ticketsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportTicketRecord, 'id'>) })),
      auditLogs: logsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_snapshot');
  }
}

export async function adminAssignOrderProvider(
  actorId: string,
  order: OrderRecord,
  provider: PublicProviderRecord,
  commissionPercent: number,
  note = 'Assigned by Super Admin',
): Promise<void> {
  try {
    const rate = Math.max(0, Math.min(40, commissionPercent));
    const commissionBdt = Math.round((order.priceBdt * rate) / 100);
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      providerId: provider.id,
      providerName: provider.businessName.slice(0, 100),
      commissionBdt,
      status: 'assigned',
      updatedAt: serverTimestamp(),
    });
    const assignRef = doc(collection(db, 'providerAssignments'));
    batch.set(assignRef, {
      orderId: order.id,
      providerId: provider.id,
      assignedBy: actorId,
      note: note.trim().slice(0, 300),
      createdAt: serverTimestamp(),
    } as Omit<ProviderAssignmentRecord, 'id' | 'createdAt'> & { createdAt: ReturnType<typeof serverTimestamp> });
    batch.set(doc(collection(db, 'commissions')), {
      orderId: order.id,
      providerId: provider.id,
      grossBdt: order.priceBdt,
      commissionBdt,
      netProviderBdt: Math.max(0, order.priceBdt - commissionBdt),
      ratePercent: rate,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'orders', order.id, 'history')), {
      orderId: order.id,
      status: 'assigned',
      note: `Assigned to ${provider.businessName}. ${note}`.slice(0, 300),
      actorId,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: 'ASSIGN_ORDER_PROVIDER',
      targetType: 'order',
      targetId: order.id,
      summary: `Assigned ${order.orderNumber} to ${provider.businessName}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function adminDecideRefund(
  actorId: string,
  refund: RefundRecord,
  status: RefundRecord['status'],
  adminNote: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'refunds', refund.id), {
      status,
      adminNote: adminNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    if (status === 'processed') {
      batch.update(doc(db, 'orders', refund.orderId), {
        status: 'refunded',
        paymentStatus: 'refunded',
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: `REFUND_${status.toUpperCase()}`,
      targetType: 'refund',
      targetId: refund.id,
      summary: `Marked refund for order ${refund.orderId} as ${status}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `refunds/${refund.id}`);
  }
}

export async function adminDecideProviderApplication(
  actorId: string,
  app: ProviderApplicationRecord,
  decision: 'approved' | 'rejected',
  reviewNote: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'providerApplications', app.applicantId), {
      status: decision,
      reviewNote: reviewNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    if (decision === 'approved') {
      batch.set(doc(db, 'providers', app.applicantId), {
        ownerId: app.applicantId,
        businessName: app.businessName,
        headline: `${app.categories.length} approved categories`,
        bio: app.bio,
        country: app.country,
        city: app.city ?? '',
        categories: app.categories,
        skills: app.skills ?? [],
        verified: true,
        ratingAvg: 0,
        ratingCount: 0,
        completedJobs: 0,
        responseTime: 'Under 1 hour',
        available: true,
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', app.applicantId), {
        role: 'provider',
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(collection(db, 'users', app.applicantId, 'notifications')), {
      userId: app.applicantId,
      title: decision === 'approved' ? 'Provider application approved' : 'Provider application update',
      message:
        decision === 'approved'
          ? 'Your provider workspace is now active. You can submit listings.'
          : reviewNote || 'Please review your application details and resubmit.',
      type: 'provider',
      read: false,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: decision === 'approved' ? 'APPROVE_PROVIDER' : 'REJECT_PROVIDER',
      targetType: 'providerApplication',
      targetId: app.applicantId,
      summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${app.businessName}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `providerApplications/${app.applicantId}`);
  }
}

export async function adminUpdateServiceStatus(
  actorId: string,
  service: ServiceRecord,
  status: ServiceStatus,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'services', service.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: `SERVICE_${status.toUpperCase()}`,
      targetType: 'service',
      targetId: service.id,
      summary: `Set ${service.titleEn} to ${status}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `services/${service.id}`);
  }
}

export async function adminUpdatePayoutStatus(
  actorId: string,
  payout: PayoutRequestRecord,
  status: PayoutRequestRecord['status'],
  adminNote: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payoutRequests', payout.id), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: `PAYOUT_${status.toUpperCase()}`,
      targetType: 'payoutRequest',
      targetId: payout.id,
      summary: `Marked payout for ${payout.providerName} as ${status}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payoutRequests/${payout.id}`);
  }
}

export async function adminUpdateTicketStatus(
  actorId: string,
  ticket: SupportTicketRecord,
  status: SupportTicketRecord['status'],
  adminResponse: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'supportTickets', ticket.id), {
      status,
      adminResponse: adminResponse.trim().slice(0, 800),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'auditLogs')), {
      actorId,
      action: `TICKET_${status.toUpperCase()}`,
      targetType: 'supportTicket',
      targetId: ticket.id,
      summary: `Updated ticket "${ticket.subject}" to ${status}`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `supportTickets/${ticket.id}`);
  }
}
