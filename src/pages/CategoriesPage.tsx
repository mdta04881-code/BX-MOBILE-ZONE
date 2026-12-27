import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ServiceCard } from '../components/ServiceCard.tsx';
import { findCategoryInTree } from '../lib/catalogTree.ts';

export function CategoriesPage({ activeSlug }: { activeSlug?: string }) {
  const { categories, subcategories, products, services, language, navigate } = useApp();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const activeCategory = useMemo(
    () => (activeSlug ? categories.find((c) => c.slug === activeSlug || c.id === activeSlug) : undefined),
    [activeSlug, categories],
  );

  if (activeSlug && activeCategory) {
    const subs = subcategories.filter((s) => s.categoryId === activeCategory.id);
    const catProducts = products.filter((p) => p.categoryId === activeCategory.id);
    const catServices = services.filter((s) => s.categoryId === activeCategory.id);
    const treeMeta = findCategoryInTree(activeCategory.id);

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <button
          type="button"
          onClick={() => navigate({ page: 'categories' })}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'bn' ? 'সব ক্যাটাগরি' : 'All categories'}</span>
        </button>

        <div className="liquid-glass rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-5">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${treeMeta?.gradientClass ?? 'from-blue-600/20 to-cyan-500/20'} flex items-center justify-center text-blue-600 dark:text-cyan-400 shrink-0`}>
            <CategoryIcon name={activeCategory.icon || treeMeta?.icon} className="w-7 h-7" />
          </div>
          <div className="space-y-2 flex-1">
            <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
              {language === 'bn' ? activeCategory.nameBn || activeCategory.nameEn : activeCategory.nameEn}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {language === 'bn' ? activeCategory.descriptionBn || activeCategory.descriptionEn : activeCategory.descriptionEn}
            </p>
            {subs.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {subs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() =>
                      navigate({ page: 'shop', category: activeCategory.id, subcategory: sub.id })
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 hover:border-blue-500 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {language === 'bn' && sub.nameBn ? sub.nameBn : sub.nameEn}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {catProducts.length === 0 && catServices.length === 0 ? (
          <div className="liquid-glass rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {language === 'bn'
                ? 'এই ক্যাটাগরিতে এখনো কোনো প্রকাশিত পণ্য বা সেবা নেই।'
                : 'No products or services have been published in this category yet.'}
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              {language === 'bn' ? 'সম্পূর্ণ শপ দেখুন' : 'Browse full shop'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {catProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
            {catServices.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
          {language === 'bn' ? 'মার্কেটপ্লেস ডিরেক্টরি' : 'Marketplace Directory'}
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white">
          {language === 'bn' ? 'সব ক্যাটাগরি ও উপবিভাগ' : 'All Categories & Subcategories'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {language === 'bn'
            ? 'মোবাইল অ্যাক্সেসরিজ, IMEI চেক, টুল রেন্টাল, লাইসেন্স, রিপেয়ার হার্ডওয়্যার, স্কিম্যাটিক, ফার্মওয়্যার ও অনুমোদিত ডিজিটাল সেবা।'
            : 'Expandable hierarchy covering mobile accessories, official device info checks, authorized tool rentals, activations, repair gear, schematics, firmware, devices, and digital services.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const subs = subcategories.filter((s) => s.categoryId === cat.id);
          const isOpen = Boolean(expanded[cat.id]);
          const treeMeta = findCategoryInTree(cat.id);
          const liveCount =
            products.filter((p) => p.categoryId === cat.id).length +
            services.filter((s) => s.categoryId === cat.id).length;

          return (
            <div key={cat.id} className="liquid-glass rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'category-detail', slug: cat.slug || cat.id })}
                  className="flex items-start gap-3.5 text-left flex-1 group cursor-pointer"
                >
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${treeMeta?.gradientClass ?? 'from-blue-600/20 to-cyan-500/20'} flex items-center justify-center text-blue-600 dark:text-cyan-400 shrink-0`}>
                    <CategoryIcon name={cat.icon || treeMeta?.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                      {language === 'bn' ? cat.nameBn || cat.nameEn : cat.nameEn}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {language === 'bn' ? cat.descriptionBn || cat.descriptionEn : cat.descriptionEn}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      {subs.length} {language === 'bn' ? 'উপবিভাগ' : 'subcategories'} · {liveCount} {language === 'bn' ? 'টি লিস্টিং' : 'listings'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label="Toggle subcategories"
                  onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                >
                  {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </div>

              {isOpen && subs.length > 0 && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {subs.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => navigate({ page: 'shop', category: cat.id, subcategory: sub.id })}
                      className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-cyan-400 text-left cursor-pointer"
                    >
                      <span className="truncate">{language === 'bn' && sub.nameBn ? sub.nameBn : sub.nameEn}</span>
                      <ArrowRight className="w-3 h-3 shrink-0 opacity-60" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
