import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Database, Eye, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { formatMoney, SUPPORTED_CURRENCIES } from '../../lib/currency.ts';
import {
  adminAssignOrderProvider,
  adminDecideProviderApplication,
  adminDecideRefund,
  adminDeleteCategory,
  adminDeleteProduct,
  adminDeleteSubcategory,
  adminUpdatePayoutStatus,
  adminUpdateServiceStatus,
  adminUpdateTicketStatus,
  adminUpsertCategory,
  adminUpsertProduct,
  adminUpsertSubcategory,
  fetchAdminSnapshot,
  initializeCategoryTree,
  saveSiteSettings,
  updateOrderStatusWithHistory,
} from '../../lib/firestoreApi.ts';
import type {
  AuditLogRecord,
  AvailabilityStatus,
  CategoryRecord,
  CurrencyCode,
  ItemType,
  OrderRecord,
  OrderStatus,
  PaymentRecord,
  PayoutRequestRecord,
  ProductRecord,
  ProductStatus,
  ProviderApplicationRecord,
  PublicProviderRecord,
  RefundRecord,
  ServiceRecord,
  SubcategoryRecord,
  SupportTicketRecord,
  UserProfileRecord,
} from '../../types/marketplace.ts';

export type AdminTab =
  | 'overview'
  | 'categories'
  | 'products'
  | 'orders'
  | 'customers'
  | 'providers'
  | 'payments'
  | 'commissions'
  | 'reports'
  | 'settings'
  | 'audit';

interface CommissionEntry {
  id: string;
  orderId: string;
  providerId: string;
  grossBdt: number;
  commissionBdt: number;
  netProviderBdt: number;
  ratePercent: number;
}

