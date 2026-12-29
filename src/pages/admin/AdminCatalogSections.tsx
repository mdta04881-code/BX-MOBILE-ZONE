import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  FolderTree,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  AlertTriangle,
  Check,
} from 'lucide-react';
import type {
  AvailabilityStatus,
  CategoryRecord,
  CouponRecord,
  ItemType,
  ProductRecord,
  ProductStatus,
  ProductVariantOption,
  RentalDurationOption,
  ServiceMode,
  ServicePackage,
  ServiceRecord,
  ServiceStatus,
} from '../../types/marketplace.ts';
import {
  adminAdjustInventory,
  adminDeleteCategory,
  adminDeleteCoupon,
  adminDeleteProduct,
  adminDeleteService,
  adminDeleteSubcategory,
  adminUpsertCategory,
  adminUpsertCoupon,
  adminUpsertProduct,
  adminUpsertService,
  adminUpsertSubcategory,
  initializeCategoryTree,
  seedFullStarterCatalog,
  type AdminSnapshot,
} from '../../lib/firestoreApi.ts';
import { uploadCatalogImage } from '../../lib/firebase.ts';
import { formatMoney } from '../../lib/currency.ts';
import seedTaxonomy from '../../../data/catalog_seed_taxonomy.json';
import {
  badgeClass,
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  downloadJsonFile,
  formatStatusLabel,
  INPUT_CLS,
} from './adminUi.ts';

