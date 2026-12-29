import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  Banknote,
} from 'lucide-react';
import type {
  BdMfsAccountConfig,
  LanguageCode,
  PaymentMethod,
  SiteSettingsRecord,
} from '../types/marketplace.ts';
import { formatMoney } from '../lib/currency.ts';

export interface BdPaymentMethodMeta {
  id: PaymentMethod;
  label: string;
  labelBn: string;
  category: 'mfs' | 'bank' | 'gateway' | 'offline';
  accent: string;
  badge: string;
  noteEn: string;
  noteBn: string;
}

export const BD_PAYMENT_METHODS: BdPaymentMethodMeta[] = [
  {
    id: 'bkash_sandbox',
    label: 'bKash',
    labelBn: 'বিকাশ',
    category: 'mfs',
    accent: 'border-pink-500/40 bg-pink-500/10 text-pink-700 dark:text-pink-300',
    badge: 'MFS',
    noteEn: 'Send Money / Payment + TrxID verification',
    noteBn: 'সেন্ড মানি / পেমেন্ট + TrxID যাচাই',
  },
  {
    id: 'nagad_sandbox',
    label: 'Nagad',
    labelBn: 'নগদ',
    category: 'mfs',
    accent: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300',
    badge: 'MFS',
    noteEn: 'Send Money / Payment + TrxID verification',
    noteBn: 'সেন্ড মানি / পেমেন্ট + TrxID যাচাই',
  },
  {
    id: 'rocket_sandbox',
    label: 'Rocket (DBBL)',
    labelBn: 'রকেট (ডিবিবিএল)',
    category: 'mfs',
    accent: 'border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-300',
    badge: 'MFS',
    noteEn: 'DBBL mobile wallet + TrxID verification',
    noteBn: 'ডিবিবিএল মোবাইল ওয়ালেট + TrxID যাচাই',
  },
  {
    id: 'upay_sandbox',
    label: 'Upay (UCB)',
    labelBn: 'উপায় (ইউসিবি)',
    category: 'mfs',
    accent: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    badge: 'MFS',
    noteEn: 'UCB Upay wallet + TrxID verification',
    noteBn: 'ইউসিবি উপায় + TrxID যাচাই',
  },
  {
    id: 'cellfin_sandbox',
    label: 'CellFin (IBBL)',
    labelBn: 'সেলফিন (ইসলামী ব্যাংক)',
    category: 'mfs',
    accent: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    badge: 'App',
    noteEn: 'Islami Bank CellFin transfer + TrxID',
    noteBn: 'ইসলামী ব্যাংক সেলফিন ট্রান্সফার + TrxID',
  },
  {
    id: 'bank_transfer_bd',
    label: 'BD Bank Transfer',
    labelBn: 'ব্যাংক ট্রান্সফার (EFT/NPSB)',
    category: 'bank',
    accent: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    badge: 'Bank',
    noteEn: 'BEFTN / NPSB / RTGS bank deposit slip',
    noteBn: 'BEFTN / NPSB / RTGS ব্যাংক ডিপোজিট',
  },
  {
    id: 'sslcommerz_sandbox',
    label: 'SSLCommerz (All BD Cards & Banks)',
    labelBn: 'SSLCommerz (সব কার্ড ও ব্যাংক)',
    category: 'gateway',
    accent: 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    badge: 'Sandbox',
    noteEn: 'Visa, Mastercard, AMEX, NexusPay, City, EBL (no card data collected)',
    noteBn: 'ভিসা, মাস্টারকার্ড, অ্যামেক্স, নেক্সাসপে (কোনো কার্ড নম্বর নেওয়া হয় না)',
  },
  {
    id: 'card_sandbox',
    label: 'International Card',
    labelBn: 'আন্তর্জাতিক কার্ড',
    category: 'gateway',
    accent: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    badge: 'Sandbox',
    noteEn: 'Test checkout flow — no card number or CVV collected',
    noteBn: 'টেস্ট চেকআউট — কোনো কার্ড নম্বর বা CVV সংগ্রহ করা হয় না',
  },
  {
    id: 'stripe_sandbox',
    label: 'Stripe Global',
    labelBn: 'স্ট্রাইপ গ্লোবাল',
    category: 'gateway',
    accent: 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    badge: 'Sandbox',
    noteEn: 'Ready for server-side webhook integration',
    noteBn: 'সার্ভার-সাইড ওয়েবহুক ইন্টিগ্রেশনের জন্য প্রস্তুত',
  },
  {
    id: 'pay_on_completion',
    label: 'Cash / Pay on Completion',
    labelBn: 'ক্যাশ / কাজ শেষে পেমেন্ট',
    category: 'offline',
    accent: 'border-slate-500/40 bg-slate-500/10 text-slate-700 dark:text-slate-300',
    badge: 'COD',
    noteEn: 'Confirm now and settle on delivery or completion',
    noteBn: 'এখনই কনফার্ম করুন, ডেলিভারি বা সার্ভিস শেষে পেমেন্ট',
  },
];

