import React from 'react';
import { CheckCircle2, PackageSearch, LayoutDashboard } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function OrderConfirmationPage({ orderNumber }: { orderNumber: string }) {
  const { language, navigate } = useApp();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20">
      <div className="liquid-glass rounded-2xl p-8 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display font-bold text-3xl text-slate-900 dark:text-white">
            {language === 'bn' ? 'অর্ডার গ্রহণ করা হয়েছে!' : 'Order Confirmed (Sandbox)'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'bn'
              ? 'আপনার অর্ডারটি স্যান্ডবক্স মোডে সংরক্ষিত হয়েছে এবং অ্যাডমিন রিভিউ/অ্যাসাইনমেন্টের জন্য প্রস্তুত।'
              : 'Your order and immutable item snapshot have been saved in Sandbox Mode. No live payment was charged.'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-5 py-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'bn' ? 'অর্ডার নম্বর' : 'Order Number'}
          </div>
          <div className="font-mono font-bold text-xl text-blue-600 dark:text-cyan-400 mt-1">
            {orderNumber}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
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
            onClick={() => navigate({ page: 'dashboard' })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            {language === 'bn' ? 'আমার ড্যাশবোর্ড' : 'My Dashboard'}
          </button>
        </div>
      </div>
    </div>
  );
}