interface CatalogSectionProps {
  data: AdminSnapshot;
  actorId: string;
  actorEmail?: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

/* =========================================================================
 * CATEGORIES & SUBCATEGORIES
 * ========================================================================= */
export function AdminCategoriesSection({ data, actorId, actorEmail, onRefresh, notify }: CatalogSectionProps) {
  const [busy, setBusy] = useState(false);
  const [catForm, setCatForm] = useState({
    id: '',
    nameEn: '',
    nameBn: '',
    descriptionEn: '',
    descriptionBn: '',
    icon: 'Package',
    order: 10,
    active: true,
  });
  const [subForm, setSubForm] = useState({
    id: '',
    categoryId: data.categories[0]?.id || '',
    nameEn: '',
    nameBn: '',
    order: 1,
    published: true,
  });
  const fileRef = useRef<HTMLInputElement>(null);

  const handleInitTree = async () => {
    setBusy(true);
    try {
      await initializeCategoryTree(actorId, actorEmail);
      await onRefresh();
      notify('Default 13-category tree initialized in Firestore.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to initialize category tree.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadStarterAll = async () => {
    setBusy(true);
    try {
      const res = await seedFullStarterCatalog(actorId, actorEmail);
      await onRefresh();
      notify(`Loaded ${res.categories} categories, ${res.products} products, and ${res.services} services. Edit prices/stock anytime!`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load starter catalog.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportTaxonomy = async () => {
    const entries = (seedTaxonomy as { categories?: Array<{ id: string; nameEn: string; nameBn?: string; descriptionEn?: string; descriptionBn?: string; icon?: string; provenance?: CategoryRecord['provenance']; subcategories?: Array<string | { id?: string; nameEn: string; nameBn?: string }> }> }).categories ?? [];
    if (!entries.length) {
      notify('Taxonomy seed file has no categories.');
      return;
    }
    setBusy(true);
    try {
      let order = 1;
      for (const c of entries) {
        const cid = await adminUpsertCategory(
          actorId,
          {
            id: c.id,
            nameEn: c.nameEn,
            nameBn: c.nameBn,
            descriptionEn: c.descriptionEn,
            descriptionBn: c.descriptionBn,
            icon: c.icon || 'Package',
            order: order++,
            active: true,
            provenance: c.provenance || 'verified_reference_structure',
          },
          actorEmail,
        );
        if (Array.isArray(c.subcategories)) {
          let subOrder = 1;
          for (const s of c.subcategories) {
            const subObj = typeof s === 'string' ? { nameEn: s } : s;
            if (!subObj.nameEn) continue;
            await adminUpsertSubcategory(
              actorId,
              {
                id: subObj.id,
                categoryId: cid,
                nameEn: subObj.nameEn,
                nameBn: subObj.nameBn,
                order: subOrder++,
                published: true,
              },
              actorEmail,
            );
          }
        }
      }
      await onRefresh();
      notify(`Imported ${entries.length} taxonomy categories from verified seed file.`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Taxonomy import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportJsonFile = async (file: File) => {
    setBusy(true);
    try {
      const parsed = JSON.parse(await file.text());
      const cats = Array.isArray(parsed) ? parsed : parsed.categories ?? [];
      for (const c of cats) {
        if (!c.nameEn) continue;
        await adminUpsertCategory(actorId, { ...c, active: c.active ?? true }, actorEmail);
      }
      await onRefresh();
      notify(`Imported ${cats.length} categories from JSON.`);
    } catch {
      notify('Invalid category JSON file.');
    } finally {
      setBusy(false);
    }
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.nameEn.trim()) return;
    setBusy(true);
    try {
      await adminUpsertCategory(actorId, { ...catForm, id: catForm.id || undefined }, actorEmail);
      setCatForm({ id: '', nameEn: '', nameBn: '', descriptionEn: '', descriptionBn: '', icon: 'Package', order: 10, active: true });
      await onRefresh();
      notify('Category saved.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save category.');
    } finally {
      setBusy(false);
    }
  };

  const saveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.categoryId || !subForm.nameEn.trim()) return;
    setBusy(true);
    try {
      await adminUpsertSubcategory(actorId, { ...subForm, id: subForm.id || undefined }, actorEmail);
      setSubForm({ id: '', categoryId: subForm.categoryId, nameEn: '', nameBn: '', order: 1, published: true });
      await onRefresh();
      notify('Subcategory saved.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not save subcategory.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Categories & Subcategories</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage storefront taxonomy ({data.categories.length} categories, {data.subcategories.length} subcategories).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={handleLoadStarterAll} className={BTN_PRIMARY}>
            <Plus className="w-3.5 h-3.5" /> Load All Products &amp; Services (13 Categories)
          </button>
          <button type="button" disabled={busy} onClick={handleInitTree} className={BTN_SECONDARY}>
            <FolderTree className="w-3.5 h-3.5" /> Categories Only
          </button>
          <button type="button" disabled={busy} onClick={handleImportTaxonomy} className={BTN_SECONDARY}>
            <Upload className="w-3.5 h-3.5" /> Import Seed Taxonomy
          </button>
          <button
            type="button"
            onClick={() => downloadJsonFile('bx-categories-export.json', { categories: data.categories, subcategories: data.subcategories })}
            className={BTN_SECONDARY}
          >
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className={BTN_SECONDARY}>
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJsonFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <form onSubmit={saveCategory} className={`${CARD_CLS} p-5 space-y-3`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {catForm.id ? `Edit Category (${catForm.id})` : 'Add Category'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input className={INPUT_CLS} placeholder="Name (EN) *" value={catForm.nameEn} onChange={(e) => setCatForm((p) => ({ ...p, nameEn: e.target.value }))} required />
            <input className={INPUT_CLS} placeholder="Name (BN)" value={catForm.nameBn} onChange={(e) => setCatForm((p) => ({ ...p, nameBn: e.target.value }))} />
            <input className={INPUT_CLS} placeholder="Icon name (e.g. Smartphone)" value={catForm.icon} onChange={(e) => setCatForm((p) => ({ ...p, icon: e.target.value }))} />
            <input className={INPUT_CLS} type="number" placeholder="Order" value={catForm.order} onChange={(e) => setCatForm((p) => ({ ...p, order: Number(e.target.value) }))} />
          </div>
          <input className={INPUT_CLS} placeholder="Description (EN)" value={catForm.descriptionEn} onChange={(e) => setCatForm((p) => ({ ...p, descriptionEn: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Description (BN)" value={catForm.descriptionBn} onChange={(e) => setCatForm((p) => ({ ...p, descriptionBn: e.target.value }))} />
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={catForm.active} onChange={(e) => setCatForm((p) => ({ ...p, active: e.target.checked }))} />
            Active / visible on storefront
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={BTN_PRIMARY}>
              <Check className="w-3.5 h-3.5" /> Save Category
            </button>
            {catForm.id && (
              <button
                type="button"
                onClick={() => setCatForm({ id: '', nameEn: '', nameBn: '', descriptionEn: '', descriptionBn: '', icon: 'Package', order: 10, active: true })}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <form onSubmit={saveSub} className={`${CARD_CLS} p-5 space-y-3`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {subForm.id ? `Edit Subcategory (${subForm.id})` : 'Add Subcategory'}
          </h3>
          <select className={INPUT_CLS} value={subForm.categoryId} onChange={(e) => setSubForm((p) => ({ ...p, categoryId: e.target.value }))} required>
            <option value="">Select parent category</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.nameEn}</option>
            ))}
          </select>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input className={INPUT_CLS} placeholder="Subcategory Name (EN) *" value={subForm.nameEn} onChange={(e) => setSubForm((p) => ({ ...p, nameEn: e.target.value }))} required />
            <input className={INPUT_CLS} placeholder="Subcategory Name (BN)" value={subForm.nameBn} onChange={(e) => setSubForm((p) => ({ ...p, nameBn: e.target.value }))} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <input className={`${INPUT_CLS} max-w-28`} type="number" placeholder="Order" value={subForm.order} onChange={(e) => setSubForm((p) => ({ ...p, order: Number(e.target.value) }))} />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={subForm.published} onChange={(e) => setSubForm((p) => ({ ...p, published: e.target.checked }))} />
              Published
            </label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={BTN_PRIMARY}>
              <Plus className="w-3.5 h-3.5" /> Save Subcategory
            </button>
            {subForm.id && (
              <button
                type="button"
                onClick={() => setSubForm({ id: '', categoryId: data.categories[0]?.id || '', nameEn: '', nameBn: '', order: 1, published: true })}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Subcategories</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.categories.map((cat) => {
                const subs = data.subcategories.filter((s) => s.categoryId === cat.id);
                return (
                  <tr key={cat.id} className="align-top">
                    <td className="px-4 py-3 font-mono text-slate-500">{cat.order}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{cat.nameEn}</div>
                      <div className="text-slate-500">{cat.nameBn}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {subs.length === 0 && <span className="text-slate-400">None</span>}
                        {subs.map((s) => (
                          <span key={s.id} className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[11px]">
                            {s.nameEn}
                            <button
                              type="button"
                              title="Edit subcategory"
                              onClick={() => setSubForm({ id: s.id, categoryId: s.categoryId, nameEn: s.nameEn, nameBn: s.nameBn || '', order: s.order, published: s.published })}
                              className="text-blue-500 hover:text-blue-400 cursor-pointer"
                            >
                              <Edit3 className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete subcategory"
                              onClick={async () => {
                                if (!window.confirm(`Delete subcategory "${s.nameEn}"?`)) return;
                                await adminDeleteSubcategory(actorId, s.id, actorEmail);
                                await onRefresh();
                                notify('Subcategory deleted.');
                              }}
                              className="text-rose-500 hover:text-rose-400 cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(cat.active ? 'active' : 'inactive')}`}>
                        {cat.active ? 'active' : 'hidden'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCatForm({
                            id: cat.id,
                            nameEn: cat.nameEn,
                            nameBn: cat.nameBn,
                            descriptionEn: cat.descriptionEn,
                            descriptionBn: cat.descriptionBn,
                            icon: cat.icon || 'Package',
                            order: cat.order,
                            active: cat.active,
                          })
                        }
                        className={BTN_SECONDARY}
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Delete category "${cat.nameEn}"?`)) return;
                          await adminDeleteCategory(actorId, cat.id, actorEmail);
                          await onRefresh();
                          notify('Category deleted.');
                        }}
                        className={BTN_DANGER}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {data.categories.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No categories yet. Click &ldquo;Initialize 13-Category Tree&rdquo; above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * PRODUCTS CRUD (with Firebase Storage upload + URL fallback)
 * ========================================================================= */
const EMPTY_PRODUCT = {
  id: '',
  titleEn: '',
  titleBn: '',
  descriptionEn: '',
  descriptionBn: '',
  categoryId: '',
  subcategoryId: '',
  itemType: 'physical' as ItemType,
  brand: '',
  sku: '',
  priceBdt: 0,
  salePriceBdt: '',
  discountPercent: 0,
  stock: 10,
  lowStockThreshold: 5,
  availability: 'in_stock' as AvailabilityStatus,
  deliveryEstimate: '1-3 days',
  imageUrlsText: '',
  tagsText: '',
  seoTitle: '',
  seoDescription: '',
  status: 'published' as ProductStatus,
  featured: false,
  variants: [] as ProductVariantOption[],
  rentalDurations: [] as RentalDurationOption[],
};

export function AdminProductsSection({ data, actorId, actorEmail, onRefresh, notify }: CatalogSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_PRODUCT });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () =>
      data.products.filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          p.titleEn.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.brand || '').toLowerCase().includes(q)
        );
      }),
    [data.products, search, statusFilter],
  );

  const openEdit = (p: ProductRecord, duplicate = false) => {
    setForm({
      id: duplicate ? '' : p.id,
      titleEn: duplicate ? `${p.titleEn} (Copy)` : p.titleEn,
      titleBn: p.titleBn || '',
      descriptionEn: p.descriptionEn,
      descriptionBn: p.descriptionBn || '',
      categoryId: p.categoryId,
      subcategoryId: p.subcategoryId || '',
      itemType: p.itemType,
      brand: p.brand || '',
      sku: duplicate ? '' : p.sku || '',
      priceBdt: p.priceBdt,
      salePriceBdt: p.salePriceBdt ? String(p.salePriceBdt) : '',
      discountPercent: p.discountPercent || 0,
      stock: p.stock ?? 0,
      lowStockThreshold: p.lowStockThreshold ?? 5,
      availability: p.availability,
      deliveryEstimate: p.deliveryEstimate || '',
      imageUrlsText: (p.imageUrls || []).join('\n'),
      tagsText: (p.tags || []).join(', '),
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      status: duplicate ? 'draft' : p.status,
      featured: Boolean(p.featured),
      variants: p.variants ? [...p.variants] : [],
      rentalDurations: p.rentalDurations ? [...p.rentalDurations] : [],
    });
    setShowForm(true);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadCatalogImage(file, 'products');
      setForm((p) => ({
        ...p,
        imageUrlsText: p.imageUrlsText.trim() ? `${p.imageUrlsText.trim()}\n${url}` : url,
      }));
      notify('Image uploaded to Firebase Storage.');
    } catch {
      notify('Storage upload unavailable — check Firebase Storage rules or paste an HTTPS image URL below.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titleEn.trim() || !form.categoryId) {
      notify('Product title and category are required.');
      return;
    }
    setBusy(true);
    try {
      const subName = data.subcategories.find((s) => s.id === form.subcategoryId)?.nameEn;
      await adminUpsertProduct(
        actorId,
        {
          id: form.id || undefined,
          titleEn: form.titleEn,
          titleBn: form.titleBn,
          descriptionEn: form.descriptionEn || form.titleEn,
          descriptionBn: form.descriptionBn,
          categoryId: form.categoryId,
          subcategoryId: form.subcategoryId || undefined,
          subcategoryName: subName,
          itemType: form.itemType,
          brand: form.brand,
          sku: form.sku,
          priceBdt: Number(form.priceBdt),
          salePriceBdt: form.salePriceBdt ? Number(form.salePriceBdt) : undefined,
          discountPercent: Number(form.discountPercent || 0),
          stock: Number(form.stock),
          lowStockThreshold: Number(form.lowStockThreshold),
          availability: form.availability,
          deliveryEstimate: form.deliveryEstimate,
          imageUrls: form.imageUrlsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
          variants: form.variants.filter((v) => v.label.trim()),
          rentalDurations: form.rentalDurations.filter((r) => r.label.trim()),
          tags: form.tagsText.split(',').map((s) => s.trim()).filter(Boolean),
          seoTitle: form.seoTitle,
          seoDescription: form.seoDescription,
          status: form.status,
          featured: form.featured,
        },
        actorEmail,
      );
      setShowForm(false);
      setForm({ ...EMPTY_PRODUCT });
      await onRefresh();
      notify('Product saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setBusy(false);
    }
  };

  const handleImportJson = async (file: File) => {
    setBusy(true);
    try {
      const parsed = JSON.parse(await file.text());
      const rows = Array.isArray(parsed) ? parsed : parsed.products ?? [];
      let count = 0;
      for (const r of rows) {
        if (!r.titleEn || !r.categoryId) continue;
        await adminUpsertProduct(
          actorId,
          {
            titleEn: r.titleEn,
            titleBn: r.titleBn,
            descriptionEn: r.descriptionEn || r.titleEn,
            descriptionBn: r.descriptionBn,
            categoryId: r.categoryId,
            itemType: r.itemType || 'physical',
            priceBdt: Number(r.priceBdt || 0),
            stock: typeof r.stock === 'number' ? r.stock : 0,
            availability: r.availability || 'in_stock',
            imageUrls: Array.isArray(r.imageUrls) ? r.imageUrls : [],
            status: r.status || 'draft',
          },
          actorEmail,
        );
        count++;
      }
      await onRefresh();
      notify(`Imported ${count} product(s).`);
    } catch {
      notify('Invalid product JSON file.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Products</h2>
          <p className="text-xs text-slate-500">{data.products.length} total product listings</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setForm({ ...EMPTY_PRODUCT, categoryId: data.categories[0]?.id || '' });
              setShowForm(true);
            }}
            className={BTN_PRIMARY}
          >
            <Plus className="w-3.5 h-3.5" /> Add Product
          </button>
          <button type="button" onClick={() => downloadJsonFile('bx-products-export.json', data.products)} className={BTN_SECONDARY}>
            <Download className="w-3.5 h-3.5" /> Export JSON
          </button>
          <button type="button" onClick={() => jsonInputRef.current?.click()} className={BTN_SECONDARY}>
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJson(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className={`${CARD_CLS} p-5 space-y-4`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {form.id ? `Edit Product` : 'New Product'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-200 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className={INPUT_CLS} placeholder="Title (EN) *" value={form.titleEn} onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))} required />
            <input className={INPUT_CLS} placeholder="Title (BN)" value={form.titleBn} onChange={(e) => setForm((p) => ({ ...p, titleBn: e.target.value }))} />
            <select className={INPUT_CLS} value={form.categoryId} onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value, subcategoryId: '' }))} required>
              <option value="">Category *</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
            <select className={INPUT_CLS} value={form.subcategoryId} onChange={(e) => setForm((p) => ({ ...p, subcategoryId: e.target.value }))}>
              <option value="">Subcategory (optional)</option>
              {data.subcategories.filter((s) => s.categoryId === form.categoryId).map((s) => (
                <option key={s.id} value={s.id}>{s.nameEn}</option>
              ))}
            </select>
            <select className={INPUT_CLS} value={form.itemType} onChange={(e) => setForm((p) => ({ ...p, itemType: e.target.value as ItemType }))}>
              <option value="physical">Physical</option>
              <option value="digital">Digital</option>
              <option value="rental">Rental</option>
              <option value="credit">Credit</option>
              <option value="license">License</option>
              <option value="firmware">Firmware</option>
            </select>
            <select className={INPUT_CLS} value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as ProductStatus }))}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
            <input className={INPUT_CLS} placeholder="Brand" value={form.brand} onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))} />
            <input className={INPUT_CLS} placeholder="SKU" value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} />
            <input className={INPUT_CLS} placeholder="Delivery Estimate (e.g. 1-2 days)" value={form.deliveryEstimate} onChange={(e) => setForm((p) => ({ ...p, deliveryEstimate: e.target.value }))} />
            <input className={INPUT_CLS} type="number" min={0} placeholder="Regular Price (BDT) *" value={form.priceBdt} onChange={(e) => setForm((p) => ({ ...p, priceBdt: Number(e.target.value) }))} required />
            <input className={INPUT_CLS} type="number" min={0} placeholder="Sale Price (BDT)" value={form.salePriceBdt} onChange={(e) => setForm((p) => ({ ...p, salePriceBdt: e.target.value }))} />
            <input className={INPUT_CLS} type="number" min={0} max={90} placeholder="Discount %" value={form.discountPercent} onChange={(e) => setForm((p) => ({ ...p, discountPercent: Number(e.target.value) }))} />
            <input className={INPUT_CLS} type="number" min={0} placeholder="Stock Quantity" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: Number(e.target.value) }))} />
            <input className={INPUT_CLS} type="number" min={0} placeholder="Low-Stock Threshold" value={form.lowStockThreshold} onChange={(e) => setForm((p) => ({ ...p, lowStockThreshold: Number(e.target.value) }))} />
            <select className={INPUT_CLS} value={form.availability} onChange={(e) => setForm((p) => ({ ...p, availability: e.target.value as AvailabilityStatus }))}>
              <option value="in_stock">In Stock</option>
              <option value="out_of_stock">Out of Stock</option>
              <option value="preorder">Pre-order</option>
              <option value="on_demand">On Demand</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <textarea className={INPUT_CLS} rows={3} placeholder="Description (EN)" value={form.descriptionEn} onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))} />
            <textarea className={INPUT_CLS} rows={3} placeholder="Description (BN)" value={form.descriptionBn} onChange={(e) => setForm((p) => ({ ...p, descriptionBn: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Product Image URLs (one per line)</label>
              <button type="button" disabled={uploading} onClick={() => imgInputRef.current?.click()} className={BTN_SECONDARY}>
                <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload Image'}
              </button>
              <input
                ref={imgInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImageUpload(f);
                  e.target.value = '';
                }}
              />
            </div>
            <textarea className={INPUT_CLS} rows={2} placeholder="https://..." value={form.imageUrlsText} onChange={(e) => setForm((p) => ({ ...p, imageUrlsText: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className={INPUT_CLS} placeholder="Tags (comma separated)" value={form.tagsText} onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))} />
            <input className={INPUT_CLS} placeholder="SEO Title" value={form.seoTitle} onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))} />
            <input className={INPUT_CLS} placeholder="SEO Description" value={form.seoDescription} onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Variants (optional)</span>
                <button type="button" onClick={() => setForm((p) => ({ ...p, variants: [...p.variants, { label: '', priceBdt: p.priceBdt }] }))} className="text-xs text-blue-500 hover:underline cursor-pointer">+ Add variant</button>
              </div>
              {form.variants.map((v, idx) => (
                <div key={idx} className="flex gap-2">
                  <input className={INPUT_CLS} placeholder="Label" value={v.label} onChange={(e) => setForm((p) => ({ ...p, variants: p.variants.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) }))} />
                  <input className={`${INPUT_CLS} max-w-28`} type="number" placeholder="BDT" value={v.priceBdt} onChange={(e) => setForm((p) => ({ ...p, variants: p.variants.map((x, i) => (i === idx ? { ...x, priceBdt: Number(e.target.value) } : x)) }))} />
                  <button type="button" onClick={() => setForm((p) => ({ ...p, variants: p.variants.filter((_, i) => i !== idx) }))} className="text-rose-500 px-1 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Rental Durations (optional)</span>
                <button type="button" onClick={() => setForm((p) => ({ ...p, rentalDurations: [...p.rentalDurations, { label: '6 Hours', hours: 6, priceBdt: p.priceBdt }] }))} className="text-xs text-blue-500 hover:underline cursor-pointer">+ Add duration</button>
              </div>
              {form.rentalDurations.map((r, idx) => (
                <div key={idx} className="flex gap-2">
                  <input className={INPUT_CLS} placeholder="Label" value={r.label} onChange={(e) => setForm((p) => ({ ...p, rentalDurations: p.rentalDurations.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) }))} />
                  <input className={`${INPUT_CLS} max-w-20`} type="number" placeholder="Hrs" value={r.hours} onChange={(e) => setForm((p) => ({ ...p, rentalDurations: p.rentalDurations.map((x, i) => (i === idx ? { ...x, hours: Number(e.target.value) } : x)) }))} />
                  <input className={`${INPUT_CLS} max-w-24`} type="number" placeholder="BDT" value={r.priceBdt} onChange={(e) => setForm((p) => ({ ...p, rentalDurations: p.rentalDurations.map((x, i) => (i === idx ? { ...x, priceBdt: Number(e.target.value) } : x)) }))} />
                  <button type="button" onClick={() => setForm((p) => ({ ...p, rentalDurations: p.rentalDurations.filter((_, i) => i !== idx) }))} className="text-rose-500 px-1 cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))} />
            Featured on homepage
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={BTN_PRIMARY}>{busy ? 'Saving...' : 'Save Product'}</button>
            <button type="button" onClick={() => setShowForm(false)} className={BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${INPUT_CLS} pl-8`} placeholder="Search title, SKU, brand..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={`${INPUT_CLS} max-w-44`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{p.titleEn}</div>
                    <div className="text-slate-500">{p.sku || p.id}</div>
                  </td>
                  <td className="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">{p.itemType}</td>
                  <td className="px-4 py-3 font-medium">
                    {formatMoney(p.salePriceBdt && p.salePriceBdt < p.priceBdt ? p.salePriceBdt : p.priceBdt, 'BDT')}
                    {p.salePriceBdt && p.salePriceBdt < p.priceBdt && (
                      <span className="ml-1.5 line-through text-slate-400">{formatMoney(p.priceBdt, 'BDT')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={typeof p.stock === 'number' && p.stock <= (p.lowStockThreshold ?? 5) ? 'text-rose-500 font-semibold' : ''}>
                      {p.stock ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(p.status)}`}>
                      {formatStatusLabel(p.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                    <button type="button" onClick={() => openEdit(p)} className={BTN_SECONDARY}><Edit3 className="w-3 h-3" /></button>
                    <button type="button" title="Duplicate" onClick={() => openEdit(p, true)} className={BTN_SECONDARY}><Copy className="w-3 h-3" /></button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete product "${p.titleEn}"?`)) return;
                        await adminDeleteProduct(actorId, p.id, actorEmail);
                        await onRefresh();
                        notify('Product deleted.');
                      }}
                      className={BTN_DANGER}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No products found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * SERVICES CRUD (Direct Single-Owner — NO Provider Assignment)
 * ========================================================================= */
const EMPTY_SERVICE = {
  id: '',
  titleEn: '',
  titleBn: '',
  descriptionEn: '',
  descriptionBn: '',
  categoryId: '',
  subcategory: '',
  basePriceBdt: 0,
  deliveryDays: 1,
  durationLabel: '',
  serviceMode: 'remote' as ServiceMode,
  availability: 'on_demand' as AvailabilityStatus,
  instructions: '',
  requirements: '',
  imageUrl: '',
  status: 'published' as ServiceStatus,
  featured: false,
  packages: [] as ServicePackage[],
};

export function AdminServicesSection({ data, actorId, actorEmail, onRefresh, notify }: CatalogSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_SERVICE });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const openEdit = (s: ServiceRecord) => {
    setForm({
      id: s.id,
      titleEn: s.titleEn,
      titleBn: s.titleBn || '',
      descriptionEn: s.descriptionEn,
      descriptionBn: s.descriptionBn || '',
      categoryId: s.categoryId,
      subcategory: s.subcategory || '',
      basePriceBdt: s.basePriceBdt,
      deliveryDays: s.deliveryDays,
      durationLabel: s.durationLabel || '',
      serviceMode: s.serviceMode,
      availability: s.availability || 'on_demand',
      instructions: s.instructions || '',
      requirements: s.requirements || '',
      imageUrl: s.imageUrl || '',
      status: s.status,
      featured: Boolean(s.featured),
      packages: s.packages ? [...s.packages] : [],
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titleEn.trim() || !form.categoryId) return;
    setBusy(true);
    try {
      await adminUpsertService(
        actorId,
        {
          id: form.id || undefined,
          titleEn: form.titleEn,
          titleBn: form.titleBn,
          descriptionEn: form.descriptionEn || form.titleEn,
          descriptionBn: form.descriptionBn,
          categoryId: form.categoryId,
          subcategory: form.subcategory || 'General',
          basePriceBdt: Number(form.basePriceBdt),
          deliveryDays: Number(form.deliveryDays),
          durationLabel: form.durationLabel,
          serviceMode: form.serviceMode,
          availability: form.availability,
          instructions: form.instructions,
          requirements: form.requirements,
          imageUrl: form.imageUrl,
          status: form.status,
          featured: form.featured,
          packages: form.packages.filter((p) => p.name.trim()),
        },
        actorEmail,
      );
      setShowForm(false);
      setForm({ ...EMPTY_SERVICE });
      await onRefresh();
      notify('Service saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Services</h2>
          <p className="text-xs text-slate-500">Direct services fulfilled by BX MOBILE ZONE ({data.services.length} total).</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ ...EMPTY_SERVICE, categoryId: data.categories[0]?.id || '' });
            setShowForm(true);
          }}
          className={BTN_PRIMARY}
        >
          <Plus className="w-3.5 h-3.5" /> Add Service
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className={`${CARD_CLS} p-5 space-y-4`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{form.id ? 'Edit Service' : 'New Service'}</h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input className={INPUT_CLS} placeholder="Title (EN) *" value={form.titleEn} onChange={(e) => setForm((p) => ({ ...p, titleEn: e.target.value }))} required />
            <input className={INPUT_CLS} placeholder="Title (BN)" value={form.titleBn} onChange={(e) => setForm((p) => ({ ...p, titleBn: e.target.value }))} />
            <select className={INPUT_CLS} value={form.categoryId} onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))} required>
              <option value="">Category *</option>
              {data.categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
            <input className={INPUT_CLS} placeholder="Subcategory" value={form.subcategory} onChange={(e) => setForm((p) => ({ ...p, subcategory: e.target.value }))} />
            <input className={INPUT_CLS} type="number" min={0} placeholder="Base Price (BDT) *" value={form.basePriceBdt} onChange={(e) => setForm((p) => ({ ...p, basePriceBdt: Number(e.target.value) }))} required />
            <input className={INPUT_CLS} type="number" min={1} placeholder="Delivery Days" value={form.deliveryDays} onChange={(e) => setForm((p) => ({ ...p, deliveryDays: Number(e.target.value) }))} />
            <input className={INPUT_CLS} placeholder="Duration Label (e.g. 24-48 hrs)" value={form.durationLabel} onChange={(e) => setForm((p) => ({ ...p, durationLabel: e.target.value }))} />
            <select className={INPUT_CLS} value={form.serviceMode} onChange={(e) => setForm((p) => ({ ...p, serviceMode: e.target.value as ServiceMode }))}>
              <option value="remote">Remote</option>
              <option value="in-person">In-Person</option>
              <option value="hybrid">Hybrid</option>
            </select>
            <select className={INPUT_CLS} value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as ServiceStatus }))}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <textarea className={INPUT_CLS} rows={3} placeholder="Description (EN)" value={form.descriptionEn} onChange={(e) => setForm((p) => ({ ...p, descriptionEn: e.target.value }))} />
            <textarea className={INPUT_CLS} rows={3} placeholder="Description (BN)" value={form.descriptionBn} onChange={(e) => setForm((p) => ({ ...p, descriptionBn: e.target.value }))} />
            <textarea className={INPUT_CLS} rows={2} placeholder="Customer Requirements" value={form.requirements} onChange={(e) => setForm((p) => ({ ...p, requirements: e.target.value }))} />
            <textarea className={INPUT_CLS} rows={2} placeholder="Service Instructions" value={form.instructions} onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))} />
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <input className={`${INPUT_CLS} flex-1 min-w-[220px]`} placeholder="Image URL (https://...)" value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} />
            <button type="button" disabled={uploading} onClick={() => imgInputRef.current?.click()} className={BTN_SECONDARY}>
              <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload'}
            </button>
            <input
              ref={imgInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const url = await uploadCatalogImage(f, 'services');
                  setForm((p) => ({ ...p, imageUrl: url }));
                  notify('Service image uploaded.');
                } catch {
                  notify('Storage upload unavailable — paste an HTTPS image URL instead.');
                } finally {
                  setUploading(false);
                }
                e.target.value = '';
              }}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Packages (optional)</span>
              <button type="button" onClick={() => setForm((p) => ({ ...p, packages: [...p.packages, { name: '', priceBdt: p.basePriceBdt, deliveryDays: p.deliveryDays, summary: '' }] }))} className="text-xs text-blue-500 hover:underline cursor-pointer">+ Add package</button>
            </div>
            {form.packages.map((pkg, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input className={`${INPUT_CLS} sm:col-span-3`} placeholder="Package name" value={pkg.name} onChange={(e) => setForm((p) => ({ ...p, packages: p.packages.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)) }))} />
                <input className={`${INPUT_CLS} sm:col-span-2`} type="number" placeholder="Price BDT" value={pkg.priceBdt} onChange={(e) => setForm((p) => ({ ...p, packages: p.packages.map((x, i) => (i === idx ? { ...x, priceBdt: Number(e.target.value) } : x)) }))} />
                <input className={`${INPUT_CLS} sm:col-span-2`} type="number" placeholder="Days" value={pkg.deliveryDays} onChange={(e) => setForm((p) => ({ ...p, packages: p.packages.map((x, i) => (i === idx ? { ...x, deliveryDays: Number(e.target.value) } : x)) }))} />
                <input className={`${INPUT_CLS} sm:col-span-4`} placeholder="Summary" value={pkg.summary} onChange={(e) => setForm((p) => ({ ...p, packages: p.packages.map((x, i) => (i === idx ? { ...x, summary: e.target.value } : x)) }))} />
                <button type="button" onClick={() => setForm((p) => ({ ...p, packages: p.packages.filter((_, i) => i !== idx) }))} className="text-rose-500 sm:col-span-1 cursor-pointer"><X className="w-4 h-4 mx-auto" /></button>
              </div>
            ))}
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))} />
            Featured on homepage
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={BTN_PRIMARY}>{busy ? 'Saving...' : 'Save Service'}</button>
            <button type="button" onClick={() => setShowForm(false)} className={BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Turnaround</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.services.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{s.titleEn}</div>
                    <div className="text-slate-500">{s.subcategory}</div>
                  </td>
                  <td className="px-4 py-3 capitalize">{s.serviceMode}</td>
                  <td className="px-4 py-3 font-medium">{formatMoney(s.basePriceBdt, 'BDT')}</td>
                  <td className="px-4 py-3">{s.durationLabel || `${s.deliveryDays} day(s)`}</td>
                  <td className="px-4 py-3"><span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(s.status)}`}>{formatStatusLabel(s.status)}</span></td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(s)} className={BTN_SECONDARY}><Edit3 className="w-3 h-3" /></button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete service "${s.titleEn}"?`)) return;
                        await adminDeleteService(actorId, s.id, actorEmail);
                        await onRefresh();
                        notify('Service deleted.');
                      }}
                      className={BTN_DANGER}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {data.services.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No services created yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * INVENTORY MANAGEMENT
 * ========================================================================= */
export function AdminInventorySection({ data, actorId, actorEmail, onRefresh, notify }: CatalogSectionProps) {
  const [lowOnly, setLowOnly] = useState(false);
  const [editing, setEditing] = useState<{ id: string; title: string; sku?: string; qty: number; threshold: number; note: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const list = data.products.map((p) => ({
      productId: p.id,
      title: p.titleEn,
      sku: p.sku,
      qty: typeof p.stock === 'number' ? p.stock : 0,
      threshold: p.lowStockThreshold ?? 5,
      availability: p.availability,
    }));
    return lowOnly ? list.filter((r) => r.qty <= r.threshold) : list;
  }, [data.products, lowOnly]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await adminAdjustInventory(actorId, editing.id, editing.title, editing.sku, editing.qty, editing.threshold, editing.note, actorEmail);
      setEditing(null);
      await onRefresh();
      notify('Inventory updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Inventory update failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Inventory</h2>
          <p className="text-xs text-slate-500">Adjust stock quantities and low-stock thresholds.</p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
          Show low-stock items only
        </label>
      </div>

      {editing && (
        <form onSubmit={handleSave} className={`${CARD_CLS} p-5 space-y-3`}>
          <div className="text-sm font-bold text-slate-900 dark:text-white">Adjust Stock: {editing.title}</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input className={INPUT_CLS} type="number" min={0} placeholder="Quantity" value={editing.qty} onChange={(e) => setEditing((p) => (p ? { ...p, qty: Number(e.target.value) } : p))} required />
            <input className={INPUT_CLS} type="number" min={0} placeholder="Low-stock threshold" value={editing.threshold} onChange={(e) => setEditing((p) => (p ? { ...p, threshold: Number(e.target.value) } : p))} required />
            <input className={INPUT_CLS} placeholder="Adjustment note" value={editing.note} onChange={(e) => setEditing((p) => (p ? { ...p, note: e.target.value } : p))} />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={BTN_PRIMARY}>Update Stock</button>
            <button type="button" onClick={() => setEditing(null)} className={BTN_SECONDARY}>Cancel</button>
          </div>
        </form>
      )}

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Threshold</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((r) => {
                const isLow = r.qty <= r.threshold;
                return (
                  <tr key={r.productId}>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{r.title}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{r.sku || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 font-semibold ${isLow ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {isLow && <AlertTriangle className="w-3.5 h-3.5" />}
                        {r.qty}
                      </span>
                    </td>
                    <td className="px-4 py-3">{r.threshold}</td>
                    <td className="px-4 py-3 capitalize">{formatStatusLabel(r.availability)}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEditing({ id: r.productId, title: r.title, sku: r.sku, qty: r.qty, threshold: r.threshold, note: '' })}
                        className={BTN_SECONDARY}
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No inventory items match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * COUPONS & DISCOUNTS
 * ========================================================================= */
export function AdminCouponsSection({ data, actorId, actorEmail, onRefresh, notify }: CatalogSectionProps) {
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'percent' as CouponRecord['discountType'],
    discountValue: 10,
    minOrderBdt: 0,
    maxUses: 0,
    expiresAt: '',
    active: true,
  });
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) return;
    setBusy(true);
    try {
      await adminUpsertCoupon(actorId, form, actorEmail);
      setForm({ code: '', description: '', discountType: 'percent', discountValue: 10, minOrderBdt: 0, maxUses: 0, expiresAt: '', active: true });
      await onRefresh();
      notify('Coupon saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save coupon.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Coupons & Discounts</h2>
        <p className="text-xs text-slate-500">Create promo codes validated atomically during checkout.</p>
      </div>

      <form onSubmit={handleSave} className={`${CARD_CLS} p-5 space-y-3`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className={INPUT_CLS} placeholder="CODE (e.g. WELCOME10) *" value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))} required />
          <select className={INPUT_CLS} value={form.discountType} onChange={(e) => setForm((p) => ({ ...p, discountType: e.target.value as 'percent' | 'fixed' }))}>
            <option value="percent">Percent (%)</option>
            <option value="fixed">Fixed Amount (BDT)</option>
          </select>
          <input className={INPUT_CLS} type="number" min={1} placeholder="Discount Value *" value={form.discountValue} onChange={(e) => setForm((p) => ({ ...p, discountValue: Number(e.target.value) }))} required />
          <input className={INPUT_CLS} type="number" min={0} placeholder="Min Order (BDT)" value={form.minOrderBdt} onChange={(e) => setForm((p) => ({ ...p, minOrderBdt: Number(e.target.value) }))} />
          <input className={INPUT_CLS} type="number" min={0} placeholder="Max Uses (0 = unlimited)" value={form.maxUses} onChange={(e) => setForm((p) => ({ ...p, maxUses: Number(e.target.value) }))} />
          <input className={INPUT_CLS} type="date" value={form.expiresAt} onChange={(e) => setForm((p) => ({ ...p, expiresAt: e.target.value }))} />
        </div>
        <input className={INPUT_CLS} placeholder="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))} /> Active
          </label>
          <button type="submit" disabled={busy} className={BTN_PRIMARY}><Plus className="w-3.5 h-3.5" /> Save Coupon</button>
        </div>
      </form>

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Min Order</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{c.code}</td>
                  <td className="px-4 py-3">{c.discountType === 'percent' ? `${c.discountValue}%` : formatMoney(c.discountValue, 'BDT')}</td>
                  <td className="px-4 py-3">{c.minOrderBdt ? formatMoney(c.minOrderBdt, 'BDT') : '—'}</td>
                  <td className="px-4 py-3">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                  <td className="px-4 py-3">{c.expiresAt || 'Never'}</td>
                  <td className="px-4 py-3"><span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(c.active ? 'active' : 'inactive')}`}>{c.active ? 'active' : 'inactive'}</span></td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          code: c.code,
                          description: c.description || '',
                          discountType: c.discountType,
                          discountValue: c.discountValue,
                          minOrderBdt: c.minOrderBdt || 0,
                          maxUses: c.maxUses || 0,
                          expiresAt: c.expiresAt || '',
                          active: c.active,
                        })
                      }
                      className={BTN_SECONDARY}
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete coupon "${c.code}"?`)) return;
                        await adminDeleteCoupon(actorId, c.id, actorEmail);
                        await onRefresh();
                        notify('Coupon deleted.');
                      }}
                      className={BTN_DANGER}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
              {data.coupons.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No coupons yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
