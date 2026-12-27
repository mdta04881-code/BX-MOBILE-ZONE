import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Heart, ShieldCheck, ShoppingCart, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { findCategoryInTree, getCategoryDisplayName } from '../lib/catalogTree.ts';
import { formatMoney } from '../lib/currency.ts';
import {
  addToWishlist,
  fetchServiceById,
  fetchServiceReviews,
  fetchUserWishlist,
  removeFromWishlist,
} from '../lib/firestoreApi.ts';
import { t } from '../lib/i18n.ts';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import type { ReviewRecord, ServiceRecord } from '../types/marketplace.ts';

export function ServiceDetailPage({ serviceId }: { serviceId: string }) {
  const { language, currency, categories, navigate, services, firebaseUser, showToast } = useApp();
  const { addToCart } = useCart();
  const [service, setService] = useState<ServiceRecord | null>(
    () => services.find((s) => s.id === serviceId) ?? null,
  );
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(!service);
  const [selectedPkgIdx, setSelectedPkgIdx] = useState(0);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchServiceById(serviceId), fetchServiceReviews(serviceId)])
      .then(([svc, revs]) => {
        if (!active) return;
        setService(svc);
        setReviews(revs);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId]);

  useEffect(() => {
    if (!firebaseUser || !service) {
      setSavedDocId(null);
      return;
    }
    fetchUserWishlist(firebaseUser.uid).then((list) => {
      const hit = list.find((w) => w.itemType === 'service' && w.itemId === service.id);
      setSavedDocId(hit ? hit.id : null);
    });
  }, [firebaseUser, service]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-96 rounded-2xl liquid-glass animate-pulse" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Service not found</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'services' })}
          className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer"
        >
          {t(language, 'backToServices')}
        </button>
      </div>
    );
  }

  const treeCat = findCategoryInTree(service.categoryId);
  const title = language === 'bn' && service.titleBn ? service.titleBn : service.titleEn;
  const description = language === 'bn' && service.descriptionBn ? service.descriptionBn : service.descriptionEn;
  const pkgs =
    service.packages && service.packages.length > 0
      ? service.packages
      : [
          {
            name: 'Standard',
            priceBdt: service.basePriceBdt,
            deliveryDays: service.deliveryDays,
            summary: description.slice(0, 120),
          },
        ];
  const selectedPkg = pkgs[Math.min(selectedPkgIdx, pkgs.length - 1)];

  const handleAddToCart = () => {
    addToCart({
      key: `svc:${service.id}:${selectedPkg.name}`,
      itemId: service.id,
      itemType: 'service',
      title: service.titleEn,
      categoryId: service.categoryId,
      variantLabel: selectedPkg.name,
      unitPriceBdt: selectedPkg.priceBdt,
      quantity: 1,
      imageUrl: service.imageUrl,
      providerId: service.providerId,
      providerName: service.providerName,
    });
    showToast(language === 'bn' ? 'সার্ভিস কার্টে যোগ হয়েছে।' : 'Service added to cart.');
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
        itemId: service.id,
        itemType: 'service',
        title: service.titleEn,
        priceBdt: selectedPkg.priceBdt,
        imageUrl: service.imageUrl,
      });
      setSavedDocId(`service_${service.id}`);
      showToast(language === 'bn' ? 'উইশলিস্টে সংরক্ষিত হয়েছে।' : 'Saved to wishlist.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'services', category: service.categoryId })}
        className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {t(language, 'backToServices')}
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-[16/10] rounded-2xl overflow-hidden liquid-glass flex items-center justify-center">
            {service.imageUrl ? (
              <img src={service.imageUrl} alt={title} className="w-full h-full object-cover" />
            ) : (
              <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${treeCat?.gradientClass ?? 'from-blue-600/20 to-cyan-500/20'}`}>
                <CategoryIcon name={treeCat?.icon} className="w-16 h-16 text-blue-600/70 dark:text-cyan-400/70" />
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span className="text-blue-600 dark:text-cyan-400 font-medium">
                {getCategoryDisplayName(categories, service.categoryId, language)}
              </span>
              {' · '}
              {service.subcategory}
            </p>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">{description}</p>
          </div>

          <div className="liquid-glass rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Provider</p>
              <button
                type="button"
                onClick={() => navigate({ page: 'provider-profile', providerId: service.providerId })}
                className="font-display text-lg font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
              >
                {service.providerName}
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400">{service.country || 'Global'}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'provider-profile', providerId: service.providerId })}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              View Profile
            </button>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Customer Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No verified reviews submitted yet.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="liquid-glass rounded-xl p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">{rev.customerName}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-amber-500 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-24 liquid-glass rounded-2xl p-6 space-y-5">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Select Package</h2>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
              {pkgs.map((pkg, idx) => (
                <button
                  key={pkg.name}
                  type="button"
                  onClick={() => setSelectedPkgIdx(idx)}
                  className={`py-2 px-2 rounded-md text-xs font-medium whitespace-nowrap truncate cursor-pointer transition-colors ${
                    selectedPkgIdx === idx
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {pkg.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{selectedPkg.name}</h3>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(selectedPkg.priceBdt, currency)}
              </p>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{selectedPkg.summary}</p>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                {selectedPkg.deliveryDays} {t(language, 'deliveryDays')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                {service.serviceMode}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'booking', serviceId: service.id, packageIndex: selectedPkgIdx })}
              className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {t(language, 'bookNow')}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-blue-600/40 bg-blue-500/10 text-blue-700 dark:text-cyan-300 text-xs font-semibold cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                {t(language, 'addToCart')}
              </button>
              <button
                type="button"
                onClick={toggleWishlist}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
              >
                <Heart className={`w-4 h-4 ${savedDocId ? 'fill-rose-500 text-rose-500' : ''}`} />
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800/80">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <p>
              Checkout runs in <strong className="text-slate-800 dark:text-slate-200">Sandbox Mode</strong>.
              Only authorized, policy-compliant requests are permitted.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
