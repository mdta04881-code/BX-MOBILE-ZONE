import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, ShoppingCart, ShieldCheck, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import {
  addToWishlist,
  computeEffectiveProductPrice,
  fetchItemReviews,
  fetchProductByIdOrSlug,
  fetchUserWishlist,
  removeFromWishlist,
} from '../lib/firestoreApi.ts';
import { findCategoryInTree, getCategoryDisplayName } from '../lib/catalogTree.ts';
import { formatMoney } from '../lib/currency.ts';
import { t } from '../lib/i18n.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import type { ProductRecord, ReviewRecord } from '../types/marketplace.ts';

export function ProductDetailPage({ productSlug }: { productSlug: string }) {
  const { language, currency, categories, products, settings, firebaseUser, navigate, showToast } = useApp();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedRentalIdx, setSelectedRentalIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchProductByIdOrSlug(productSlug)
      .then(async (res) => {
        if (!mounted) return;
        setProduct(res);
        setActiveImage(0);
        setSelectedVariantIdx(0);
        setSelectedRentalIdx(0);
        if (res) {
          const revs = await fetchItemReviews(res.id);
          if (mounted) setReviews(revs);
          try {
            const raw = localStorage.getItem('bx_recent_products');
            const prev: string[] = raw ? JSON.parse(raw) : [];
            const next = [res.id, ...prev.filter((id) => id !== res.id)].slice(0, 8);
            localStorage.setItem('bx_recent_products', JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [productSlug]);

  useEffect(() => {
    if (!firebaseUser || !product) {
      setSavedDocId(null);
      return;
    }
    fetchUserWishlist(firebaseUser.uid).then((list) => {
      const hit = list.find((w) => w.itemType === 'product' && w.itemId === product.id);
      setSavedDocId(hit ? hit.id : null);
    });
  }, [firebaseUser, product]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="liquid-glass rounded-2xl h-96 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          {language === 'bn' ? 'পণ্যটি পাওয়া যায়নি' : 'Listing not found'}
        </h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t(language, 'backToServices')}
        </button>
      </div>
    );
  }

  const title = language === 'bn' && product.titleBn ? product.titleBn : product.titleEn;
  const description = language === 'bn' && product.descriptionBn ? product.descriptionBn : product.descriptionEn;
  const images = product.imageUrls ?? [];
  const treeCat = findCategoryInTree(product.categoryId);
  const activeVariant = product.variants?.[selectedVariantIdx];
  const activeRental = product.rentalDurations?.[selectedRentalIdx];
  const variantLabel = activeRental
    ? `${activeRental.label} (${activeRental.hours}h)`
    : activeVariant
      ? activeVariant.label
      : undefined;
  const { unitPriceBdt } = computeEffectiveProductPrice(product, variantLabel);
  const related = products.filter((p) => p.id !== product.id && p.categoryId === product.categoryId).slice(0, 4);

  const handleAdd = (goCheckout: boolean) => {
    if (product.availability === 'out_of_stock') return;
    addToCart({
      key: `prod:${product.id}:${variantLabel || 'default'}`,
      itemId: product.id,
      itemType: product.itemType,
      title: product.titleEn,
      categoryId: product.categoryId,
      variantLabel,
      unitPriceBdt,
      quantity: qty,
      imageUrl: images[0],
    });
    showToast(language === 'bn' ? 'কার্টে যোগ হয়েছে।' : 'Added to cart.');
    if (goCheckout) navigate({ page: 'checkout' });
  };

  const toggleWishlist = async () => {
    if (!firebaseUser) {
      navigate({ page: 'login' });
      return;
    }
    if (savedDocId) {
      await removeFromWishlist(firebaseUser.uid, savedDocId);
      setSavedDocId(null);
      showToast(language === 'bn' ? 'উইশলিস্ট থেকে সরানো হয়েছে।' : 'Removed from wishlist.');
    } else {
      await addToWishlist(firebaseUser.uid, {
        itemId: product.id,
        itemType: 'product',
        title: product.titleEn,
        priceBdt: unitPriceBdt,
        imageUrl: images[0],
      });
      setSavedDocId(`product_${product.id}`);
      showToast(language === 'bn' ? 'উইশলিস্টে সংরক্ষিত হয়েছে।' : 'Saved to wishlist.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <button
        type="button"
        onClick={() => navigate({ page: 'category-detail', slug: product.categoryId })}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{getCategoryDisplayName(categories, product.categoryId, language)}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-3">
          <div className="liquid-glass rounded-2xl overflow-hidden aspect-[4/3] flex items-center justify-center bg-slate-100 dark:bg-slate-900">
            {images[activeImage] ? (
              <img src={images[activeImage]} alt={title} className="w-full h-full object-cover" />
            ) : (
              <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${treeCat?.gradientClass ?? 'from-blue-600/20 to-cyan-500/20'}`}>
                <CategoryIcon name={treeCat?.icon} className="w-16 h-16 text-blue-600/70 dark:text-cyan-400/70" />
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`rounded-lg overflow-hidden aspect-square border-2 cursor-pointer ${
                    idx === activeImage ? 'border-blue-600 dark:border-cyan-400' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt={`${title} ${idx + 1}`} loading="lazy" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="capitalize">{product.itemType}</span>
              {product.brand && <span>· {product.brand}</span>}
              {product.sku && <span className="font-mono">· SKU {product.sku}</span>}
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white leading-tight">
              {title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              BX MOBILE ZONE {product.subcategoryName ? `· ${product.subcategoryName}` : ''}
            </p>
          </div>

          <div className="liquid-glass rounded-xl p-5 space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{language === 'bn' ? 'মূল্য' : 'Price'}</div>
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-bold text-3xl text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(unitPriceBdt, currency, settings)}
                  </span>
                  {!activeRental && !activeVariant && unitPriceBdt < product.priceBdt && (
                    <span className="text-sm line-through text-slate-400 tabular-nums">
                      {formatMoney(product.priceBdt, currency, settings)}
                    </span>
                  )}
                </div>
              </div>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {product.availability === 'in_stock'
                  ? `${t(language, 'inStock')}${typeof product.stock === 'number' ? ` (${product.stock})` : ''}`
                  : product.availability === 'out_of_stock'
                    ? t(language, 'outOfStock')
                    : product.availability === 'preorder'
                      ? t(language, 'preorder')
                      : t(language, 'onDemand')}
              </span>
            </div>

            {product.rentalDurations && product.rentalDurations.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t(language, 'rentalDuration')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {product.rentalDurations.map((opt, idx) => (
                    <button
                      key={`${opt.label}-${opt.hours}`}
                      type="button"
                      onClick={() => setSelectedRentalIdx(idx)}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        idx === selectedRentalIdx
                          ? 'border-blue-600 bg-blue-500/10 text-blue-700 dark:text-cyan-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div>{opt.label}</div>
                      <div className="tabular-nums opacity-80">{formatMoney(opt.priceBdt, currency, settings)}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t(language, 'variantOption')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => (
                    <button
                      key={v.label}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                        idx === selectedVariantIdx
                          ? 'border-blue-600 bg-blue-500/10 text-blue-700 dark:text-cyan-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {v.label} · {formatMoney(v.priceBdt, currency, settings)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <div className="inline-flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  −
                </button>
                <span className="px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(99, q + 1))}
                  className="px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleAdd(false)}
                disabled={product.availability === 'out_of_stock'}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                {t(language, 'addToCart')}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAdd(true)}
                disabled={product.availability === 'out_of_stock'}
                className="flex-1 rounded-lg border border-blue-600/40 bg-blue-500/10 hover:bg-blue-600 hover:text-white disabled:opacity-40 px-4 py-2.5 text-sm font-semibold text-blue-700 dark:text-cyan-300 transition-colors cursor-pointer"
              >
                {t(language, 'buyNow')}
              </button>
              <button
                type="button"
                onClick={toggleWishlist}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:border-rose-500/50 cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${savedDocId ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span className="hidden sm:inline">{savedDocId ? t(language, 'removeFromWishlist') : t(language, 'addToWishlist')}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>{language === 'bn' ? 'ডেলিভারি সময়:' : 'Estimated delivery:'} {product.deliveryEstimate || 'Confirmed after order'}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
                <span>{language === 'bn' ? 'স্যান্ডবক্স চেকআউট — আসল চার্জ কাটা হয় না।' : 'Sandbox Mode checkout — no live charges processed.'}</span>
              </div>
            </div>
          </div>

          <div className="liquid-glass rounded-xl p-5 space-y-2">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              {language === 'bn' ? 'বিস্তারিত বিবরণ' : 'Description'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {description}
            </p>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
          Customer Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No verified reviews submitted yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((rev) => (
              <div key={rev.id} className="liquid-glass rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{rev.customerName}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-500 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    {rev.rating}.0
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Related Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
