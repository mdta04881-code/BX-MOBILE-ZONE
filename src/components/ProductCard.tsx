import React from 'react';
import { Package, ShoppingCart } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { formatMoney } from '../lib/currency.ts';
import { findCategoryInTree, getCategoryDisplayName } from '../lib/catalogTree.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import type { ProductRecord } from '../types/marketplace.ts';

export function ProductCard({ product }: { product: ProductRecord }) {
  const { language, currency, categories, navigate, showToast } = useApp();
  const { addToCart } = useCart();

  const title = language === 'bn' && product.titleBn ? product.titleBn : product.titleEn;
  const catName = getCategoryDisplayName(categories, product.categoryId, language);
  const treeCat = findCategoryInTree(product.categoryId);
  const primaryImage = product.imageUrls?.[0];
  const discounted =
    product.discountPercent && product.discountPercent > 0
      ? Math.round(product.priceBdt * (1 - product.discountPercent / 100))
      : product.priceBdt;

  const availabilityLabel =
    product.availability === 'in_stock'
      ? language === 'bn' ? 'স্টকে আছে' : 'In Stock'
      : product.availability === 'out_of_stock'
        ? language === 'bn' ? 'স্টক শেষ' : 'Out of Stock'
        : product.availability === 'preorder'
          ? language === 'bn' ? 'প্রি-অর্ডার' : 'Preorder'
          : language === 'bn' ? 'চাহিদা অনুযায়ী' : 'On Demand';

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (product.availability === 'out_of_stock') return;
    addToCart({
      key: `prod:${product.id}:default`,
      itemId: product.id,
      itemType: product.itemType,
      title: product.titleEn,
      categoryId: product.categoryId,
      unitPriceBdt: discounted,
      quantity: 1,
      imageUrl: primaryImage,
      providerId: product.providerId || 'bx_official',
      providerName: product.providerName || 'BX MOBILE ZONE',
    });
    showToast(language === 'bn' ? 'কার্টে যোগ করা হয়েছে।' : 'Added to cart.');
  };

  return (
    <article
      onClick={() => navigate({ page: 'product-detail', productId: product.id })}
      className="group liquid-glass rounded-xl overflow-hidden flex flex-col cursor-pointer transition-all hover:border-blue-500/50 hover:-translate-y-0.5"
    >
      <div className="relative h-44 overflow-hidden bg-slate-100 dark:bg-slate-900">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${treeCat?.gradientClass ?? 'from-blue-600/20 to-cyan-500/20'}`}>
            <CategoryIcon name={treeCat?.icon} className="w-10 h-10 text-blue-600/80 dark:text-cyan-400/80" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent" />
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-white">
          <span className="truncate">{catName}</span>
          <span className="capitalize">{product.itemType}</span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1">
          <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-cyan-400 transition-colors">
            {title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{product.brand || product.providerName || 'BX MOBILE ZONE'}</span>
          </p>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-200/80 dark:border-slate-800/80 flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{availabilityLabel}</div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display font-bold text-lg text-slate-900 dark:text-white tabular-nums">
                {formatMoney(discounted, currency)}
              </span>
              {product.discountPercent && product.discountPercent > 0 ? (
                <span className="text-xs line-through text-slate-400 tabular-nums">
                  {formatMoney(product.priceBdt, currency)}
                </span>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={product.availability === 'out_of_stock'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'যোগ' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
