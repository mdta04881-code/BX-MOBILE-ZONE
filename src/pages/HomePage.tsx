import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Moon,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { HeroPhone3D } from '../components/HeroPhone3D.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ServiceCard } from '../components/ServiceCard.tsx';
import { ProviderCard } from '../components/ProviderCard.tsx';
import { findCategoryInTree } from '../lib/catalogTree.ts';
import { SUPPORTED_CURRENCIES } from '../lib/currency.ts';
import { initializeCategoryTree } from '../lib/firestoreApi.ts';
import { FAQ_ITEMS } from '../lib/catalog.ts';
import { t } from '../lib/i18n.ts';
import type { CurrencyCode } from '../types/marketplace.ts';

export function HomePage() {
  const {
    language,
    setLanguage,
    currency,
    setCurrency,
    theme,
    toggleTheme,
    categories,
    subcategories,
    products,
    services,
    providers,
    settings,
    isAdmin,
    firebaseUser,
    refreshCatalog,
    navigate,
    showToast,
  } = useApp();

  const [heroQuery, setHeroQuery] = useState('');
  const [initializing, setInitializing] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ page: 'services', query: heroQuery.trim() || undefined });
  };

  const handleInitTree = async () => {
    if (!firebaseUser || !isAdmin) return;
    setInitializing(true);
    try {
      await initializeCategoryTree(firebaseUser.uid);
      await refreshCatalog();
      showToast('13-category tree initialized (no fake products added).');
    } catch {
      showToast('Could not initialize categories. Check admin permissions.');
    } finally {
      setInitializing(false);
    }
  };

  const hasListings = products.length > 0 || services.length > 0;
  const announcement = language === 'bn' ? settings?.announcementBn : settings?.announcementEn;

  return (
    <div className="space-y-20 pb-8">
      {/* Subtle Utility Strip (Theme, Language, Currency, Sandbox Notice) */}
      <div className="border-b border-slate-200/70 dark:border-slate-800/70 bg-slate-50/70 dark:bg-[#070d1d]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 dark:text-slate-400 truncate">
            {announcement || t(language, 'footerSandboxNotice')}
          </span>
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? t(language, 'themeLight') : t(language, 'themeDark')}
            </button>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value === 'bn' ? 'bn' : 'en')}
              aria-label={t(language, 'languageLabel')}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="en">EN</option>
              <option value="bn">বাংলা</option>
            </select>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              aria-label={t(language, 'currencyLabel')}
              className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 font-medium text-slate-700 dark:text-slate-200"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Liquid Glass Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
              {t(language, 'heroEyebrow')}
            </p>
            <h1 className="font-display font-bold text-4xl sm:text-5xl text-slate-900 dark:text-white leading-[1.08]">
              {language === 'bn' && settings?.heroTitleBn
                ? settings.heroTitleBn
                : language === 'en' && settings?.heroTitleEn
                  ? settings.heroTitleEn
                  : t(language, 'heroTitle')}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              {t(language, 'heroSubtitle')}
            </p>

            {/* Global Search Bar */}
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder={t(language, 'searchPlaceholder')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/80 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 hover:bg-blue-500 px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'খুঁজুন' : 'Search'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'services' })}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-5 py-3 text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>{t(language, 'heroPrimaryCta')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'categories' })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500/60 cursor-pointer"
              >
                {t(language, 'heroSecondaryCta')}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                  {categories.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'statCategoriesLabel')}</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                  {subcategories.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'bn' ? 'সাবক্যাটাগরি' : 'Subcategories'}
                </div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                  {SUPPORTED_CURRENCIES.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'statCurrencyLabel')}</div>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-blue-600 dark:text-cyan-400">
                  EN/BN
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{t(language, 'statLanguagesLabel')}</div>
              </div>
            </div>
          </div>

          {/* 3D Interactive Smartphone Stage (no backdrop-blur over WebGL canvas) */}
          <div className="lg:col-span-6">
            <HeroPhone3D />
          </div>
        </div>
      </section>

      {/* 13 Expandable Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
              {t(language, 'sectionCategoriesTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t(language, 'sectionCategoriesSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'categories' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-cyan-400 hover:underline shrink-0 cursor-pointer"
          >
            <span>{t(language, 'viewAllCategories')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const treeMeta = findCategoryInTree(cat.id);
            const subCount = subcategories.filter((s) => s.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate({ page: 'services', category: cat.id })}
                className="group liquid-glass rounded-2xl p-5 text-left flex flex-col gap-3 hover:border-blue-500/50 hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${treeMeta?.gradientClass ?? 'from-blue-600/20 to-cyan-500/15'} border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-center text-blue-600 dark:text-cyan-400`}>
                    <CategoryIcon name={cat.icon || treeMeta?.icon} className="w-5 h-5" />
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {subCount} {language === 'bn' ? 'টি উপবিভাগ' : 'subcats'}
                  </span>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
                    {language === 'bn' ? cat.nameBn || cat.nameEn : cat.nameEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                    {language === 'bn' ? cat.descriptionBn || cat.descriptionEn : cat.descriptionEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Published Catalog & Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
              {t(language, 'featuredServicesTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t(language, 'featuredServicesSubtitle')}
            </p>
          </div>
          {hasListings && (
            <button
              type="button"
              onClick={() => navigate({ page: 'services' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              <span>{t(language, 'viewAllServices')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {!hasListings ? (
          <div className="liquid-glass rounded-2xl p-10 text-center space-y-4">
            <Database className="w-9 h-9 text-blue-600 dark:text-cyan-400 mx-auto" />
            <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              {t(language, 'emptyCatalogTitle')}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
              {t(language, 'emptyCatalogDesc')}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleInitTree}
                  disabled={initializing}
                  className="rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  {initializing ? 'Initializing...' : t(language, 'initTreeBtn')}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate(isAdmin ? { page: 'dashboard', section: 'admin' } : { page: 'become-provider' })}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {isAdmin
                  ? language === 'bn' ? 'অ্যাডমিন প্যানেল খুলুন' : 'Open Admin Panel'
                  : t(language, 'navBecomeProvider')}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {products.slice(0, 8).map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
            {services.slice(0, Math.max(0, 8 - products.length)).map((svc) => (
              <ServiceCard key={svc.id} service={svc} />
            ))}
          </div>
        )}
      </section>

      {/* How Ordering Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
            {t(language, 'howItWorksTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t(language, 'howItWorksSubtitle')}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { title: t(language, 'step1Title'), desc: t(language, 'step1Desc') },
            { title: t(language, 'step2Title'), desc: t(language, 'step2Desc') },
            { title: t(language, 'step3Title'), desc: t(language, 'step3Desc') },
            { title: t(language, 'step4Title'), desc: t(language, 'step4Desc') },
          ].map((step) => (
            <div key={step.title} className="liquid-glass rounded-2xl p-5 space-y-2">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Providers */}
      {providers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
                {t(language, 'featuredProvidersTitle')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {t(language, 'featuredProvidersSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'providers' })}
              className="text-sm font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              {t(language, 'viewAllProviders')}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {providers.slice(0, 3).map((p) => (
              <ProviderCard key={p.id} provider={p} />
            ))}
          </div>
        </section>
      )}

      {/* Trust & Compliance Standards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="max-w-2xl space-y-1.5">
          <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
            {t(language, 'trustTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t(language, 'trustSubtitle')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { title: t(language, 'trust1Title'), desc: t(language, 'trust1Desc') },
            { title: t(language, 'trust2Title'), desc: t(language, 'trust2Desc') },
            { title: t(language, 'trust3Title'), desc: t(language, 'trust3Desc') },
            { title: t(language, 'trust4Title'), desc: t(language, 'trust4Desc') },
          ].map((item) => (
            <div key={item.title} className="liquid-glass rounded-2xl p-5 space-y-2">
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-cyan-400" />
              <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <h2 className="font-display font-bold text-3xl text-slate-900 dark:text-white text-center">
          {t(language, 'faqTitle')}
        </h2>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item) => (
            <div key={item.qEn} className="liquid-glass rounded-xl p-5 space-y-1.5">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-1" />
                <h3 className="font-display font-semibold text-sm sm:text-base text-slate-900 dark:text-white">
                  {language === 'bn' ? item.qBn : item.qEn}
                </h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 pl-6.5 leading-relaxed">
                {language === 'bn' ? item.aBn : item.aEn}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
