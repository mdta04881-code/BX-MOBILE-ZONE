import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ArrowRight, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { findCategoryInTree } from '../lib/catalogTree.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';

export function CategoriesPage() {
  const { categories, subcategories, products, services, language, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((cat) => {
      const subs = subcategories.filter((s) => s.categoryId === cat.id);
      return (
        cat.nameEn.toLowerCase().includes(q) ||
        cat.nameBn.toLowerCase().includes(q) ||
        cat.descriptionEn.toLowerCase().includes(q) ||
        subs.some((s) => s.nameEn.toLowerCase().includes(q) || (s.nameBn ?? '').toLowerCase().includes(q))
      );
    });
  }, [categories, subcategories, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            {language === 'bn' ? 'সম্পূর্ণ ক্যাটাগরি কাঠামো' : 'Expandable Marketplace Taxonomy'}
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white">
            {language === 'bn' ? 'সব ১৩টি ক্যাটাগরি ও সাবক্যাটাগরি' : 'All 13 Categories & Subcategories'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {language === 'bn'
              ? 'অ্যাক্সেসরিজ, IMEI তথ্য, সফটওয়্যার সাপোর্ট, টুল রেন্টাল, অ্যাক্টিভেশন, ক্রেডিট, রিপেয়ার বক্স, স্কিম্যাটিক, ফার্মওয়্যার ও ডিভাইস।'
              : 'Structured for mobile accessories, IMEI info, authorized software support, tool rentals, licenses, credits, repair hardware, schematics, firmware, devices, and digital services.'}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === 'bn' ? 'ক্যাটাগরি বা সাবক্যাটাগরি খুঁজুন...' : 'Filter categories or subcategories...'}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 pl-9 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCategories.map((cat) => {
          const subs = subcategories.filter((s) => s.categoryId === cat.id && s.published !== false);
          const count =
            products.filter((p) => p.categoryId === cat.id).length +
            services.filter((s) => s.categoryId === cat.id).length;
          const treeMeta = findCategoryInTree(cat.id);
          const isOpen = expanded[cat.id] ?? true;

          return (
            <section
              key={cat.id}
              className="liquid-glass rounded-2xl overflow-hidden flex flex-col"
            >
              <div className={`p-5 bg-gradient-to-br ${treeMeta?.gradientClass ?? 'from-blue-600/15 to-cyan-500/10'} border-b border-slate-200/70 dark:border-slate-800/70`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/85 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center text-blue-600 dark:text-cyan-400 shrink-0">
                    <CategoryIcon name={cat.icon || treeMeta?.icon} className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    {count} {language === 'bn' ? 'আইটেম' : 'live'}
                  </span>
                </div>
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-3">
                  {language === 'bn' ? cat.nameBn || cat.nameEn : cat.nameEn}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                  {language === 'bn' ? cat.descriptionBn || cat.descriptionEn : cat.descriptionEn}
                </p>
              </div>

              <div className="p-4 flex-1 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => toggle(cat.id)}
                  className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
                >
                  <span>
                    {subs.length} {language === 'bn' ? 'টি সাবক্যাটাগরি' : 'subcategories'}
                  </span>
                  {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>

                {isOpen && subs.length > 0 && (
                  <ul className="divide-y divide-slate-200/60 dark:divide-slate-800/70 mt-1">
                    {subs.map((sub) => (
                      <li key={sub.id}>
                        <button
                          type="button"
                          onClick={() =>
                            navigate({ page: 'services', category: cat.id, subcategory: sub.id })
                          }
                          className="w-full py-2 flex items-center justify-between text-left text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          <span className="truncate">
                            {language === 'bn' && sub.nameBn ? sub.nameBn : sub.nameEn}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-3">
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'services', category: cat.id })}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 hover:bg-blue-600 hover:text-white px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-cyan-300 transition-colors cursor-pointer"
                  >
                    <span>{language === 'bn' ? 'ক্যাটাগরি খুলুন' : 'Browse category'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