export function AdminPanel({ activeTab }: { activeTab: AdminTab }) {
  const { firebaseUser, isAdmin, currency, settings, refreshCatalog, navigate, showToast } = useApp();
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [applications, setApplications] = useState<ProviderApplicationRecord[]>([]);
  const [providers, setProviders] = useState<PublicProviderRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [commissions, setCommissions] = useState<CommissionEntry[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequestRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  const [catNameEn, setCatNameEn] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catDescEn, setCatDescEn] = useState('');
  const [catOrder, setCatOrder] = useState(14);
  const [catIcon, setCatIcon] = useState('Folder');
  const [subCatParentId, setSubCatParentId] = useState('');
  const [subCatNameEn, setSubCatNameEn] = useState('');
  const [subCatNameBn, setSubCatNameBn] = useState('');

  const [editingProdId, setEditingProdId] = useState<string | undefined>();
  const [prodTitleEn, setProdTitleEn] = useState('');
  const [prodTitleBn, setProdTitleBn] = useState('');
  const [prodDescEn, setProdDescEn] = useState('');
  const [prodCatId, setProdCatId] = useState('');
  const [prodSubId, setProdSubId] = useState('');
  const [prodType, setProdType] = useState<ItemType>('digital');
  const [prodBrand, setProdBrand] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodPrice, setProdPrice] = useState(500);
  const [prodDiscount, setProdDiscount] = useState(0);
  const [prodStock, setProdStock] = useState(10);
  const [prodAvail, setProdAvail] = useState<AvailabilityStatus>('in_stock');
  const [prodDelivery, setProdDelivery] = useState('Instant - 24h');
  const [prodImages, setProdImages] = useState('');
  const [prodStatus, setProdStatus] = useState<ProductStatus>('published');
  const [prodRentalCsv, setProdRentalCsv] = useState('');

  const [assignProvMap, setAssignProvMap] = useState<Record<string, string>>({});

  const [siteName, setSiteName] = useState(settings?.siteName ?? 'BX MOBILE ZONE');
  const [supportEmail, setSupportEmail] = useState(settings?.supportEmail ?? '');
  const [supportPhone, setSupportPhone] = useState(settings?.supportPhone ?? '');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(settings?.defaultCurrency ?? 'BDT');
  const [defaultLanguage, setDefaultLanguage] = useState<'en' | 'bn'>(settings?.defaultLanguage ?? 'en');
  const [commissionPercent, setCommissionPercent] = useState(settings?.commissionPercent ?? 10);
  const [announcementEn, setAnnouncementEn] = useState(settings?.announcementEn ?? '');
  const [announcementBn, setAnnouncementBn] = useState(settings?.announcementBn ?? '');
  const [seoDescription, setSeoDescription] = useState(settings?.seoDescription ?? '');

  const loadSnapshot = useCallback(async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    try {
      const snap = await fetchAdminSnapshot();
      setUsers(snap.users);
      setApplications(snap.applications);
      setProviders(snap.providers);
      setCategories(snap.categories);
      setSubcategories(snap.subcategories);
      setProducts(snap.products);
      setServices(snap.services);
      setOrders(snap.orders);
      setPayments(snap.payments);
      setCommissions(snap.commissions);
      setPayouts(snap.payouts);
      setRefunds(snap.refunds);
      setTickets(snap.tickets);
      setAuditLogs(snap.auditLogs);
      if (snap.categories[0] && !subCatParentId) setSubCatParentId(snap.categories[0].id);
      if (snap.categories[0] && !prodCatId) setProdCatId(snap.categories[0].id);
    } catch {
      showToast('Failed to load admin records. Confirm your account has admin access in Firestore.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin, prodCatId, showToast, subCatParentId]);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  if (!firebaseUser || !isAdmin) return null;

  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white';

  const resetProductForm = () => {
    setEditingProdId(undefined);
    setProdTitleEn('');
    setProdTitleBn('');
    setProdDescEn('');
    setProdBrand('');
    setProdSku('');
    setProdPrice(500);
    setProdDiscount(0);
    setProdStock(10);
    setProdAvail('in_stock');
    setProdDelivery('Instant - 24h');
    setProdImages('');
    setProdStatus('published');
    setProdRentalCsv('');
  };

  const loadProductIntoForm = (p: ProductRecord, duplicate = false) => {
    setEditingProdId(duplicate ? undefined : p.id);
    setProdTitleEn(duplicate ? `${p.titleEn} (Copy)` : p.titleEn);
    setProdTitleBn(p.titleBn ?? '');
    setProdDescEn(p.descriptionEn);
    setProdCatId(p.categoryId);
    setProdSubId(p.subcategoryId ?? '');
    setProdType(p.itemType);
    setProdBrand(p.brand ?? '');
    setProdSku(duplicate ? '' : p.sku ?? '');
    setProdPrice(p.priceBdt);
    setProdDiscount(p.discountPercent ?? 0);
    setProdStock(p.stock ?? 0);
    setProdAvail(p.availability);
    setProdDelivery(p.deliveryEstimate ?? 'Instant - 24h');
    setProdImages((p.imageUrls ?? []).join('\n'));
    setProdStatus(duplicate ? 'draft' : p.status);
    setProdRentalCsv((p.rentalDurations ?? []).map((r) => `${r.label}, ${r.hours}, ${r.priceBdt}`).join('\n'));
  };

  if (loading) {
    return <div className="h-72 rounded-2xl liquid-glass animate-pulse" />;
  }

  const totalRevenueBdt = orders
    .filter((o) => !['cancelled', 'rejected', 'refunded'].includes(o.status))
    .reduce((sum, o) => sum + o.priceBdt, 0);
  const totalCommissionBdt = commissions.reduce((sum, c) => sum + c.commissionBdt, 0);
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const completedOrders = orders.filter((o) => o.status === 'completed' || o.status === 'closed').length;
  const lowStockProducts = products.filter(
    (p) => typeof p.stock === 'number' && p.stock <= (p.lowStockThreshold ?? 5),
  );

  if (activeTab === 'overview') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Admin Overview</h2>
          <button
            type="button"
            disabled={working}
            onClick={async () => {
              setWorking(true);
              try {
                await initializeCategoryTree(firebaseUser.uid);
                await loadSnapshot();
                await refreshCatalog();
                showToast('13-category tree initialized.');
              } finally {
                setWorking(false);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Database className="w-4 h-4" />
            Initialize 13-Category Tree
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Orders', value: orders.length },
            { label: 'Pending Orders', value: pendingOrders },
            { label: 'Completed Orders', value: completedOrders },
            { label: 'Revenue (Sandbox)', value: formatMoney(totalRevenueBdt, currency) },
            { label: 'Customers', value: users.length },
            { label: 'Providers', value: providers.length },
            { label: 'Published Products', value: products.filter((p) => p.published).length },
            { label: 'Low-Stock Items', value: lowStockProducts.length },
          ].map((kpi) => (
            <div key={kpi.label} className="liquid-glass rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
              <p className="font-mono font-bold text-2xl text-slate-900 dark:text-white mt-1 tabular-nums">{kpi.value}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="liquid-glass rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Low-Stock Alerts</h3>
            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-slate-500">No low-stock items.</p>
            ) : (
              lowStockProducts.slice(0, 8).map((p) => (
                <div key={p.id} className="flex justify-between text-sm border-b border-slate-200/70 dark:border-slate-800/70 py-2">
                  <span className="truncate">{p.titleEn}</span>
                  <span className="font-mono text-xs text-rose-500 tabular-nums">Stock: {p.stock}</span>
                </div>
              ))
            )}
          </div>
          <div className="liquid-glass rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">Recent Activity</h3>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-slate-500">No activity recorded yet.</p>
            ) : (
              auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="text-xs border-b border-slate-200/70 dark:border-slate-800/70 py-2">
                  <span className="font-mono font-semibold text-blue-600 dark:text-cyan-400">{log.action}</span>
                  <span className="text-slate-600 dark:text-slate-300 ml-2">{log.summary}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'categories') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await adminUpsertCategory(firebaseUser.uid, { nameEn: catNameEn, nameBn: catNameBn, descriptionEn: catDescEn, descriptionBn: catDescEn, icon: catIcon, order: catOrder, active: true });
              setCatNameEn('');
              setCatNameBn('');
              setCatDescEn('');
              await loadSnapshot();
              await refreshCatalog();
              showToast('Category saved.');
            }}
            className="liquid-glass rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2"><Plus className="w-4 h-4" /> Add Main Category</h2>
            <input required value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} placeholder="Name (English)" className={inputClass} />
            <input value={catNameBn} onChange={(e) => setCatNameBn(e.target.value)} placeholder="Name (Bangla)" className={inputClass} />
            <input value={catDescEn} onChange={(e) => setCatDescEn(e.target.value)} placeholder="Short description" className={inputClass} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={catOrder} onChange={(e) => setCatOrder(Number(e.target.value))} placeholder="Order" className={inputClass} />
              <input value={catIcon} onChange={(e) => setCatIcon(e.target.value)} placeholder="Lucide icon" className={inputClass} />
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">Save Category</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!subCatParentId) return;
              await adminUpsertSubcategory(firebaseUser.uid, { categoryId: subCatParentId, nameEn: subCatNameEn, nameBn: subCatNameBn, order: subcategories.filter((s) => s.categoryId === subCatParentId).length + 1, published: true });
              setSubCatNameEn('');
              setSubCatNameBn('');
              await loadSnapshot();
              await refreshCatalog();
              showToast('Subcategory added.');
            }}
            className="liquid-glass rounded-2xl p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">Add Subcategory</h2>
            <select value={subCatParentId} onChange={(e) => setSubCatParentId(e.target.value)} className={inputClass}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
            <input required value={subCatNameEn} onChange={(e) => setSubCatNameEn(e.target.value)} placeholder="Subcategory Name (EN)" className={inputClass} />
            <input value={subCatNameBn} onChange={(e) => setSubCatNameBn(e.target.value)} placeholder="Subcategory Name (BN)" className={inputClass} />
            <button type="submit" className="w-full py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer">Save Subcategory</button>
          </form>
        </div>

        <div className="lg:col-span-7 liquid-glass rounded-2xl p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Category Tree ({categories.length})</h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[620px] overflow-y-auto pr-1">
            {categories.map((cat) => {
              const subs = subcategories.filter((s) => s.categoryId === cat.id);
              return (
                <div key={cat.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{cat.order}. {cat.nameEn} ({subs.length})</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{cat.nameBn}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpsertCategory(firebaseUser.uid, { id: cat.id, nameEn: cat.nameEn, nameBn: cat.nameBn, descriptionEn: cat.descriptionEn, descriptionBn: cat.descriptionBn, icon: cat.icon, order: cat.order, active: !cat.active });
                          await loadSnapshot();
                          await refreshCatalog();
                        }}
                        className="text-blue-600 dark:text-cyan-400 cursor-pointer"
                      >
                        {cat.active ? 'Hide' : 'Publish'}
                      </button>
                      <button type="button" onClick={async () => { await adminDeleteCategory(firebaseUser.uid, cat.id); await loadSnapshot(); await refreshCatalog(); }} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {subs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pl-4">
                      {subs.map((s) => (
                        <span key={s.id} className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                          {s.nameEn}
                          <button type="button" onClick={async () => { await adminDeleteSubcategory(firebaseUser.uid, s.id); await loadSnapshot(); }} className="text-rose-500 cursor-pointer">×</button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'products') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const targetCat = prodCatId || categories[0]?.id;
            if (!targetCat) {
              showToast('Initialize or create a category first.');
              return;
            }
            setWorking(true);
            try {
              const subObj = subcategories.find((s) => s.id === prodSubId);
              const rentalDurations = prodRentalCsv
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((l) => {
                  const [label, hrs, price] = l.split(',').map((v) => v.trim());
                  return { label: label || 'Rental', hours: Math.max(1, Number(hrs) || 6), priceBdt: Math.max(0, Number(price) || prodPrice) };
                });
              await adminUpsertProduct(firebaseUser.uid, {
                id: editingProdId,
                titleEn: prodTitleEn,
                titleBn: prodTitleBn,
                descriptionEn: prodDescEn,
                categoryId: targetCat,
                subcategoryId: prodSubId || undefined,
                subcategoryName: subObj?.nameEn,
                itemType: prodType,
                brand: prodBrand,
                sku: prodSku,
                priceBdt: prodPrice,
                discountPercent: prodDiscount,
                stock: prodStock,
                availability: prodAvail,
                deliveryEstimate: prodDelivery,
                imageUrls: prodImages.split('\n').map((s) => s.trim()).filter(Boolean),
                rentalDurations,
                status: prodStatus,
                published: prodStatus === 'published',
              });
              resetProductForm();
              await loadSnapshot();
              await refreshCatalog();
              showToast('Product saved.');
            } finally {
              setWorking(false);
            }
          }}
          className="lg:col-span-5 liquid-glass rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{editingProdId ? 'Edit Product' : 'Add Product / Item'}</h2>
            {editingProdId && <button type="button" onClick={resetProductForm} className="text-xs text-slate-500 cursor-pointer">New</button>}
          </div>
          <input required value={prodTitleEn} onChange={(e) => setProdTitleEn(e.target.value)} placeholder="Title (EN) *" className={inputClass} />
          <input value={prodTitleBn} onChange={(e) => setProdTitleBn(e.target.value)} placeholder="Title (BN)" className={inputClass} />
          <textarea required rows={3} value={prodDescEn} onChange={(e) => setProdDescEn(e.target.value)} placeholder="Description (EN) *" className={inputClass} />
          <div className="grid grid-cols-2 gap-2">
            <select value={prodCatId} onChange={(e) => { setProdCatId(e.target.value); setProdSubId(''); }} className={inputClass}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
            <select value={prodSubId} onChange={(e) => setProdSubId(e.target.value)} className={inputClass}>
              <option value="">Subcategory</option>
              {subcategories.filter((s) => s.categoryId === prodCatId).map((s) => <option key={s.id} value={s.id}>{s.nameEn}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={prodType} onChange={(e) => setProdType(e.target.value as ItemType)} className={inputClass}>
              <option value="physical">Physical</option>
              <option value="digital">Digital</option>
              <option value="rental">Tool Rental</option>
              <option value="license">License</option>
              <option value="credit">Credit</option>
              <option value="firmware">Firmware</option>
              <option value="service">Service</option>
            </select>
            <select value={prodStatus} onChange={(e) => setProdStatus(e.target.value as ProductStatus)} className={inputClass}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input value={prodBrand} onChange={(e) => setProdBrand(e.target.value)} placeholder="Brand" className={inputClass} />
            <input value={prodSku} onChange={(e) => setProdSku(e.target.value)} placeholder="SKU" className={inputClass} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" min={0} value={prodPrice} onChange={(e) => setProdPrice(Number(e.target.value))} placeholder="BDT" className={inputClass} />
            <input type="number" min={0} max={95} value={prodDiscount} onChange={(e) => setProdDiscount(Number(e.target.value))} placeholder="Disc %" className={inputClass} />
            <input type="number" min={0} value={prodStock} onChange={(e) => setProdStock(Number(e.target.value))} placeholder="Stock" className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={prodAvail} onChange={(e) => setProdAvail(e.target.value as AvailabilityStatus)} className={inputClass}>
              <option value="in_stock">In Stock</option>
              <option value="on_demand">On Demand</option>
              <option value="preorder">Preorder</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
            <input value={prodDelivery} onChange={(e) => setProdDelivery(e.target.value)} placeholder="Delivery" className={inputClass} />
          </div>
          <textarea rows={2} value={prodImages} onChange={(e) => setProdImages(e.target.value)} placeholder="Image URLs (one per line)" className={inputClass} />
          <textarea rows={2} value={prodRentalCsv} onChange={(e) => setProdRentalCsv(e.target.value)} placeholder="Rental durations: Label, hours, priceBdt" className={inputClass} />
          <button type="submit" disabled={working} className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer">
            {working ? 'Saving...' : editingProdId ? 'Update Product' : 'Save Product'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          <div className="liquid-glass rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Products ({products.length})</h2>
            {products.length === 0 ? <p className="text-sm text-slate-500">No products yet.</p> : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
                {products.map((p) => (
                  <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{p.titleEn}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{formatMoney(p.priceBdt, currency)} · {p.itemType} · Stock: {p.stock ?? 0} · {p.status}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <button type="button" onClick={() => navigate({ page: 'product-detail', productId: p.id })} className="p-1.5 text-slate-500 hover:text-blue-600 cursor-pointer"><Eye className="w-4 h-4" /></button>
                      <button type="button" onClick={() => loadProductIntoForm(p, false)} className="text-blue-600 dark:text-cyan-400 cursor-pointer">Edit</button>
                      <button type="button" onClick={() => loadProductIntoForm(p, true)} className="p-1.5 text-slate-500 hover:text-blue-600 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={async () => { await adminDeleteProduct(firebaseUser.uid, p.id); await loadSnapshot(); await refreshCatalog(); }} className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="liquid-glass rounded-2xl p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Services Moderation ({services.length})</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {services.map((svc) => (
                <div key={svc.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">{svc.titleEn}</p>
                    <p className="text-xs text-slate-500">{svc.providerName} · {svc.status}</p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button type="button" onClick={async () => { await adminUpdateServiceStatus(firebaseUser.uid, svc, 'approved'); loadSnapshot(); refreshCatalog(); }} className="text-emerald-600 cursor-pointer">Approve</button>
                    <button type="button" onClick={async () => { await adminUpdateServiceStatus(firebaseUser.uid, svc, 'rejected'); loadSnapshot(); refreshCatalog(); }} className="text-rose-500 cursor-pointer">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'orders') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-4">
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Orders &amp; Provider Assignment</h2>
        {orders.length === 0 ? <p className="text-sm text-slate-500">No orders yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-3 pr-3">Order</th>
                  <th className="py-3 pr-3">Customer</th>
                  <th className="py-3 pr-3">Amount</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 pr-3">Assign Provider</th>
                  <th className="py-3 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 pr-3 font-mono text-xs text-blue-600 dark:text-cyan-400 whitespace-nowrap">{ord.orderNumber}</td>
                    <td className="py-3 pr-3">{ord.customerName}</td>
                    <td className="py-3 pr-3 font-mono text-xs tabular-nums whitespace-nowrap">{formatMoney(ord.priceBdt, currency)}</td>
                    <td className="py-3 pr-3">
                      <select
                        value={ord.status}
                        onChange={async (e) => {
                          await updateOrderStatusWithHistory(ord.id, e.target.value as OrderStatus, firebaseUser.uid, `Admin updated status to ${e.target.value}`);
                          loadSnapshot();
                        }}
                        className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs"
                      >
                        {(['pending', 'confirmed', 'assigned', 'in_progress', 'completed', 'closed', 'cancelled', 'rejected', 'disputed', 'refunded'] as const).map((st) => (
                          <option key={st} value={st}>{st.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-1.5">
                        <select
                          value={assignProvMap[ord.id] ?? ord.providerId}
                          onChange={(e) => setAssignProvMap((m) => ({ ...m, [ord.id]: e.target.value }))}
                          className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs max-w-[140px]"
                        >
                          {providers.map((p) => <option key={p.id} value={p.id}>{p.businessName}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            const pid = assignProvMap[ord.id] ?? providers[0]?.id;
                            const prov = providers.find((p) => p.id === pid);
                            if (!prov) return;
                            await adminAssignOrderProvider(firebaseUser.uid, ord, prov, settings?.commissionPercent ?? 10);
                            showToast(`Assigned to ${prov.businessName}`);
                            loadSnapshot();
                          }}
                          className="rounded bg-blue-600 px-2 py-1 text-[11px] text-white font-semibold cursor-pointer"
                        >
                          Assign
                        </button>
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button type="button" onClick={() => navigate({ page: 'track-order', orderNumber: ord.orderNumber })} className="text-xs text-blue-600 dark:text-cyan-400 cursor-pointer">Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (activeTab === 'customers') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-3">
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Customers &amp; Accounts ({users.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2">Country</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="py-2.5 pr-4 font-medium">{u.displayName}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500">{u.email}</td>
                  <td className="py-2.5 pr-4 text-xs capitalize text-blue-600 dark:text-cyan-400">{u.role}</td>
                  <td className="py-2.5 text-xs text-slate-500">{u.country || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (activeTab === 'providers') {
    return (
      <div className="space-y-6">
        <section className="liquid-glass rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Provider Applications ({applications.length})</h2>
          {applications.length === 0 ? <p className="text-sm text-slate-500">No applications yet.</p> : applications.map((app) => (
            <div key={app.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm">{app.businessName}</p>
                <p className="text-xs text-slate-500">{app.country} · {app.phone} · Status: {app.status}</p>
              </div>
              {app.status === 'pending' && (
                <div className="flex gap-2 text-xs">
                  <button type="button" onClick={async () => { await adminDecideProviderApplication(firebaseUser.uid, app, 'approved', 'Approved by Super Admin'); loadSnapshot(); refreshCatalog(); }} className="px-3 py-1.5 rounded bg-emerald-600 text-white cursor-pointer">Approve</button>
                  <button type="button" onClick={async () => { await adminDecideProviderApplication(firebaseUser.uid, app, 'rejected', 'Please complete verification details.'); loadSnapshot(); }} className="px-3 py-1.5 rounded bg-rose-600 text-white cursor-pointer">Reject</button>
                </div>
              )}
            </div>
          ))}
        </section>

        <section className="liquid-glass rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Verified Providers ({providers.length})</h2>
          {providers.length === 0 ? <p className="text-sm text-slate-500">No verified providers yet.</p> : providers.map((p) => (
            <div key={p.id} className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 py-2.5 text-sm">
              <span>{p.businessName} <span className="text-xs text-slate-500">· {p.country}</span></span>
              <span className={`text-xs font-medium ${p.available ? 'text-emerald-600' : 'text-slate-500'}`}>{p.available ? 'Available' : 'Paused'}</span>
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (activeTab === 'payments') {
    return (
      <div className="space-y-6">
        <section className="liquid-glass rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Payments Ledger (Sandbox)</h2>
          {payments.length === 0 ? <p className="text-sm text-slate-500">No payment records yet.</p> : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {payments.map((p) => (
                <div key={p.id} className="py-3 flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-blue-600 dark:text-cyan-400">{p.reference || p.orderId}</p>
                    <p className="text-xs text-slate-500">{p.method.replace('_', ' ')} · {p.mode}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold tabular-nums">{formatMoney(p.amountBdt, currency)}</p>
                    <p className="text-xs text-emerald-600 capitalize">{p.status.replace('_', ' ')}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="liquid-glass rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Refund Requests ({refunds.length})</h2>
          {refunds.length === 0 ? <p className="text-sm text-slate-500">No refund requests.</p> : refunds.map((r) => (
            <div key={r.id} className="border-b border-slate-200 dark:border-slate-800 py-3 flex flex-wrap justify-between gap-3 text-sm">
              <div>
                <p className="font-mono text-xs text-blue-600 dark:text-cyan-400">{r.orderId} · {formatMoney(r.amountBdt, currency)}</p>
                <p className="text-xs text-slate-500">{r.reason} · {r.status}</p>
              </div>
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={async () => { await adminDecideRefund(firebaseUser.uid, r, 'approved', 'Approved'); loadSnapshot(); }} className="text-emerald-600 cursor-pointer">Approve</button>
                <button type="button" onClick={async () => { await adminDecideRefund(firebaseUser.uid, r, 'processed', 'Processed'); loadSnapshot(); }} className="text-blue-600 cursor-pointer">Processed</button>
                <button type="button" onClick={async () => { await adminDecideRefund(firebaseUser.uid, r, 'rejected', 'Rejected'); loadSnapshot(); }} className="text-rose-500 cursor-pointer">Reject</button>
              </div>
            </div>
          ))}
        </section>

        <section className="liquid-glass rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Provider Payouts ({payouts.length})</h2>
          {payouts.length === 0 ? <p className="text-sm text-slate-500">No payout requests.</p> : payouts.map((p) => (
            <div key={p.id} className="border-b border-slate-200 dark:border-slate-800 py-3 flex flex-wrap justify-between gap-3 text-sm">
              <span>{p.providerName} · ৳{p.amountBdt.toLocaleString()} ({p.method}) · {p.status}</span>
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={async () => { await adminUpdatePayoutStatus(firebaseUser.uid, p, 'approved', 'Approved'); loadSnapshot(); }} className="text-emerald-600 cursor-pointer">Approve</button>
                <button type="button" onClick={async () => { await adminUpdatePayoutStatus(firebaseUser.uid, p, 'paid', 'Paid'); loadSnapshot(); }} className="text-blue-600 cursor-pointer">Paid</button>
                <button type="button" onClick={async () => { await adminUpdatePayoutStatus(firebaseUser.uid, p, 'rejected', 'Rejected'); loadSnapshot(); }} className="text-rose-500 cursor-pointer">Reject</button>
              </div>
            </div>
          ))}
        </section>

        <section className="liquid-glass rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Support Tickets ({tickets.length})</h2>
          {tickets.length === 0 ? <p className="text-sm text-slate-500">No tickets yet.</p> : tickets.map((tk) => (
            <div key={tk.id} className="border-b border-slate-200 dark:border-slate-800 py-3 flex flex-wrap justify-between gap-3 text-sm">
              <div>
                <p className="font-semibold">{tk.subject}</p>
                <p className="text-xs text-slate-500">{tk.ownerName} · {tk.status}</p>
              </div>
              <button type="button" onClick={async () => { await adminUpdateTicketStatus(firebaseUser.uid, tk, 'resolved', 'Resolved by Super Admin.'); loadSnapshot(); }} className="text-xs text-emerald-600 cursor-pointer">Resolve</button>
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (activeTab === 'commissions') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Commissions Ledger</h2>
          <span className="font-mono text-sm font-bold text-blue-600 dark:text-cyan-400 tabular-nums">
            Total Earned: {formatMoney(totalCommissionBdt, currency)}
          </span>
        </div>
        {commissions.length === 0 ? (
          <p className="text-sm text-slate-500">Commission entries appear automatically when orders are assigned to providers.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2 pr-4">Order ID</th>
                  <th className="py-2 pr-4">Rate</th>
                  <th className="py-2 pr-4">Gross</th>
                  <th className="py-2 pr-4">Commission</th>
                  <th className="py-2 text-right">Net Provider</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs text-blue-600 dark:text-cyan-400">{c.orderId}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{c.ratePercent}%</td>
                    <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">{formatMoney(c.grossBdt, currency)}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-emerald-600 tabular-nums">{formatMoney(c.commissionBdt, currency)}</td>
                    <td className="py-2.5 text-right font-mono text-xs tabular-nums">{formatMoney(c.netProviderBdt, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (activeTab === 'reports') {
    const statusCounts = orders.reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-6">
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Marketplace Reports</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Order Volume (Sandbox)</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums">{formatMoney(totalRevenueBdt, currency)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Platform Commission</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums">{formatMoney(totalCommissionBdt, currency)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Active Categories</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums">{categories.filter((c) => c.active).length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Conversion / Closed</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums">{completedOrders} / {orders.length}</p>
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">Order Status Breakdown</h3>
          {Object.keys(statusCounts).length === 0 ? (
            <p className="text-sm text-slate-500">No order data available yet.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(statusCounts).map(([st, cnt]) => (
                <div key={st} className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 flex justify-between text-xs">
                  <span className="capitalize">{st.replace('_', ' ')}</span>
                  <span className="font-mono font-bold tabular-nums">{cnt}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  if (activeTab === 'settings') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await saveSiteSettings(firebaseUser.uid, {
            siteName,
            supportEmail,
            supportPhone,
            defaultCurrency,
            defaultLanguage,
            commissionPercent,
            announcementEn,
            announcementBn,
            seoDescription,
            paymentMode: 'sandbox',
          });
          await refreshCatalog();
          showToast('Website settings saved.');
        }}
        className="liquid-glass rounded-2xl p-6 space-y-4 max-w-3xl"
      >
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Website Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="Site Name" className={inputClass} />
          <input type="number" min={0} max={40} value={commissionPercent} onChange={(e) => setCommissionPercent(Number(e.target.value))} placeholder="Commission %" className={inputClass} />
          <input value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} placeholder="Support Email" className={inputClass} />
          <input value={supportPhone} onChange={(e) => setSupportPhone(e.target.value)} placeholder="Support Phone" className={inputClass} />
          <select value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)} className={inputClass}>
            {SUPPORTED_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={defaultLanguage} onChange={(e) => setDefaultLanguage(e.target.value as 'en' | 'bn')} className={inputClass}>
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
          </select>
        </div>
        <input value={announcementEn} onChange={(e) => setAnnouncementEn(e.target.value)} placeholder="Announcement Banner (EN)" className={inputClass} />
        <input value={announcementBn} onChange={(e) => setAnnouncementBn(e.target.value)} placeholder="Announcement Banner (BN)" className={inputClass} />
        <textarea rows={2} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="SEO Meta Description" className={inputClass} />
        <p className="text-xs text-amber-600 dark:text-amber-400">Payment mode stays locked to Sandbox Mode until live merchant keys and webhooks are configured.</p>
        <button type="submit" className="px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer">Save Website Settings</button>
      </form>
    );
  }

  return (
    <section className="liquid-glass rounded-2xl p-6 space-y-3">
      <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Audit Logs ({auditLogs.length})</h2>
      <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
        {auditLogs.map((log) => (
          <div key={log.id} className="py-2.5 flex flex-wrap justify-between gap-2">
            <span><strong className="font-mono text-blue-600 dark:text-cyan-400">{log.action}</strong> — {log.summary}</span>
            <span className="text-slate-500 font-mono">{log.targetType}/{log.targetId}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
