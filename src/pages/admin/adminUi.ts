import type { OrderStatus } from '../../types/marketplace.ts';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'ready_for_delivery',
  'service_in_progress',
  'completed',
  'closed',
  'cancelled',
  'rejected',
  'disputed',
  'refunded',
];

export const STATUS_BADGE_CLASSES: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  confirmed: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  processing: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
  ready_for_delivery: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  service_in_progress: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  closed: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  rejected: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  disputed: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  refunded: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  published: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  draft: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
  inactive: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  archived: 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
  open: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  in_review: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  resolved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  requested: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  approved: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  processed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  sandbox_pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  sandbox_authorized: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  failed: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  suspended: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export function badgeClass(status?: string): string {
  return STATUS_BADGE_CLASSES[status || ''] || 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';
}

export function formatStatusLabel(status?: string): string {
  return (status || 'unknown').replace(/_/g, ' ');
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escape = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const INPUT_CLS =
  'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500';

export const CARD_CLS =
  'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs';

export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer';

export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer';

export const BTN_DANGER =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer';
