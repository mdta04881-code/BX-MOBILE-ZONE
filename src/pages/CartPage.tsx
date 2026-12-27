import React from 'react';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { formatMoney } from '../lib/currency.ts';
import { t } from '../lib/i18n.ts';

export function CartPage() {
  const { language, currency, settings, navigate } = useApp();
  const { items, subtotalBdt, updateQty, removeFromCart, clearCart } = useCart();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
          {t(language, 'cartTitle')}
        </h1>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
          >
            {language === 'bn' ? 'কার্ট খালি করুন' : 'Clear cart'}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="liquid-glass rounded-2xl p-12 text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-base font-medium text-slate-700 dark:text-slate-300">
            {t(language, 'cartEmpty')}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate({ page: 'categories' })}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {t(language, 'viewAllCategories')}
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop' })}
              className="rounded-lg bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              {t(language, 'heroPrimaryCta')}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            {items.map((item) => (
              <div key={item.key} className="liquid-glass rounded-xl p-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 shrink-0">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-blue-600 dark:text-cyan-400 uppercase">
                      {item.itemType.slice(0, 3)}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                    {item.itemType}
                    {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                  </p>
                  <div className="text-sm font-semibold text-blue-600 dark:text-cyan-400 mt-1 tabular-nums">
                    {formatMoney(item.unitPriceBdt * item.quantity, currency, settings)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => updateQty(item.key, item.quantity - 1)}
                      className="px-2.5 py-1 text-sm font-semibold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="px-2.5 py-1 text-xs font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.key, item.quantity + 1)}
                      className="px-2.5 py-1 text-sm font-semibold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.key)}
                    aria-label="Remove item"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="liquid-glass rounded-xl p-5 space-y-4 sticky top-24">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                {language === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}
              </h2>
              <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300">
                <span>{language === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</span>
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(subtotalBdt, currency, settings)}
                </span>
              </div>
              <div className="text-xs text-emerald-700 dark:text-emerald-400">
                {language === 'bn'
                  ? 'পেমেন্ট স্যান্ডবক্স / টেস্ট মোডে চলে। চূড়ান্ত মূল্য চেকআউটে যাচাই করা হবে।'
                  : 'Sandbox Mode — final pricing and stock are re-verified at checkout.'}
              </div>
              <button
                type="button"
                onClick={() => navigate({ page: 'checkout' })}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-3 text-sm font-semibold text-white cursor-pointer"
              >
                <span>{language === 'bn' ? 'চেকআউটে যান' : 'Proceed to Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