export function isMethodEnabled(id: PaymentMethod, settings?: SiteSettingsRecord | null): boolean {
  const bd = settings?.bdPayments;
  if (!bd) return true;
  if (id === 'bkash_sandbox') return bd.bkash?.enabled !== false;
  if (id === 'nagad_sandbox') return bd.nagad?.enabled !== false;
  if (id === 'rocket_sandbox') return bd.rocket?.enabled !== false;
  if (id === 'upay_sandbox') return bd.upay?.enabled !== false;
  if (id === 'cellfin_sandbox') return bd.cellfin?.enabled !== false;
  if (id === 'bank_transfer_bd') return bd.bank?.enabled !== false;
  if (id === 'sslcommerz_sandbox') return bd.sslcommerzEnabled !== false;
  if (id === 'card_sandbox') return bd.cardEnabled !== false;
  if (id === 'stripe_sandbox') return bd.stripeEnabled !== false;
  if (id === 'pay_on_completion') return bd.payOnCompletionEnabled !== false;
  return true;
}

export function getMfsConfig(id: PaymentMethod, settings?: SiteSettingsRecord | null): BdMfsAccountConfig | undefined {
  const bd = settings?.bdPayments;
  if (!bd) return undefined;
  if (id === 'bkash_sandbox') return bd.bkash;
  if (id === 'nagad_sandbox') return bd.nagad;
  if (id === 'rocket_sandbox') return bd.rocket;
  if (id === 'upay_sandbox') return bd.upay;
  if (id === 'cellfin_sandbox') return bd.cellfin;
  return undefined;
}

