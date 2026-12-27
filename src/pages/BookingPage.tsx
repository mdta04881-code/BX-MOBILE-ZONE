import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatMoney } from '../lib/currency.ts';
import { createMarketplaceOrder, fetchServiceByIdOrSlug } from '../lib/firestoreApi.ts';
import type { PaymentMethod, ServiceRecord } from '../types/marketplace.ts';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; note: string }> = [
  { id: 'bkash_sandbox', label: 'bKash (Sandbox Test)', note: 'Simulated test authorization — no real charge' },
  { id: 'nagad_sandbox', label: 'Nagad (Sandbox Test)', note: 'Simulated test authorization — no real charge' },
  { id: 'rocket_sandbox', label: 'Rocket (Sandbox Test)', note: 'Simulated test authorization — no real charge' },
  { id: 'card_sandbox', label: 'Debit / Credit Card (Sandbox)', note: 'Never collects or stores card numbers' },
  { id: 'stripe_sandbox', label: 'Stripe Global (Sandbox)', note: 'Test gateway mode — no merchant account linked' },
  { id: 'pay_on_completion', label: 'Pay on Completion', note: 'Confirm booking now, settle directly after service' },
];

export function BookingPage({ serviceId, packageIndex = 0 }: { serviceId: string; packageIndex?: number }) {
  const { firebaseUser, profile, currency, settings, services, navigate, showToast } = useApp();
  const [service, setService] = useState<ServiceRecord | null>(
    () => services.find((s) => s.id === serviceId || s.slug === serviceId) ?? null,
  );
  const [loading, setLoading] = useState(!service);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [contactPhone, setContactPhone] = useState(profile?.phone ?? '+880 ');
  const [deviceInfo, setDeviceInfo] = useState('');
  const [serviceAddress, setServiceAddress] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash_sandbox');

  useEffect(() => {
    if (service) return;
    setLoading(true);
    fetchServiceByIdOrSlug(serviceId)
      .then(setService)
      .finally(() => setLoading(false));
  }, [service, serviceId]);

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="liquid-glass rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Sign in to complete booking
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your order history and support messages stay privately tied to your account.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
          >
            Sign In / Register
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="h-80 rounded-2xl liquid-glass animate-pulse" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Service unavailable</h1>
        <button
          type="button"
          onClick={() => navigate({ page: 'services' })}
          className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer"
        >
          Browse services
        </button>
      </div>
    );
  }

  const pkgs =
    service.packages && service.packages.length > 0
      ? service.packages
      : [
          {
            name: 'Standard',
            priceBdt: service.basePriceBdt,
            deliveryDays: service.deliveryDays,
            summary: service.descriptionEn.slice(0, 100),
          },
        ];
  const selectedPkg = pkgs[Math.min(packageIndex, pkgs.length - 1)];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const result = await createMarketplaceOrder({
        customerId: firebaseUser.uid,
        customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        customerEmail: firebaseUser.email ?? '',
        items: [
          {
            key: `svc:${service.id}:${selectedPkg.name}`,
            itemId: service.id,
            itemType: 'service',
            title: service.titleEn,
            categoryId: service.categoryId,
            variantLabel: selectedPkg.name,
            unitPriceBdt: selectedPkg.priceBdt,
            quantity: 1,
            imageUrl: service.imageUrl,
          },
        ],
        currency,
        settings,
        bookingDate,
        deliveryEstimate: service.durationLabel || `${selectedPkg.deliveryDays} days from confirmation`,
        customerNotes,
        deviceInfo,
        serviceAddress,
        contactPhone,
        paymentMethod,
      });
      showToast(`Order ${result.orderNumber} placed in sandbox mode.`);
      navigate({ page: 'order-confirmation', orderNumber: result.orderNumber });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <button
        type="button"
        onClick={() => navigate({ page: 'service-detail', slug: service.slug || service.id })}
        className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to service
      </button>

      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          Booking &amp; Sandbox Checkout
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {service.titleEn} · Option: <span className="text-slate-900 dark:text-white font-medium">{selectedPkg.name}</span>
        </p>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <p>
          <strong>Sandbox Test Mode:</strong> Live merchant credentials are not connected yet. Submitting creates a real order record in test mode with zero real charges.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 liquid-glass rounded-2xl p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Preferred Date *</span>
              <input
                required
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-slate-900 dark:text-white"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Contact Phone *</span>
              <input
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-700 dark:text-slate-300 font-medium">Device Model / Account Reference</span>
            <input
              value={deviceInfo}
              onChange={(e) => setDeviceInfo(e.target.value)}
              placeholder="e.g., Samsung S24 Ultra, tool username, or channel URL"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-slate-900 dark:text-white"
            />
          </label>

          {service.serviceMode !== 'remote' && (
            <label className="block space-y-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Service Address</span>
              <input
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="Street, city, country"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-slate-900 dark:text-white"
              />
            </label>
          )}

          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-700 dark:text-slate-300 font-medium">Notes / Requirements</span>
            <textarea
              rows={3}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-slate-900 dark:text-white"
            />
          </label>

          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Payment Method (Sandbox)</h2>
            <div className="space-y-2">
              {PAYMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-blue-600 bg-blue-500/10'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1 accent-blue-600"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{opt.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{opt.note}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 liquid-glass rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Order Summary</h2>
          <div className="space-y-2 text-sm border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Service</span>
              <span className="text-right max-w-[200px] truncate">{service.titleEn}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Option</span>
              <span>{selectedPkg.name}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Delivery</span>
              <span>{service.durationLabel || `${selectedPkg.deliveryDays} days`}</span>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="font-semibold text-slate-900 dark:text-white">Total (Sandbox)</span>
            <span className="font-mono text-2xl font-bold text-blue-600 dark:text-cyan-300 tabular-nums">
              {formatMoney(selectedPkg.priceBdt, currency, settings)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
          >
            {submitting ? 'Confirming...' : 'Confirm Sandbox Booking'}
          </button>
        </aside>
      </form>
    </div>
  );
}
