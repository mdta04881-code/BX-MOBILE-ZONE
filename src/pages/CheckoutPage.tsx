import React, { useState } from 'react';
import { Lock, ShieldCheck, Tag } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { createMarketplaceOrder, validateCouponCode } from '../lib/firestoreApi.ts';
import { formatMoney } from '../lib/currency.ts';
import { t } from '../lib/i18n.ts';
import type { PaymentMethod } from '../types/marketplace.ts';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; note: string }> = [
  { id: 'bkash_sandbox', label: 'bKash (Sandbox)', note: 'Test wallet flow — live merchant keys not connected' },
  { id: 'nagad_sandbox', label: 'Nagad (Sandbox)', note: 'Test wallet flow — live merchant keys not connected' },
  { id: 'rocket_sandbox', label: 'Rocket (Sandbox)', note: 'Test wallet flow — live merchant keys not connected' },
  { id: 'card_sandbox', label: 'International Card (Sandbox)', note: 'No card number collected or stored' },
  { id: 'stripe_sandbox', label: 'Stripe (Sandbox)', note: 'Test mode architecture ready for webhook keys' },
  { id: 'pay_on_completion', label: 'Pay on Completion', note: 'Confirm order now, settle upon delivery/completion' },
];

export function CheckoutPage() {
  const { language, currency, settings, firebaseUser, profile, navigate, showToast } = useApp();
  const { items, subtotalBdt, clearCart } = useCart();
  const [contactPhone, setContactPhone] = useState(profile?.phone ?? '');
  const [serviceAddress, setServiceAddress] = useState('');
  const [deviceInfo, setDeviceInfo] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountBdt: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash_sandbox');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
          {t(language, 'cartEmpty')}
        </h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop' })}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
        >
          {t(language, 'heroPrimaryCta')}
        </button>
      </div>
    );
  }

  const hasPhysical = items.some((i) => i.itemType === 'physical');
  const discountBdt = appliedCoupon?.discountBdt ?? 0;
  const shippingBdt = hasPhysical ? Math.max(0, Math.round(settings?.shippingFlatBdt ?? 0)) : 0;
  const taxableBase = Math.max(0, subtotalBdt - discountBdt);
  const taxBdt = Math.round((taxableBase * Math.max(0, settings?.taxPercent ?? 0)) / 100);
  const totalBdt = taxableBase + shippingBdt + taxBdt;

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim()) return;
    const hit = await validateCouponCode(couponInput, subtotalBdt);
    if (!hit) {
      setAppliedCoupon(null);
      setCouponMsg(language === 'bn' ? 'অবৈধ বা মেয়াদোত্তীর্ণ কুপন কোড।' : 'Invalid, expired, or ineligible coupon code.');
      return;
    }
    setAppliedCoupon({ code: hit.coupon.code, discountBdt: hit.discountBdt });
    setCouponMsg(`Applied ${hit.coupon.code}: −${formatMoney(hit.discountBdt, currency, settings)}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!firebaseUser) {
      navigate({ page: 'login' });
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await createMarketplaceOrder({
        customerId: firebaseUser.uid,
        customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        customerEmail: firebaseUser.email ?? '',
        items,
        couponCode: appliedCoupon?.code,
        currency,
        settings,
        bookingDate: new Date().toISOString().slice(0, 10),
        deliveryEstimate: hasPhysical ? 'Shipping confirmed after approval' : 'Digital fulfillment after confirmation',
        customerNotes,
        deviceInfo,
        serviceAddress,
        contactPhone,
        paymentMethod,
      });
      clearCart();
      showToast(language === 'bn' ? 'অর্ডার সফলভাবে সম্পন্ন হয়েছে!' : 'Order placed in Sandbox Mode!');
      navigate({ page: 'order-confirmation', orderNumber: created.orderNumber });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
          {t(language, 'sandboxBadge')}
        </p>
        <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white mt-1">
          {t(language, 'checkoutTitle')}
        </h1>
      </div>

      {!firebaseUser && (
        <div className="liquid-glass rounded-xl p-4 flex items-center justify-between gap-4 border-amber-500/40">
          <p className="text-sm text-slate-700 dark:text-slate-200">
            {language === 'bn' ? 'অর্ডার সম্পন্ন করতে অনুগ্রহ করে সাইন ইন করুন।' : 'Please sign in to place your order.'}
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            {t(language, 'navSignIn')}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-5">
          <div className="liquid-glass rounded-xl p-5 space-y-4">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              {language === 'bn' ? 'যোগাযোগ ও ডেলিভারি তথ্য' : 'Contact & Delivery Details'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'bn' ? 'ফোন নম্বর (আন্তর্জাতিক ফরম্যাট)' : 'Phone (International format) *'}
                </label>
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+880 1XXX-XXXXXX"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'bn' ? 'ডিভাইস / মডেল / অ্যাকাউন্ট আইডি' : 'Device / Model / Tool Account ID'}
                </label>
                <input
                  type="text"
                  value={deviceInfo}
                  onChange={(e) => setDeviceInfo(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {language === 'bn' ? 'ঠিকানা / ডিজিটাল ডেলিভারি নোট' : 'Shipping Address / Digital Delivery Note'}
              </label>
              <input
                type="text"
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="City, street or preferred contact email"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {language === 'bn' ? 'অতিরিক্ত নোট' : 'Order Notes'}
              </label>
              <textarea
                rows={3}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="liquid-glass rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                {language === 'bn' ? 'পেমেন্ট পদ্ধতি (স্যান্ডবক্স মোড)' : 'Payment Method (Sandbox Mode)'}
              </h2>
              <Lock className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No card numbers, CVVs, or real charges are collected. Live merchant keys can be connected later.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                    paymentMethod === opt.id
                      ? 'border-blue-600 bg-blue-500/10'
                      : 'border-slate-200 dark:border-slate-700 hover:border-blue-400/60'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.note}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="liquid-glass rounded-xl p-5 space-y-4 sticky top-24">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              {language === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}
            </h2>
            <ul className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
              {items.map((item) => (
                <li key={item.key} className="py-2.5 flex justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white truncate">{item.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      ×{item.quantity} {item.variantLabel ? `· ${item.variantLabel}` : ''}
                    </div>
                  </div>
                  <span className="font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {formatMoney(item.unitPriceBdt * item.quantity, currency, settings)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponMsg && <p className="text-[11px] text-blue-600 dark:text-cyan-400">{couponMsg}</p>}
            </div>

            <div className="space-y-1.5 text-sm pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(subtotalBdt, currency, settings)}</span>
              </div>
              {discountBdt > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">−{formatMoney(discountBdt, currency, settings)}</span>
                </div>
              )}
              {shippingBdt > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Shipping</span>
                  <span className="tabular-nums">{formatMoney(shippingBdt, currency, settings)}</span>
                </div>
              )}
              {taxBdt > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Tax ({settings?.taxPercent}%)</span>
                  <span className="tabular-nums">{formatMoney(taxBdt, currency, settings)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex justify-between text-base font-bold text-slate-900 dark:text-white">
                <span>{language === 'bn' ? 'মোট' : 'Total'}</span>
                <span className="tabular-nums">{formatMoney(totalBdt, currency, settings)}</span>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting || !firebaseUser}
              className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-4 py-3 text-sm font-semibold text-white cursor-pointer"
            >
              {submitting ? (language === 'bn' ? 'প্রক্রিয়াকরণ...' : 'Placing order...') : t(language, 'placeOrderBtn')}
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Prices, coupons, and stock are re-verified from Firestore before order creation.</span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
