import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { convertFromBdt, formatMoney } from '../lib/currency.ts';
import { createOrder, fetchServiceById } from '../lib/firestoreApi.ts';
import type { PaymentMethod, ServiceRecord } from '../types/marketplace.ts';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; note: string }> = [
  { id: 'bkash_sandbox', label: 'bKash (Sandbox Test)', note: 'Simulated test authorization — no real charge' },
  { id: 'nagad_sandbox', label: 'Nagad (Sandbox Test)', note: 'Simulated test authorization — no real charge' },
  { id: 'rocket_sandbox', label: 'Rocket (Sandbox Test)', note: 'Simulated test authorization — no real charge' },
  { id: 'card_sandbox', label: 'Debit / Credit Card (Sandbox)', note: 'Simulated card flow — never stores card data' },
  { id: 'stripe_sandbox', label: 'Stripe Global (Sandbox)', note: 'Test gateway mode — no merchant account linked' },
  { id: 'pay_on_completion', label: 'Pay on Completion', note: 'Confirm booking now, settle directly after service' },
];

export function BookingPage({
  serviceId,
  packageIndex = 0,
}: {
  serviceId: string;
  packageIndex?: number;
}) {
  const { firebaseUser, profile, currency, settings, services, navigate, showToast } = useApp();
  const [service, setService] = useState<ServiceRecord | null>(
    () => services.find((s) => s.id === serviceId) ?? null,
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
    fetchServiceById(serviceId)
      .then(setService)
      .finally(() => setLoading(false));
  }, [service, serviceId]);

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-2xl font-bold text-white">Sign in to complete booking</h1>
        <p className="text-sm text-slate-400">
          Your order history, invoice details, and order chat stay privately tied to your verified account.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'login' })}
          className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16">
        <div className="h-80 rounded-2xl border border-slate-800 bg-[#0b1327] animate-pulse" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Service unavailable</h1>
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
  const commissionPercent = settings?.commissionPercent ?? 10;
  const displayAmount = convertFromBdt(selectedPkg.priceBdt, currency);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!bookingDate) {
      setError('Please select a preferred booking date.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await createOrder({
        customerId: firebaseUser.uid,
        customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        service,
        packageName: selectedPkg.name,
        priceBdt: selectedPkg.priceBdt,
        commissionPercent,
        currency,
        displayAmount,
        bookingDate,
        deliveryEstimate: `${selectedPkg.deliveryDays} days from confirmation`,
        customerNotes,
        deviceInfo,
        serviceAddress,
        contactPhone,
        paymentMethod,
      });
      showToast(`Order ${result.orderNumber} placed in sandbox mode.`);
      navigate({ page: 'track-order', orderNumber: result.orderNumber });
    } catch {
      setError('Could not place your booking. Please verify your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <button
        type="button"
        onClick={() => navigate({ page: 'service-detail', serviceId: service.id })}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to service
      </button>

      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white">Booking &amp; Sandbox Checkout</h1>
        <p className="text-sm text-slate-400">
          {service.titleEn} · Package: <span className="text-white">{selectedPkg.name}</span>
        </p>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 flex items-start gap-3 text-xs text-amber-200">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
        <p>
          <strong>Sandbox Test Mode:</strong> Payment gateways (bKash, Nagad, Cards, Stripe) are
          not connected to live merchant accounts yet. Submitting this booking creates a real order
          record with <code>paymentMode: sandbox</code> and processes zero real money.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0b1327] p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Preferred Date *</span>
              <input
                required
                type="date"
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Contact Phone *</span>
              <input
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+880 1XXX-XXXXXX"
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-300 font-medium">
              Device Model or Social Channel URL
            </span>
            <input
              value={deviceInfo}
              onChange={(e) => setDeviceInfo(e.target.value)}
              placeholder={
                service.categoryId === 'social-media'
                  ? 'e.g., Facebook page or YouTube handle'
                  : 'e.g., Samsung S24 Ultra / iPhone 15 Pro'
              }
              className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          {service.serviceMode !== 'remote' && (
            <label className="block space-y-1.5 text-sm">
              <span className="text-slate-300 font-medium">Service / Pickup Address</span>
              <input
                value={serviceAddress}
                onChange={(e) => setServiceAddress(e.target.value)}
                placeholder="Street, area, city, country"
                className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
          )}

          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-300 font-medium">Notes / Issue Summary</span>
            <textarea
              rows={3}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Share symptoms, backup preferences, or campaign goals..."
              className="w-full rounded-lg border border-slate-800 bg-[#070d1d] px-3.5 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <h2 className="text-sm font-semibold text-white">Payment Method (Sandbox)</h2>
            <div className="space-y-2">
              {PAYMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-cyan-400 bg-blue-950/40'
                      : 'border-slate-800 bg-[#070d1d] hover:border-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1 accent-blue-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-white">{opt.label}</p>
                    <p className="text-xs text-slate-400">{opt.note}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b1327] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-white">Order Summary</h2>
          <div className="space-y-2 text-sm border-b border-slate-800 pb-4">
            <div className="flex justify-between text-slate-300">
              <span>Service</span>
              <span className="text-right max-w-[200px] truncate">{service.titleEn}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Provider</span>
              <span>{service.providerName}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Package</span>
              <span>{selectedPkg.name}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Estimated Delivery</span>
              <span>{selectedPkg.deliveryDays} days</span>
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Subtotal ({currency})</span>
              <span className="font-mono tabular-nums">{formatMoney(selectedPkg.priceBdt, currency)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Base Ledger (BDT)</span>
              <span className="font-mono tabular-nums">৳{selectedPkg.priceBdt.toLocaleString()}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-baseline justify-between">
            <span className="font-semibold text-white">Total Due (Sandbox)</span>
            <span className="font-mono text-2xl font-bold text-cyan-300 tabular-nums">
              {formatMoney(selectedPkg.priceBdt, currency)}
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {submitting ? 'Confirming Booking...' : 'Confirm Sandbox Booking'}
          </button>
        </aside>
      </form>
    </div>
  );
}
