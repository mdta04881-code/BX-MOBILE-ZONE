import React, { useState } from 'react';
import { Menu, Moon, Search, ShoppingCart, Sun, User as UserIcon, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { SUPPORTED_CURRENCIES } from '../lib/currency.ts';
import { t } from '../lib/i18n.ts';
import type { CurrencyCode } from '../types/marketplace.ts';

export function Header() {
  const {
    route,
    navigate,
    language,
    setLanguage,
    currency,
    setCurrency,
    theme,
    toggleTheme,
    firebaseUser,
  } = useApp();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (next: Parameters<typeof navigate>[0]) => {
    navigate(next);
    setMobileOpen(false);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
      active
        ? 'text-blue-600 dark:text-cyan-400'
        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#050914]/82 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => go({ page: 'home' })}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 flex items-center justify-center shadow-sm">
            <span className="font-display font-bold text-white text-sm tracking-tight">BX</span>
          </div>
          <span className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-base whitespace-nowrap">
            BX MOBILE <span className="text-blue-600 dark:text-cyan-400">ZONE</span>
          </span>
        </button>

        {/* Customer Navigation ONLY — zero admin links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => go({ page: 'shop' })}
            className={navLinkClass(route.page === 'shop' || route.page === 'search')}
          >
            {t(language, 'navShop')}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'categories' })}
            className={navLinkClass(route.page === 'categories' || route.page === 'category-detail')}
          >
            {t(language, 'navCategories')}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'products' })}
            className={navLinkClass(route.page === 'products' || route.page === 'product-detail')}
          >
            {t(language, 'navProducts')}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'services' })}
            className={navLinkClass(route.page === 'services' || route.page === 'service-detail' || route.page === 'booking')}
          >
            {t(language, 'navServices')}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'deals' })}
            className={navLinkClass(route.page === 'deals')}
          >
            {t(language, 'navDeals')}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'deposit' })}
            className={navLinkClass(route.page === 'deposit')}
          >
            {t(language, 'navDeposit')}
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'track-order' })}
            className={navLinkClass(route.page === 'track-order')}
          >
            {t(language, 'navTrack')}
          </button>
        </nav>

        {/* Right Actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => go({ page: 'search' })}
            aria-label="Search catalog"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/60 hover:border-blue-500/50 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => go({ page: 'cart' })}
            aria-label={t(language, 'navCart')}
            className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/60 hover:border-blue-500/50 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="tabular-nums text-xs font-semibold">{itemCount}</span>
          </button>

          {firebaseUser ? (
            <button
              type="button"
              onClick={() => go({ page: 'account', section: 'overview' })}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-3.5 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors cursor-pointer"
            >
              <UserIcon className="w-4 h-4" />
              <span>{t(language, 'navAccount')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go({ page: 'login' })}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors cursor-pointer"
            >
              {t(language, 'navSignIn')}
            </button>
          )}
        </div>

        {/* Mobile Triggers */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => go({ page: 'search' })}
            aria-label="Search"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => go({ page: 'cart' })}
            aria-label={t(language, 'navCart')}
            className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
          >
            <ShoppingCart className="w-4 h-4" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center px-1 tabular-nums">
                {itemCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091021] px-4 py-4 space-y-3">
          <div className="grid gap-1">
            {[
              { label: t(language, 'navShop'), action: () => go({ page: 'shop' }) },
              { label: t(language, 'navCategories'), action: () => go({ page: 'categories' }) },
              { label: t(language, 'navProducts'), action: () => go({ page: 'products' }) },
              { label: t(language, 'navServices'), action: () => go({ page: 'services' }) },
              { label: t(language, 'navDeals'), action: () => go({ page: 'deals' }) },
              { label: t(language, 'navDeposit'), action: () => go({ page: 'deposit' }) },
              { label: t(language, 'navTrack'), action: () => go({ page: 'track-order' }) },
              { label: t(language, 'contact'), action: () => go({ page: 'contact' }) },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {theme === 'dark' ? t(language, 'themeLight') : t(language, 'themeDark')}
            </button>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value === 'bn' ? 'bn' : 'en')}
              aria-label={t(language, 'languageLabel')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              <option value="en" className="text-slate-900">English</option>
              <option value="bn" className="text-slate-900">বাংলা</option>
            </select>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              aria-label={t(language, 'currencyLabel')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c} className="text-slate-900">{c}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => go(firebaseUser ? { page: 'account', section: 'overview' } : { page: 'login' })}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            {firebaseUser ? t(language, 'navAccount') : t(language, 'navSignIn')}
          </button>
        </div>
      )}
    </header>
  );
}
