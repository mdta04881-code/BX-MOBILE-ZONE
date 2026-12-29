import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  BD_PAYMENT_METHODS,
  BdPaymentCheckout,
  downloadDepositReceiptHtml,
  getPaymentMethodLabel,
  isMethodEnabled,
} from '../components/BdPaymentCheckout.tsx';
import { createWalletDeposit, fetchCustomerDeposits } from '../lib/firestoreApi.ts';
import { formatDateLocalized, formatMoney } from '../lib/currency.ts';
import type { DepositPaymentMethod, PaymentMethod, WalletDepositRecord } from '../types/marketplace.ts';

const PRESET_AMOUNTS = [500, 1000, 2000, 5000, 10000];

const STATUS_STYLE: Record<WalletDepositRecord['status'], string> = {
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  approved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  rejected: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export function DepositPage() {
  const { language, currency, settings, firebaseUser, profile, navigate, showToast } = useApp();

  const enabledDepositMethods = useMemo(
    () =>
      BD_PAYMENT_METHODS.filter(
        (m) => m.category !== 'offline' && isMethodEnabled(m.id, settings),
      ),
    [settings],
  );

  const [amountInput, setAmountInput] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash_sandbox');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<{
    depositNumber: string;
    paymentMethod: DepositPaymentMethod;
    amountBdt: number;
    senderNumber?: string;
    trxId?: string;
    date: string;
  } | null>(null);
  const [recentDeposits, setRecentDeposits] = useState<WalletDepositRecord[]>([]);

  // Ensure selected method stays valid if owner disables one in Settings
  const effectiveMethod: DepositPaymentMethod = (
    enabledDepositMethods.some((m) => m.id === paymentMethod)
      ? paymentMethod
      : enabledDepositMethods[0]?.id || 'bkash_sandbox'
  ) as DepositPaymentMethod;

  useEffect(() => {
    if (!firebaseUser) {
      setRecentDeposits([]);
      return;
    }
    fetchCustomerDeposits(firebaseUser.uid).then(setRecentDeposits);
  }, [firebaseUser]);

  const parsedAmount = Math.max(0, Math.round(Number(amountInput) || 0));
  const walletBalance = Math.max(0, Math.round(profile?.walletBalanceBdt ?? 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!firebaseUser) {
      navigate({ page: 'login' });
      return;
    }
    setError(null);
    if (parsedAmount < 10 || parsedAmount > 500000) {
      setError(
        language === 'bn'
          ? 'ডিপোজিটের পরিমাণ ৳১০ থেকে ৳৫০০,০০০ এর মধ্যে হতে হবে।'
          : 'Please enter a deposit amount between BDT 10 and BDT 500,000.',
      );
      return;
    }
    if (enabledDepositMethods.length === 0) {
      setError(
        language === 'bn'
          ? 'বর্তমানে কোনো অনলাইন ডিপোজিট মেথড চালু নেই।'
          : 'No online deposit payment methods are currently enabled.',
      );
      return;
    }

    const activeMeta = BD_PAYMENT_METHODS.find((m) => m.id === effectiveMethod);
    if (activeMeta && (activeMeta.category === 'mfs' || activeMeta.category === 'bank') && !trxId.trim()) {
      setError(
        language === 'bn'
          ? `${activeMeta.labelBn} এর জন্য Transaction ID (TrxID) / রেফারেন্স নম্বর দিন।`
          : `Please enter your ${activeMeta.label} Transaction ID (TrxID) or transfer reference.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createWalletDeposit({
        customerId: firebaseUser.uid,
        customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
        customerEmail: firebaseUser.email ?? '',
        method: effectiveMethod,
        amountBdt: parsedAmount,
        senderNumber: senderNumber.trim(),
        trxId: trxId.trim().toUpperCase(),
        customerNote: customerNote.trim(),
      });
      const receipt = {
        depositNumber: created.depositNumber,
        paymentMethod: effectiveMethod,
        amountBdt: created.amountBdt,
        senderNumber: senderNumber.trim(),
        trxId: trxId.trim().toUpperCase(),
        date: new Date().toISOString().slice(0, 10),
      };
      setLastCreated(receipt);
      setTrxId('');
      setCustomerNote('');
      setRecentDeposits(await fetchCustomerDeposits(firebaseUser.uid));
      showToast(
        language === 'bn'
          ? `ডিপোজিট রিকোয়েস্ট ${created.depositNumber} জমা হয়েছে!`
          : `Deposit request ${created.depositNumber} submitted for verification!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit deposit request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      {/* Header & Wallet Balance */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
            {language === 'bn' ? 'ওয়ালেট ও ফান্ড অ্যাড' : 'Wallet & Add Funds'}
          </p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
            {language === 'bn' ? 'ব্যালেন্স ডিপোজিট করুন' : 'Deposit Funds'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {language === 'bn'
              ? `বর্তমানে চালু ${enabledDepositMethods.length}টি পেমেন্ট মেথড (bKash, Nagad, Rocket, Upay, CellFin, Bank, SSLCommerz, Card, Stripe) দিয়ে নিরাপদে ডিপোজিট রিকোয়েস্ট পাঠান।`
              : `Add funds using any of the ${enabledDepositMethods.length} active payment methods. TrxID submissions are reviewed in the Admin Control Center before crediting your wallet balance.`}
          </p>
        </div>

        <div className="liquid-glass rounded-2xl px-5 py-3.5 min-w-[220px] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600/15 text-blue-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {language === 'bn' ? 'বর্তমান ওয়ালেট ব্যালেন্স' : 'Current Wallet Balance'}
            </p>
            <p className="font-display font-bold text-xl text-slate-900 dark:text-white tabular-nums">
              {firebaseUser ? formatMoney(walletBalance, currency, settings) : '—'}
            </p>
          </div>
        </div>
      </div>

      {!firebaseUser && (
        <div className="liquid-glass rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 border-amber-500/40">
          <p className="text-sm text-slate-700 dark:text-slate-200">
            {language === 'bn'
              ? 'ডিপোজিট রিকোয়েস্ট জমা দিতে এবং ওয়ালেট ব্যালেন্স দেখতে অনুগ্রহ করে সাইন ইন করুন।'
              : 'Please sign in to submit a deposit request and track your wallet balance.'}
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white shrink-0 cursor-pointer"
          >
            {language === 'bn' ? 'সাইন ইন করুন' : 'Sign In'}
          </button>
        </div>
      )}

      {/* Confirmation Banner */}
      {lastCreated && (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-sm text-slate-900 dark:text-white">
                {language === 'bn'
                  ? `ডিপোজিট রিকোয়েস্ট গৃহীত: ${lastCreated.depositNumber}`
                  : `Deposit Request Submitted: ${lastCreated.depositNumber}`}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {formatMoney(lastCreated.amountBdt, currency, settings)} via{' '}
                <strong>{getPaymentMethodLabel(lastCreated.paymentMethod)}</strong>
                {lastCreated.trxId ? ` · TrxID: ${lastCreated.trxId}` : ''} —{' '}
                {language === 'bn' ? 'যাচাইয়ের জন্য অপেক্ষমান' : 'Pending verification'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadDepositReceiptHtml({
                  ...lastCreated,
                  customerName: profile?.displayName || firebaseUser?.displayName || 'Customer',
                  status: 'pending',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {language === 'bn' ? 'HTML রিসিট' : 'Download Receipt'}
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'account', section: 'wallet' })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {language === 'bn' ? 'ওয়ালেট ইতিহাস' : 'View History'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Amount + All Working Payment Methods */}
        <div className="lg:col-span-8 space-y-5">
          {/* Amount Selector */}
          <div className="liquid-glass rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                {language === 'bn' ? '১. ডিপোজিটের পরিমাণ নির্বাচন করুন (BDT)' : '1. Enter Deposit Amount (BDT)'}
              </h2>
              <span className="text-[11px] text-slate-500">
                {language === 'bn' ? 'সর্বনিম্ন ৳১০ · সর্বোচ্চ ৳৫০০,০০০' : 'Min BDT 10 · Max BDT 500,000'}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_AMOUNTS.map((amt) => {
                const active = parsedAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountInput(String(amt))}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold font-mono transition cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                    }`}
                  >
                    ৳{amt.toLocaleString()}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'bn' ? 'কাস্টম পরিমাণ (টাকা) *' : 'Custom Amount (BDT) *'}
                </label>
                <input
                  type="number"
                  min={10}
                  max={500000}
                  step={1}
                  required
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-base font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {language === 'bn' ? 'নোট (ঐচ্ছিক)' : 'Reference Note (Optional)'}
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder={language === 'bn' ? 'যেমন: টুল রেন্টাল ফান্ড' : 'e.g. Tool rental balance'}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* All Running Payment Methods */}
          {enabledDepositMethods.length === 0 ? (
            <div className="liquid-glass rounded-xl p-6 text-sm text-amber-600 dark:text-amber-400">
              {language === 'bn'
                ? 'বর্তমানে কোনো অনলাইন পেমেন্ট মেথড চালু নেই। অনুগ্রহ করে পরে আবার চেষ্টা করুন।'
                : 'No online deposit payment methods are currently enabled in Store Settings.'}
            </div>
          ) : (
            <BdPaymentCheckout
              language={language}
              currency={currency}
              settings={settings}
              totalBdt={parsedAmount}
              selected={effectiveMethod}
              onSelect={setPaymentMethod}
              senderNumber={senderNumber}
              onSenderNumberChange={setSenderNumber}
              trxId={trxId}
              onTrxIdChange={setTrxId}
              excludeOffline
              titleOverride={
                language === 'bn'
                  ? '২. চালু পেমেন্ট মেথড নির্বাচন করুন'
                  : '2. Choose Active Payment Method'
              }
            />
          )}
        </div>

        {/* Right: Summary & Submit */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="liquid-glass rounded-xl p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              {language === 'bn' ? 'ডিপোজিট সারাংশ' : 'Deposit Summary'}
            </h2>
            <div className="space-y-2 text-sm border-t border-b border-slate-200 dark:border-slate-800 py-3">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">
                  {language === 'bn' ? 'পেমেন্ট মেথড' : 'Method'}
                </span>
                <span className="font-semibold text-right text-slate-900 dark:text-white">
                  {getPaymentMethodLabel(effectiveMethod)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400">
                  {language === 'bn' ? 'ডিপোজিট ফি' : 'Processing Fee'}
                </span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">৳0</span>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70 text-base font-bold">
                <span className="text-slate-900 dark:text-white">
                  {language === 'bn' ? 'মোট ডিপোজিট' : 'Total Deposit'}
                </span>
                <span className="font-mono text-blue-600 dark:text-cyan-400 tabular-nums">
                  {formatMoney(parsedAmount, currency, settings)}
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !firebaseUser || enabledDepositMethods.length === 0}
              className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 px-4 py-3 text-sm font-semibold text-white cursor-pointer"
            >
              {submitting
                ? language === 'bn' ? 'জমা হচ্ছে...' : 'Submitting Deposit...'
                : language === 'bn' ? 'ডিপোজিট রিকোয়েস্ট পাঠান' : 'Submit Deposit Request'}
            </button>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                {language === 'bn'
                  ? 'আপনার পিন (PIN), ওটিপি (OTP), বা কার্ড CVV কখনো চাওয়া হয় না। অ্যাডমিন TrxID যাচাই করার পর ব্যালেন্স যুক্ত হবে।'
                  : 'We never ask for PINs, OTPs, or card CVVs. Balance is credited once the store verifies your deposit in Sandbox / Manual Verification mode.'}
              </span>
            </div>
          </div>

          {/* Recent Deposits Preview */}
          {firebaseUser && (
            <div className="liquid-glass rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                  {language === 'bn' ? 'সাম্প্রতিক ডিপোজিট' : 'Recent Deposits'}
                </h3>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'account', section: 'wallet' })}
                  className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  {language === 'bn' ? 'সব দেখুন' : 'View all'}
                </button>
              </div>
              {recentDeposits.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {language === 'bn' ? 'এখনো কোনো ডিপোজিট নেই।' : 'No deposits submitted yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {recentDeposits.slice(0, 4).map((d) => (
                    <div key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-slate-900 dark:text-white truncate">
                          {d.depositNumber}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {getPaymentMethodLabel(d.method)} · {formatDateLocalized(d.createdAt, language)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                          {formatMoney(d.amountBdt, currency, settings)}
                        </div>
                        <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] capitalize ${STATUS_STYLE[d.status]}`}>
                          {d.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}
