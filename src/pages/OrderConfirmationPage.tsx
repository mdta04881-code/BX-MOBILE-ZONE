import React, { useMemo } from 'react';
import { CheckCircle2, Download, PackageSearch, LayoutDashboard } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { downloadPaymentReceiptHtml, getPaymentMethodLabel } from '../components/BdPaymentCheckout.tsx';
import type { PaymentMethod } from '../types/marketplace.ts';

interface StoredReceipt {
  orderNumber: string;
  paymentMethod: PaymentMethod;
  amountBdt: number;
  senderNumber?: string;
  trxId?: string;
  customerName?: string;
  date?: string;
}

export function OrderConfirmationPage({ orderNumber }: { orderNumber: string }) {
  const { language, navigate } = useApp();

  const receipt = useMemo<StoredReceipt | null>(() => {
    try {
      const raw = sessionStorage.getItem('bx_last_receipt');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredReceipt;
      return parsed.orderNumber === orderNumber ? parsed : null;
    } catch {
      return null;
    }
  }, [orderNumber]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20">
      <div className="liquid-glass rounded-2xl p-8 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
            {language === 'bn' ? 'অর্ডার গ্রহণ করা হয়েছে!' : 'Order Confirmed'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'bn'
              ? 'আপনার অর্ডার ও পেমেন্ট তথ্য সংরক্ষিত হয়েছে। TrxID যাচাইয়ের পর অর্ডার স্ট্যাটাস আপডেট হবে (স্যান্ডবক্স / ম্যানুয়াল যাচাই)।'
              : 'Your order and payment record have been saved. Any submitted TrxID is pending verification in the store dashboard (no live gateway charged).'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-5 py-4 space-y-2">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'bn' ? 'অর্ডার নম্বর' : 'Order Number'}
          </div>
          <div className="font-mono font-bold text-xl text-blue-600 dark:text-cyan-400">
            {orderNumber}
          </div>
          {receipt && (
            <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div>Method: <strong>{getPaymentMethodLabel(receipt.paymentMethod)}</strong></div>
              <div>Amount: <strong className="font-mono">BDT {Math.round(receipt.amountBdt)}</strong></div>
              {receipt.trxId && (
                <div>TrxID: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{receipt.trxId}</strong></div>
              )}
              {receipt.senderNumber && (
                <div>Sender: <strong className="font-mono">{receipt.senderNumber}</strong></div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {receipt && (
            <button
              type="button"
              onClick={() => downloadPaymentReceiptHtml(receipt)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {language === 'bn' ? 'HTML রিসিট ডাউনলোড' : 'Download HTML Receipt'}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate({ page: 'track-order', orderNumber })}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <PackageSearch className="w-4 h-4" />
            {language === 'bn' ? 'অর্ডার ট্র্যাক করুন' : 'Track Order'}
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'account', section: 'orders' })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            {language === 'bn' ? 'আমার অর্ডারসমূহ' : 'My Orders'}
          </button>
        </div>
      </div>
    </div>
  );
}
