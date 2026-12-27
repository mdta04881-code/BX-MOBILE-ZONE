import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ServiceCard } from '../components/ServiceCard.tsx';
import { computeEffectiveProductPrice } from '../lib/firestoreApi.ts';
import { getCategoryDisplayName } from '../lib/catalogTree.ts';
import { t } from '../lib/i18n.ts';
import type { AvailabilityStatus, ItemType, ProductRecord, ServiceRecord } from '../types/marketplace.ts';

type UnifiedEntry =
  | { kind: 'product'; data: ProductRecord; title: string; priceBdt: number; categoryId: string; rating: number; searchBlob: string; isDeal: boolean }
  | { kind: 'service'; data: ServiceRecord; title: string; priceBdt: number; categoryId: string; rating: number; searchBlob: string; isDeal: boolean };

const PAGE_SIZE = 12;

export function ServicesPage({
  mode = 'all',
  initialCategory,
  initialSubcategory,
  initialQuery,
  dealsOnly = false,
}: {
  mode?: 'all' | 'products' | 'services' | 'deals' | 'search';
  initialCategory?: string;
  initialSubcategory?: string;
  initialQuery?: string;
  dealsOnly?: boolean;
}) {
  const { categories, subcategories, products, services, language, navigate } = useApp();
  const [query, setQuery] = useState(initialQuery ?? '');
  const [categoryId, setCategoryId] = useState(initialCategory ?? '');
  const [subcategoryId, setSubcategoryId] = useState(initialSubcategory ?? '');
  const [itemType, setItemType] = useState<'' | ItemType>(mode === 'services' ? 'service' : '');
  const [availability, setAvailability] = useState<'' | AvailabilityStatus>('');
  const [brandFilter, setBrandFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'rating'>('newest');
  const [page, setPage] = useState(1);

  const availableSubcats = useMemo(
    () => (categoryId ? subcategories.filter((s) => s.categoryId === categoryId) : subcategories),
    [subcategories, categoryId],
  );

  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [products]);

  const entries = useMemo<UnifiedEntry[]>(() => {
    const prodEntries: UnifiedEntry[] =
      mode === 'services'
        ? []
        : products.map((p) => {
            const { unitPriceBdt } = computeEffectiveProductPrice(p);
            return {
              kind: 'product' as const,
              data: p,
              title: language === 'bn' && p.titleBn ? p.titleBn : p.titleEn,
              priceBdt: unitPriceBdt,
              categoryId: p.categoryId,
              rating: 0,
              isDeal: unitPriceBdt < p.priceBdt,
              searchBlob: `${p.titleEn} ${p.titleBn ?? ''} ${p.brand ?? ''} ${p.sku ?? ''} ${p.subcategoryName ?? ''} ${(p.tags ?? []).join(' ')} ${p.descriptionEn}`.toLowerCase(),
            };
          });

    const svcEntries: UnifiedEntry[] =
      mode === 'products' || mode === 'deals' || dealsOnly
        ? []
        : services.map((s) => ({
            kind: 'service' as const,
            data: s,
            title: language === 'bn' && s.titleBn ? s.titleBn : s.titleEn,
            priceBdt: s.basePriceBdt,
            categoryId: s.categoryId,
            rating: s.ratingAvg ?? 0,
            isDeal: false,
            searchBlob: `${s.titleEn} ${s.titleBn ?? ''} ${s.subcategory} ${s.descriptionEn}`.toLowerCase(),
          }));

    const list = [...prodEntries, ...svcEntries];
    const q = query.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : Infinity;

    const filtered = list.filter((entry) => {
      if ((mode === 'deals' || dealsOnly) && !entry.isDeal) return false;
      if (categoryId && entry.categoryId !== categoryId) return false;
      if (subcategoryId) {
        if (entry.kind === 'product') {
          if (entry.data.subcategoryId !== subcategoryId && entry.data.subcategoryName?.toLowerCase() !== subcategoryId.toLowerCase()) return false;
        } else {
          const matchedSub = subcategories.find((s) => s.id === subcategoryId);
          const subLabel = matchedSub?.nameEn.toLowerCase() ?? subcategoryId.toLowerCase();
          if (!entry.data.subcategory.toLowerCase().includes(subLabel)) return false;
        }
      }
      if (itemType) {
        if (entry.kind === 'product' && entry.data.itemType !== itemType) return false;
        if (entry.kind === 'service' && itemType !== 'service') return false;
      }
      if (availability && entry.kind === 'product' && entry.data.availability !== availability) return false;
      if (brandFilter && (entry.kind !== 'product' || entry.data.brand !== brandFilter)) return false;
      if (entry.priceBdt > maxP) return false;
      if (q && !entry.searchBlob.includes(q)) return false;
      return true;
    });

    if (sortBy === 'price_asc') filtered.sort((a, b) => a.priceBdt - b.priceBdt);
    else if (sortBy === 'price_desc') filtered.sort((a, b) => b.priceBdt - a.priceBdt);
    else if (sortBy === 'rating') filtered.sort((a, b) => b.rating - a.rating);
    return filtered;
  }, [mode, dealsOnly, products, services, language, query, categoryId, subcategoryId, itemType, availability, brandFilter, maxPrice, sortBy, subcategories]);

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const pagedEntries = entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const heading =
    mode === 'products'
      ? language === 'bn' ? 'পণ্য ও টুলস' : 'Products & Tools'
      : mode === 'services'
        ? language === 'bn' ? 'সার্ভিস ক্যাটালগ' : 'Services'
        : mode === 'deals' || dealsOnly
          ? language === 'bn' ? 'ডিসকাউন্ট ও বিশেষ অফার' : 'Deals & Discounts'
          : mode === 'search'
            ? language === 'bn' ? 'অনুসন্ধান ফলাফল' : 'Search BX MOBILE ZONE'
            : language === 'bn' ? 'সম্পূর্ণ শপ ক্যাটালগ' : 'Shop All Products & Services';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            {categoryId ? getCategoryDisplayName(categories, categoryId, language) : t(language, 'allServices')}
          </p>
          <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">{heading}</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {entries.length} {language === 'bn' ? 'টি ফলাফল পাওয়া গেছে' : 'published result(s)'}
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t(language, 'searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/80 pl-9 pr-4 py-2.5 text-sm text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="liquid-glass rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setSubcategoryId('');
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
        >
          <option value="">{t(language, 'filterAll')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {language === 'bn' ? c.nameBn || c.nameEn : c.nameEn}
            </option>
          ))}
        </select>

        <select
          value={subcategoryId}
          onChange={(e) => {
            setSubcategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
        >
          <option value="">{language === 'bn' ? 'সব সাবক্যাটাগরি' : 'All Subcategories'}</option>
          {availableSubcats.map((s) => (
            <option key={s.id} value={s.id}>
              {language === 'bn' && s.nameBn ? s.nameBn : s.nameEn}
            </option>
          ))}
        </select>

        <select
          value={itemType}
          onChange={(e) => {
            setItemType(e.target.value as '' | ItemType);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
        >
          <option value="">{language === 'bn' ? 'সব ধরন' : 'All Types'}</option>
          <option value="physical">Physical</option>
          <option value="digital">Digital</option>
          <option value="service">Service</option>
          <option value="rental">Rental</option>
          <option value="license">License</option>
          <option value="credit">Credit</option>
          <option value="firmware">Firmware</option>
        </select>

        <select
          value={availability}
          onChange={(e) => {
            setAvailability(e.target.value as '' | AvailabilityStatus);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
        >
          <option value="">{language === 'bn' ? 'সব স্টক অবস্থা' : 'Any Availability'}</option>
          <option value="in_stock">In Stock</option>
          <option value="on_demand">On Demand</option>
          <option value="preorder">Preorder</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>

        <input
          type="number"
          min={0}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          placeholder={language === 'bn' ? 'সর্বোচ্চ BDT' : 'Max Price (BDT)'}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
        />

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
        >
          <option value="newest">{t(language, 'sortNewest')}</option>
          <option value="price_asc">{t(language, 'sortPriceAsc')}</option>
          <option value="price_desc">{t(language, 'sortPriceDesc')}</option>
          <option value="rating">{t(language, 'sortRating')}</option>
        </select>

        {brands.length > 0 && (
          <select
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="">All Brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        )}
      </div>

      {pagedEntries.length === 0 ? (
        <div className="liquid-glass rounded-2xl p-12 text-center space-y-3">
          <SlidersHorizontal className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
            {mode === 'deals' || dealsOnly
              ? language === 'bn' ? 'বর্তমানে কোনো ডিসকাউন্ট অফার নেই' : 'No active discount deals yet'
              : language === 'bn' ? 'কোনো প্রকাশিত লিস্টিং পাওয়া যায়নি' : 'No matching listings published yet'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {language === 'bn'
              ? 'ফিল্টার পরিবর্তন করুন অথবা সব ১৩টি ক্যাটাগরি ঘুরে দেখুন।'
              : 'Try resetting your filters or browse our 13-category directory.'}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryId('');
                setSubcategoryId('');
                setItemType('');
                setAvailability('');
                setBrandFilter('');
                setMaxPrice('');
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'categories' })}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              All Categories
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {pagedEntries.map((entry) =>
              entry.kind === 'product' ? (
                <ProductCard key={`p-${entry.data.id}`} product={entry.data} />
              ) : (
                <ServiceCard key={`s-${entry.data.id}`} service={entry.data} />
              ),
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
