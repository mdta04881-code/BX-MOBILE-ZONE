import React from 'react';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SUPPORTED_CURRENCIES } from '../lib/currency.ts';
import { t } from '../lib/i18n.ts';
import type { CurrencyCode } from '../types/marketplace.ts';

export function Footer() {
  const { language, setLanguage, currency, setCurrency, theme, toggleTheme, categories, navigate, settings } = useApp();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-slate-50/90 dark:bg-[#050914] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 flex items-center justify-center">
                <span className="font-display font-bold text-white text-sm">BX</span>
              </div>
              <span className="font-display font-bold text-slate-900 dark:text-white tracking-tight">
                {settings?.siteName || 'BX MOBILE ZONE'}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t(language, 'footerTagline')}
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t(language, 'footerSandboxNotice')}</span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              {t(language, 'footerCategories')}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'category-detail', slug: cat.slug || cat.id })}
                    className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors text-left cursor-pointer"
                  >
                    {language === 'bn' ? cat.nameBn || cat.nameEn : cat.nameEn}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'categories' })}
                  className="text-blue-600 dark:text-cyan-400 font-medium hover:underline cursor-pointer"
                >
                  {t(language, 'viewAllCategories')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              {t(language, 'footerCompany')}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><button type="button" onClick={() => navigate({ page: 'shop' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'navShop')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'deals' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'navDeals')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'deposit' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'navDeposit')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'about' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'about')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'track-order' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'navTrack')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'contact' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'contact')}</button></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t(language, 'footerLegal')}
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><button type="button" onClick={() => navigate({ page: 'faq' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'faq')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'terms' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'terms')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'privacy-policy' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'privacy')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'refund-policy' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'refund')}</button></li>
              <li><button type="button" onClick={() => navigate({ page: 'shipping-policy' })} className="hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer">{t(language, 'shipping')}</button></li>
            </ul>

            <div className="pt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500/60 cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                {theme === 'dark' ? t(language, 'themeLight') : t(language, 'themeDark')}
              </button>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value === 'bn' ? 'bn' : 'en')}
                aria-label={t(language, 'languageLabel')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </select>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                aria-label={t(language, 'currencyLabel')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-500">
          <span>© {new Date().getFullYear()} BX MOBILE ZONE. All rights reserved.</span>
          <span>Authorized &amp; lawful mobile hardware, software tools, and digital services only.</span>
        </div>
      </div>
    </footer>
  );
}