export function getPaymentMethodLabel(id: PaymentMethod): string {
  return BD_PAYMENT_METHODS.find((m) => m.id === id)?.label || id.replace(/_/g, ' ');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadPaymentReceiptHtml(receipt: {
  orderNumber: string;
  paymentMethod: PaymentMethod;
  amountBdt: number;
  senderNumber?: string;
  trxId?: string;
  customerName?: string;
  date?: string;
}): void {
  const methodLabel = getPaymentMethodLabel(receipt.paymentMethod);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Payment Receipt - ${escapeHtml(receipt.orderNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px; }
    .card { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .sub { color: #64748b; font-size: 13px; margin-bottom: 20px; }
    .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .label { color: #64748b; }
    .val { font-weight: 600; font-family: ui-monospace, monospace; }
    .badge { display: inline-block; margin-top: 16px; background: #fef3c7; color: #92400e; padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; }
    .foot { margin-top: 20px; font-size: 12px; color: #64748b; text-align: center; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <h1>BX MOBILE ZONE</h1>
    <div class="sub">Official Order &amp; Payment Receipt (Verification / Sandbox)</div>
    <div class="row"><span class="label">Order Number</span><span class="val">${escapeHtml(receipt.orderNumber)}</span></div>
    <div class="row"><span class="label">Date</span><span class="val">${escapeHtml(receipt.date || new Date().toISOString().slice(0, 10))}</span></div>
    ${receipt.customerName ? `<div class="row"><span class="label">Customer</span><span class="val">${escapeHtml(receipt.customerName)}</span></div>` : ''}
    <div class="row"><span class="label">Payment Method</span><span class="val">${escapeHtml(methodLabel)}</span></div>
    <div class="row"><span class="label">Payable Amount</span><span class="val">BDT ${escapeHtml(String(Math.round(receipt.amountBdt)))}</span></div>
    ${receipt.senderNumber ? `<div class="row"><span class="label">Sender Number</span><span class="val">${escapeHtml(receipt.senderNumber)}</span></div>` : ''}
    ${receipt.trxId ? `<div class="row"><span class="label">Transaction ID (TrxID)</span><span class="val">${escapeHtml(receipt.trxId)}</span></div>` : ''}
    <div class="badge">Status: Pending Store Verification (Sandbox / Manual TrxID)</div>
    <div class="foot">Keep this receipt for order tracking at BX MOBILE ZONE. No PIN, OTP, or card CVV is stored.</div>
  </div>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BX-Receipt-${receipt.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadDepositReceiptHtml(receipt: {
  depositNumber: string;
  paymentMethod: PaymentMethod;
  amountBdt: number;
  senderNumber?: string;
  trxId?: string;
  customerName?: string;
  status?: string;
  date?: string;
}): void {
  const methodLabel = getPaymentMethodLabel(receipt.paymentMethod);
  const statusLabel =
    receipt.status === 'approved'
      ? 'Approved & Credited'
      : receipt.status === 'rejected'
        ? 'Rejected'
        : 'Pending Store Verification (Sandbox / Manual TrxID)';
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Deposit Receipt - ${escapeHtml(receipt.depositNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px; }
    .card { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .sub { color: #64748b; font-size: 13px; margin-bottom: 20px; }
    .row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .label { color: #64748b; }
    .val { font-weight: 600; font-family: ui-monospace, monospace; }
    .badge { display: inline-block; margin-top: 16px; background: #e0f2fe; color: #075985; padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; }
    .foot { margin-top: 20px; font-size: 12px; color: #64748b; text-align: center; }
    @media print { body { background: #fff; padding: 0; } .card { border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <h1>BX MOBILE ZONE</h1>
    <div class="sub">Wallet Deposit Receipt</div>
    <div class="row"><span class="label">Deposit Reference</span><span class="val">${escapeHtml(receipt.depositNumber)}</span></div>
    <div class="row"><span class="label">Date</span><span class="val">${escapeHtml(receipt.date || new Date().toISOString().slice(0, 10))}</span></div>
    ${receipt.customerName ? `<div class="row"><span class="label">Customer</span><span class="val">${escapeHtml(receipt.customerName)}</span></div>` : ''}
    <div class="row"><span class="label">Payment Method</span><span class="val">${escapeHtml(methodLabel)}</span></div>
    <div class="row"><span class="label">Deposit Amount</span><span class="val">BDT ${escapeHtml(String(Math.round(receipt.amountBdt)))}</span></div>
    ${receipt.senderNumber ? `<div class="row"><span class="label">Sender Number</span><span class="val">${escapeHtml(receipt.senderNumber)}</span></div>` : ''}
    ${receipt.trxId ? `<div class="row"><span class="label">Transaction ID (TrxID)</span><span class="val">${escapeHtml(receipt.trxId)}</span></div>` : ''}
    <div class="badge">Status: ${escapeHtml(statusLabel)}</div>
    <div class="foot">Track this deposit under Account → Wallet &amp; Deposit at BX MOBILE ZONE. No PIN, OTP, or card CVV is stored.</div>
  </div>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BX-Deposit-${receipt.depositNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

interface BdPaymentCheckoutProps {
  language: LanguageCode;
  currency: 'BDT' | 'USD' | 'EUR' | 'GBP' | 'INR' | 'AED';
  settings?: SiteSettingsRecord | null;
  totalBdt: number;
  selected: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
  senderNumber: string;
  onSenderNumberChange: (val: string) => void;
  trxId: string;
  onTrxIdChange: (val: string) => void;
  excludeOffline?: boolean;
  titleOverride?: string;
}

function MethodIcon({ category }: { category: BdPaymentMethodMeta['category'] }) {
  if (category === 'mfs') return <Smartphone className="w-4 h-4 shrink-0" />;
  if (category === 'bank') return <Building2 className="w-4 h-4 shrink-0" />;
  if (category === 'gateway') return <CreditCard className="w-4 h-4 shrink-0" />;
  return <Banknote className="w-4 h-4 shrink-0" />;
}

export function BdPaymentCheckout({
  language,
  currency,
  settings,
  totalBdt,
  selected,
  onSelect,
  senderNumber,
  onSenderNumberChange,
  trxId,
  onTrxIdChange,
  excludeOffline = false,
  titleOverride,
}: BdPaymentCheckoutProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const available = useMemo(
    () =>
      BD_PAYMENT_METHODS.filter(
        (m) => isMethodEnabled(m.id, settings) && (!excludeOffline || m.category !== 'offline'),
      ),
    [settings, excludeOffline],
  );
  const activeMeta = available.find((m) => m.id === selected) ?? available[0] ?? BD_PAYMENT_METHODS[0];
  const mfsCfg = getMfsConfig(activeMeta.id, settings);
  const bankCfg = activeMeta.id === 'bank_transfer_bd' ? settings?.bdPayments?.bank : undefined;

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // clipboard blocked
    }
  };

  return (
    <div className="liquid-glass rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            {titleOverride ||
              (language === 'bn' ? 'বাংলাদেশ ও আন্তর্জাতিক পেমেন্ট সিস্টেম' : 'Bangladesh & Global Payment System')}
          </h2>
        </div>
        <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
      </div>

      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
        {language === 'bn'
          ? 'নিরাপত্তা নোট: এখানে কখনো পিন (PIN), ওটিপি (OTP), বা কার্ডের CVV দেবেন না। সরাসরি লাইভ ব্যাংক API এখনো সংযুক্ত নয়—সব TrxID অ্যাডমিন প্যানেলে যাচাই করা হয়।'
          : 'Security Notice: Never enter your PIN, OTP, or Card CVV. Live bank/MFS API webhooks are not connected yet—submitted TrxIDs are verified in the Admin Control Center (Sandbox / Manual Verification mode).'}
      </div>

      {/* Method Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {available.map((opt) => {
          const isActive = activeMeta.id === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelect(opt.id)}
              className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                isActive
                  ? 'border-blue-600 bg-blue-500/10 ring-1 ring-blue-500/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <MethodIcon category={opt.category} />
                  {language === 'bn' ? opt.labelBn : opt.label}
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${opt.accent}`}>
                  {opt.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                {language === 'bn' ? opt.noteBn : opt.noteEn}
              </p>
            </button>
          );
        })}
      </div>

      {/* Dynamic Interactive Payment Details Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-900/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {language === 'bn' ? 'প্রদেয় পরিমাণ:' : 'Amount to Pay:'}{' '}
            <span className="font-mono text-base font-bold text-blue-600 dark:text-cyan-400 ml-1">
              {formatMoney(totalBdt, currency, settings)}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            {language === 'bn' ? activeMeta.labelBn : activeMeta.label}
          </span>
        </div>

        {/* MFS Instructions & Number */}
        {activeMeta.category === 'mfs' && (
          <div className="space-y-3 text-xs">
            {mfsCfg?.accountNumber ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-500/30 bg-white dark:bg-slate-950 px-3 py-2.5">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">
                    {activeMeta.label} ({mfsCfg.accountType || 'Personal'})
                  </div>
                  <div className="font-mono text-base font-bold text-slate-900 dark:text-white">
                    {mfsCfg.accountNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('mfs', mfsCfg.accountNumber)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  {copiedKey === 'mfs' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'mfs' ? (language === 'bn' ? 'কপি হয়েছে' : 'Copied') : (language === 'bn' ? 'নম্বর কপি' : 'Copy')}
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-950/60 px-3 py-2 text-slate-600 dark:text-slate-300">
                {language === 'bn'
                  ? `স্যান্ডবক্স মোড: অ্যাডমিন এখনো ${activeMeta.labelBn} নম্বর সেট করেননি। টেস্ট TrxID দিয়ে অর্ডার কনফার্ম করতে পারেন (কোনো টাকা কাটা হবে না)।`
                  : `Sandbox Mode: No live ${activeMeta.label} merchant number is configured yet. You may submit a test TrxID or place the order directly with zero real charges.`}
              </div>
            )}

            <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                {language === 'bn'
                  ? `আপনার ${activeMeta.labelBn} অ্যাপে যান এবং Send Money / Payment নির্বাচন করুন।`
                  : `Open your ${activeMeta.label} app and choose Send Money / Payment.`}
              </li>
              <li>
                {language === 'bn'
                  ? `মোট ${formatMoney(totalBdt, currency, settings)} পাঠিয়ে প্রাপ্ত Transaction ID (TrxID) নিচে লিখুন।`
                  : `Send ${formatMoney(totalBdt, currency, settings)} and enter your Sender Number & Transaction ID (TrxID) below.`}
              </li>
            </ol>

            {(settings?.bdPayments?.instructionsEn || settings?.bdPayments?.instructionsBn) && (
              <p className="text-[11px] text-slate-500 italic">
                {language === 'bn'
                  ? settings.bdPayments.instructionsBn || settings.bdPayments.instructionsEn
                  : settings.bdPayments.instructionsEn || settings.bdPayments.instructionsBn}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {language === 'bn' ? 'প্রেরকের নম্বর (ঐচ্ছিক)' : 'Your Sender Number (optional)'}
                </label>
                <input
                  type="tel"
                  value={senderNumber}
                  onChange={(e) => onSenderNumberChange(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  {language === 'bn' ? 'Transaction ID / TrxID (ঐচ্ছিক/যাচাই)' : 'Transaction ID / TrxID'}
                </label>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => onTrxIdChange(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  placeholder="e.g. BGD9X2K1LM"
                  maxLength={32}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white uppercase"
                />
              </div>
            </div>
          </div>
        )}

        {/* BD Bank Transfer Panel */}
        {activeMeta.category === 'bank' && (
          <div className="space-y-3 text-xs">
            {bankCfg?.accountNumber ? (
              <div className="rounded-lg border border-sky-500/30 bg-white dark:bg-slate-950 p-3 space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Bank:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{bankCfg.bankName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Account Name:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{bankCfg.accountName}</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-slate-500">Account No:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    {bankCfg.accountNumber}
                    <button
                      type="button"
                      onClick={() => copyValue('bank', bankCfg.accountNumber)}
                      className="text-blue-600 hover:underline cursor-pointer"
                    >
                      {copiedKey === 'bank' ? 'Copied' : 'Copy'}
                    </button>
                  </span>
                </div>
                {bankCfg.branch && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Branch:</span>
                    <span>{bankCfg.branch}</span>
                  </div>
                )}
                {bankCfg.routingNumber && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Routing No:</span>
                    <span className="font-mono">{bankCfg.routingNumber}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-950/60 px-3 py-2 text-slate-600 dark:text-slate-300">
                {language === 'bn'
                  ? 'স্যান্ডবক্স মোড: ব্যাংক অ্যাকাউন্ট নম্বর এখনো অ্যাডমিন প্যানেলে যুক্ত করা হয়নি।'
                  : 'Sandbox Mode: Bank account details have not been entered in Admin Settings yet.'}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={senderNumber}
                onChange={(e) => onSenderNumberChange(e.target.value)}
                placeholder={language === 'bn' ? 'প্রেরক ব্যাংক / অ্যাকাউন্ট' : 'Sender bank / account'}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={trxId}
                onChange={(e) => onTrxIdChange(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder={language === 'bn' ? 'রেফারেন্স / ট্রান্সফার আইডি' : 'Transfer Ref / Slip ID'}
                maxLength={32}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white uppercase"
              />
            </div>
          </div>
        )}

        {/* Hosted Gateway Sandbox */}
        {activeMeta.category === 'gateway' && (
          <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              {language === 'bn'
                ? 'এই গেটওয়েটি স্যান্ডবক্স মোডে চালু আছে। কোনো কার্ড নম্বর, পিন বা সিভিভি নেওয়া হয় না। অর্ডার কনফার্ম করলে একটি ভেরিফিকেশন রিসিট জেনারেট হবে।'
                : 'This gateway runs in safe Sandbox Mode. No card numbers, PINs, or CVVs are collected. Confirming creates a real order record and a downloadable HTML payment receipt.'}
            </p>
          </div>
        )}

        {/* Pay on Completion */}
        {activeMeta.category === 'offline' && (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {language === 'bn'
              ? 'এখনই আপনার অর্ডার কনফার্ম করুন। পণ্য ডেলিভারি বা সার্ভিস সম্পন্ন হওয়ার পর ক্যাশ / bKash / Nagad এ পেমেন্ট করুন।'
              : 'Confirm your booking or order now and settle payment directly upon delivery or service completion.'}
          </p>
        )}
      </div>
    </div>
  );
}
