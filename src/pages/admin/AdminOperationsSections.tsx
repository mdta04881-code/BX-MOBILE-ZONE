import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  MessageSquare,
  Search,
  Send,
  Trash2,
  X,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import type {
  CurrencyCode,
  LanguageCode,
  OrderHistoryRecord,
  OrderItemSnapshotRecord,
  OrderMessageRecord,
  OrderRecord,
  OrderStatus,
  PaymentRecord,
  RefundRecord,
  SiteSettingsRecord,
  SupportTicketRecord,
} from '../../types/marketplace.ts';
import {
  adminBroadcastNotification,
  adminDecideRefund,
  adminDeleteReview,
  adminModerateReview,
  adminToggleUserStatus,
  adminUpdatePaymentStatus,
  adminUpdateTicketStatus,
  fetchOrderHistory,
  fetchOrderItems,
  fetchOrderMessages,
  saveSiteSettings,
  sendOrderMessage,
  updateOrderStatusWithHistory,
  type AdminSnapshot,
} from '../../lib/firestoreApi.ts';
import { formatDateLocalized, formatMoney, SUPPORTED_CURRENCIES } from '../../lib/currency.ts';
import {
  badgeClass,
  BTN_DANGER,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLS,
  downloadCsvFile,
  formatStatusLabel,
  INPUT_CLS,
  ORDER_STATUS_LIST,
} from './adminUi.ts';

interface OpsProps {
  data: AdminSnapshot;
  actorId: string;
  actorEmail?: string;
  actorName: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

/* =========================================================================
 * ORDERS MANAGEMENT (with Drawer, Line Items, History & Messaging)
 * ========================================================================= */
export function AdminOrdersSection({ data, actorId, actorName, onRefresh, notify }: OpsProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [items, setItems] = useState<OrderItemSnapshotRecord[]>([]);
  const [history, setHistory] = useState<OrderHistoryRecord[]>([]);
  const [messages, setMessages] = useState<OrderMessageRecord[]>([]);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('pending');
  const [internalNote, setInternalNote] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(
    () =>
      data.orders.filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.customerEmail || '').toLowerCase().includes(q) ||
          (o.serviceTitle || '').toLowerCase().includes(q)
        );
      }),
    [data.orders, search, statusFilter],
  );

  const openOrder = async (o: OrderRecord) => {
    setActiveOrder(o);
    setNextStatus(o.status);
    setInternalNote(o.adminInternalNote || '');
    setCustomerNote(o.adminCustomerNote || '');
    setItems([]);
    setHistory([]);
    setMessages([]);
    const [it, hi, ms] = await Promise.all([
      fetchOrderItems(o.id),
      fetchOrderHistory(o.id),
      fetchOrderMessages(o.id),
    ]);
    setItems(it);
    setHistory(hi);
    setMessages(ms);
  };

  const handleUpdateStatus = async () => {
    if (!activeOrder) return;
    setBusy(true);
    try {
      await updateOrderStatusWithHistory(
        activeOrder.id,
        nextStatus,
        customerNote || `Updated to ${formatStatusLabel(nextStatus)}`,
        actorId,
        activeOrder.customerId,
        activeOrder.orderNumber,
        internalNote,
        customerNote,
      );
      await onRefresh();
      const updated = { ...activeOrder, status: nextStatus, adminInternalNote: internalNote, adminCustomerNote: customerNote };
      setActiveOrder(updated);
      setHistory(await fetchOrderHistory(activeOrder.id));
      notify('Order status & notes saved.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to update order.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !replyBody.trim()) return;
    setBusy(true);
    try {
      await sendOrderMessage(activeOrder.id, actorId, actorName, 'super_admin', replyBody.trim());
      setReplyBody('');
      setMessages(await fetchOrderMessages(activeOrder.id));
      notify('Message sent to customer.');
    } catch {
      notify('Could not send message.');
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    downloadCsvFile(
      'bx-orders.csv',
      ['Order Number', 'Customer', 'Email', 'Title', 'Status', 'Payment Status', 'Method', 'Total BDT', 'Date'],
      filtered.map((o) => [
        o.orderNumber,
        o.customerName,
        o.customerEmail || '',
        o.serviceTitle,
        o.status,
        o.paymentStatus,
        o.paymentMethod,
        o.priceBdt,
        o.bookingDate,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Orders</h2>
          <p className="text-xs text-slate-500">{data.orders.length} total orders (Sandbox Mode)</p>
        </div>
        <button type="button" onClick={exportCsv} className={BTN_SECONDARY}>
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${INPUT_CLS} pl-8`} placeholder="Search order #, customer, item..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={`${INPUT_CLS} max-w-52`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          {ORDER_STATUS_LIST.map((s) => (
            <option key={s} value={s}>{formatStatusLabel(s)}</option>
          ))}
        </select>
      </div>

      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-slate-900 dark:text-white">{o.orderNumber}</div>
                    <div className="text-slate-500 truncate max-w-[200px]">{o.serviceTitle}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900 dark:text-white">{o.customerName}</div>
                    <div className="text-slate-500">{o.contactPhone || o.customerEmail || '—'}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatMoney(o.priceBdt, 'BDT')}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(o.paymentStatus)}`}>
                      {formatStatusLabel(o.paymentStatus)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${badgeClass(o.status)}`}>
                      {formatStatusLabel(o.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => openOrder(o)} className={BTN_SECONDARY}>Manage</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No orders match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">{activeOrder.orderNumber}</div>
                <div className="text-xs text-slate-500">
                  {activeOrder.customerName} · {activeOrder.customerEmail || activeOrder.contactPhone || 'No contact'}
                </div>
              </div>
              <button type="button" onClick={() => setActiveOrder(null)} className="text-slate-400 hover:text-slate-200 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className={`${CARD_CLS} p-3`}>
                <div className="text-slate-500">Subtotal</div>
                <div className="font-bold mt-0.5">{formatMoney(activeOrder.subtotalBdt, 'BDT')}</div>
              </div>
              <div className={`${CARD_CLS} p-3`}>
                <div className="text-slate-500">Discount</div>
                <div className="font-bold mt-0.5">{formatMoney(activeOrder.discountBdt || 0, 'BDT')}</div>
              </div>
              <div className={`${CARD_CLS} p-3`}>
                <div className="text-slate-500">Ship + Tax</div>
                <div className="font-bold mt-0.5">{formatMoney((activeOrder.shippingBdt || 0) + (activeOrder.taxBdt || 0), 'BDT')}</div>
              </div>
              <div className={`${CARD_CLS} p-3`}>
                <div className="text-slate-500">Total</div>
                <div className="font-bold text-blue-600 dark:text-cyan-400 mt-0.5">{formatMoney(activeOrder.priceBdt, 'BDT')}</div>
              </div>
            </div>

            {(activeOrder.serviceAddress || activeOrder.deviceInfo || activeOrder.customerNotes) && (
              <div className={`${CARD_CLS} p-4 text-xs space-y-1.5`}>
                {activeOrder.deviceInfo && <div><span className="text-slate-500">Device:</span> {activeOrder.deviceInfo}</div>}
                {activeOrder.serviceAddress && <div><span className="text-slate-500">Address:</span> {activeOrder.serviceAddress}</div>}
                {activeOrder.customerNotes && <div><span className="text-slate-500">Customer Note:</span> {activeOrder.customerNotes}</div>}
              </div>
            )}

            <div className={`${CARD_CLS} p-4 space-y-2`}>
              <div className="text-xs font-bold uppercase text-slate-500">Line-Item Snapshot</div>
              {items.length === 0 ? (
                <div className="text-xs text-slate-500">{activeOrder.serviceTitle} ({activeOrder.packageName})</div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {items.map((it) => (
                    <div key={it.id} className="py-2 flex justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{it.titleSnapshot}</div>
                        <div className="text-slate-500">{it.itemType}{it.variantSnapshot ? ` · ${it.variantSnapshot}` : ''} × {it.quantity}</div>
                      </div>
                      <div className="font-medium">{formatMoney(it.subtotalBdt, 'BDT')}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`${CARD_CLS} p-4 space-y-3`}>
              <div className="text-xs font-bold uppercase text-slate-500">Update Status & Notes</div>
              <select className={INPUT_CLS} value={nextStatus} onChange={(e) => setNextStatus(e.target.value as OrderStatus)}>
                {ORDER_STATUS_LIST.map((s) => (
                  <option key={s} value={s}>{formatStatusLabel(s)}</option>
                ))}
              </select>
              <textarea className={INPUT_CLS} rows={2} placeholder="Customer-visible update note" value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} />
              <textarea className={INPUT_CLS} rows={2} placeholder="Internal admin note (private)" value={internalNote} onChange={(e) => setInternalNote(e.target.value)} />
              <button type="button" disabled={busy} onClick={handleUpdateStatus} className={BTN_PRIMARY}>Save Order Update</button>
            </div>

            <div className={`${CARD_CLS} p-4 space-y-3`}>
              <div className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" /> Order Messages
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {messages.length === 0 && <div className="text-xs text-slate-500">No messages yet.</div>}
                {messages.map((m) => (
                  <div key={m.id} className={`rounded-lg p-2.5 text-xs ${m.senderRole === 'super_admin' ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-slate-100 dark:bg-slate-900'}`}>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-0.5">
                      <span className="font-semibold">{m.senderName} ({m.senderRole === 'super_admin' ? 'Store Admin' : 'Customer'})</span>
                      <span>{formatDateLocalized(m.createdAt)}</span>
                    </div>
                    <div className="text-slate-800 dark:text-slate-200">{m.body}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input className={INPUT_CLS} placeholder="Reply to customer..." value={replyBody} onChange={(e) => setReplyBody(e.target.value)} />
                <button type="submit" disabled={busy || !replyBody.trim()} className={BTN_PRIMARY}><Send className="w-3.5 h-3.5" /></button>
              </form>
            </div>

            <div className={`${CARD_CLS} p-4 space-y-2`}>
              <div className="text-xs font-bold uppercase text-slate-500">Status History</div>
              {history.map((h) => (
                <div key={h.id} className="flex justify-between gap-3 text-xs border-b border-slate-100 dark:border-slate-800/60 pb-2 last:border-0">
                  <div>
                    <span className="font-semibold capitalize">{formatStatusLabel(h.status)}</span>
                    <div className="text-slate-500">{h.note}</div>
                  </div>
                  <span className="text-slate-400 whitespace-nowrap">{formatDateLocalized(h.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
 * CUSTOMERS
 * ========================================================================= */
export function AdminCustomersSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  const [search, setSearch] = useState('');
  const customers = useMemo(
    () =>
      data.users
        .filter((u) => u.role === 'customer')
        .filter((u) => {
          if (!search.trim()) return true;
          const q = search.toLowerCase();
          return (
            (u.displayName || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q) ||
            (u.phone || '').toLowerCase().includes(q)
          );
        }),
    [data.users, search],
  );

  const orderCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of data.orders) map.set(o.customerId, (map.get(o.customerId) || 0) + 1);
    return map;
  }, [data.orders]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Customers</h2>
        <p className="text-xs text-slate-500">{customers.length} registered customer accounts</p>
      </div>
      <div className="relative max-w-sm">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input className={`${INPUT_CLS} pl-8`} placeholder="Search name, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {customers.map((u) => {
                const status = u.accountStatus || 'active';
                return (
                  <tr key={u.uid}>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{u.displayName || 'Customer'}</td>
                    <td className="px-4 py-3">
                      <div>{u.email}</div>
                      <div className="text-slate-500">{u.phone || '—'}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">{orderCountByUser.get(u.uid) || 0}</td>
                    <td className="px-4 py-3">{formatDateLocalized(u.createdAt)}</td>
                    <td className="px-4 py-3"><span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(status)}`}>{status}</span></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          const next = status === 'active' ? 'suspended' : 'active';
                          await adminToggleUserStatus(actorId, u.uid, next, actorEmail);
                          await onRefresh();
                          notify(`Account set to ${next}.`);
                        }}
                        className={BTN_SECONDARY}
                      >
                        {status === 'active' ? <><Ban className="w-3 h-3" /> Suspend</> : <><CheckCircle2 className="w-3 h-3" /> Activate</>}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {customers.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No customers found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * PAYMENTS (Sandbox Mode Ledger)
 * ========================================================================= */
export function AdminPaymentsSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  const [filter, setFilter] = useState('all');
  const rows = data.payments.filter((p) => (filter === 'all' ? true : p.status === filter));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Payments (Sandbox Mode)</h2>
          <p className="text-xs text-slate-500">No live payment gateways are connected. Manage sandbox reconciliation below.</p>
        </div>
        <select className={`${INPUT_CLS} max-w-48`} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="sandbox_pending">Sandbox Pending</option>
          <option value="sandbox_authorized">Sandbox Authorized</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>
      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono">{p.reference || p.id.slice(0, 8)}</td>
                  <td className="px-4 py-3 font-mono font-semibold">{p.orderNumber || p.orderId.slice(0, 8)}</td>
                  <td className="px-4 py-3 uppercase text-[11px]">{p.method.replace(/_/g, ' ')}</td>
                  <td className="px-4 py-3 font-semibold">{formatMoney(p.amountBdt, 'BDT')}</td>
                  <td className="px-4 py-3"><span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(p.status)}`}>{formatStatusLabel(p.status)}</span></td>
                  <td className="px-4 py-3 text-right">
                    <select
                      className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px]"
                      value={p.status}
                      onChange={async (e) => {
                        const next = e.target.value as PaymentRecord['status'];
                        await adminUpdatePaymentStatus(actorId, p.id, p.orderId, p.customerId, next, 'Updated via Control Center', actorEmail);
                        await onRefresh();
                        notify('Payment status updated.');
                      }}
                    >
                      <option value="sandbox_pending">Sandbox Pending</option>
                      <option value="sandbox_authorized">Sandbox Authorized</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No payments recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * REFUNDS
 * ========================================================================= */
export function AdminRefundsSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Refund Requests</h2>
        <p className="text-xs text-slate-500">Marking a refund as processed automatically sets the order & payment status to refunded.</p>
      </div>
      <div className="space-y-3">
        {data.refunds.map((r) => (
          <div key={r.id} className={`${CARD_CLS} p-4 space-y-3 text-xs`}>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-mono font-bold text-slate-900 dark:text-white">{r.orderNumber || r.orderId}</div>
                <div className="text-slate-500 mt-0.5">Reason: {r.reason}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-base">{formatMoney(r.amountBdt, 'BDT')}</div>
                <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${badgeClass(r.status)}`}>{r.status}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                className={`${INPUT_CLS} flex-1 min-w-[200px]`}
                placeholder="Admin note..."
                value={notes[r.id] ?? r.adminNote ?? ''}
                onChange={(e) => setNotes((p) => ({ ...p, [r.id]: e.target.value }))}
              />
              {(['approved', 'processed', 'rejected'] as RefundRecord['status'][]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={async () => {
                    await adminDecideRefund(actorId, r.id, r.orderId, r.customerId, st, notes[r.id] ?? r.adminNote ?? '', actorEmail);
                    await onRefresh();
                    notify(`Refund marked ${st}.`);
                  }}
                  className={st === 'rejected' ? BTN_DANGER : BTN_SECONDARY}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}
        {data.refunds.length === 0 && (
          <div className={`${CARD_CLS} p-8 text-center text-xs text-slate-500`}>No refund requests yet.</div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * REVIEWS MODERATION
 * ========================================================================= */
export function AdminReviewsSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reviews Moderation</h2>
        <p className="text-xs text-slate-500">{data.reviews.length} customer reviews</p>
      </div>
      <div className="space-y-3">
        {data.reviews.map((r) => (
          <div key={r.id} className={`${CARD_CLS} p-4 flex flex-wrap items-start justify-between gap-4 text-xs`}>
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white">{r.customerName}</span>
                <span className="text-amber-500 font-semibold">{'★'.repeat(r.rating)}{'☆'.repeat(Math.max(0, 5 - r.rating))}</span>
                <span className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] ${badgeClass(r.status === 'hidden' ? 'inactive' : 'published')}`}>
                  {r.status || 'published'}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{r.comment}</p>
              <div className="text-slate-400">{r.itemType} · {r.itemId}</div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const next = r.status === 'hidden' ? 'published' : 'hidden';
                  await adminModerateReview(actorId, r.id, next, actorEmail);
                  await onRefresh();
                  notify(`Review ${next}.`);
                }}
                className={BTN_SECONDARY}
              >
                {r.status === 'hidden' ? <><Eye className="w-3 h-3" /> Publish</> : <><EyeOff className="w-3 h-3" /> Hide</>}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Delete this review permanently?')) return;
                  await adminDeleteReview(actorId, r.id, actorEmail);
                  await onRefresh();
                  notify('Review deleted.');
                }}
                className={BTN_DANGER}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
        {data.reviews.length === 0 && (
          <div className={`${CARD_CLS} p-8 text-center text-xs text-slate-500`}>No reviews submitted yet.</div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * SUPPORT TICKETS
 * ========================================================================= */
export function AdminSupportSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  const [replies, setReplies] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Support & Inquiries</h2>
        <p className="text-xs text-slate-500">{data.tickets.length} customer tickets</p>
      </div>
      <div className="space-y-3">
        {data.tickets.map((t) => (
          <div key={t.id} className={`${CARD_CLS} p-4 space-y-3 text-xs`}>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{t.subject}</div>
                <div className="text-slate-500">{t.ownerName} · {t.type}{t.orderId ? ` · Order ${t.orderId}` : ''}</div>
              </div>
              <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium h-fit ${badgeClass(t.status)}`}>
                {formatStatusLabel(t.status)}
              </span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg">{t.message}</p>
            <div className="flex flex-wrap gap-2">
              <input
                className={`${INPUT_CLS} flex-1 min-w-[200px]`}
                placeholder="Write admin reply..."
                value={replies[t.id] ?? t.adminResponse ?? ''}
                onChange={(e) => setReplies((p) => ({ ...p, [t.id]: e.target.value }))}
              />
              <select
                className={`${INPUT_CLS} max-w-36`}
                defaultValue={t.status}
                onChange={async (e) => {
                  const st = e.target.value as SupportTicketRecord['status'];
                  await adminUpdateTicketStatus(actorId, t.id, t.ownerId, st, replies[t.id] ?? t.adminResponse ?? '', actorEmail);
                  await onRefresh();
                  notify(`Ticket set to ${formatStatusLabel(st)}.`);
                }}
              >
                <option value="open">Open</option>
                <option value="in_review">In Review</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  await adminUpdateTicketStatus(actorId, t.id, t.ownerId, 'resolved', replies[t.id] ?? t.adminResponse ?? '', actorEmail);
                  await onRefresh();
                  notify('Reply sent & ticket resolved.');
                }}
                className={BTN_PRIMARY}
              >
                Reply & Resolve
              </button>
            </div>
          </div>
        ))}
        {data.tickets.length === 0 && (
          <div className={`${CARD_CLS} p-8 text-center text-xs text-slate-500`}>No support tickets yet.</div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * ANALYTICS (Strictly derived from live Firestore data)
 * ========================================================================= */
export function AdminAnalyticsSection({ data }: { data: AdminSnapshot }) {
  const byStatus = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const o of data.orders) {
      const cur = map.get(o.status) || { count: 0, total: 0 };
      map.set(o.status, { count: cur.count + 1, total: cur.total + o.priceBdt });
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [data.orders]);

  const byCategory = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const o of data.orders) {
      const cur = map.get(o.categoryId) || { count: 0, total: 0 };
      map.set(o.categoryId, { count: cur.count + 1, total: cur.total + o.priceBdt });
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [data.orders]);

  const maxCatTotal = Math.max(1, ...byCategory.map(([, v]) => v.total));
  const lowStock = data.products.filter((p) => typeof p.stock === 'number' && p.stock <= (p.lowStockThreshold ?? 5));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Analytics</h2>
        <p className="text-xs text-slate-500">Computed strictly from live Firestore orders, products, and catalog records.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${CARD_CLS} p-5 space-y-4`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Revenue by Order Status</h3>
          {byStatus.length === 0 ? (
            <p className="text-xs text-slate-500">No order data available yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {byStatus.map(([st, val]) => (
                <div key={st} className="flex items-center justify-between gap-3">
                  <span className={`inline-flex rounded-md border px-2 py-0.5 capitalize ${badgeClass(st)}`}>{formatStatusLabel(st)}</span>
                  <span className="text-slate-500">{val.count} order(s)</span>
                  <span className="font-bold">{formatMoney(val.total, 'BDT')}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`${CARD_CLS} p-5 space-y-4`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Orders by Category</h3>
          {byCategory.length === 0 ? (
            <p className="text-xs text-slate-500">No order data available yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {byCategory.map(([cid, val]) => {
                const name = data.categories.find((c) => c.id === cid)?.nameEn || cid;
                const pct = Math.max(4, Math.round((val.total / maxCatTotal) * 100));
                return (
                  <div key={cid} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="font-medium truncate">{name}</span>
                      <span className="text-slate-500">{val.count} · {formatMoney(val.total, 'BDT')}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full bg-blue-600 dark:bg-cyan-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className={`${CARD_CLS} p-5 space-y-3`}>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Low-Stock Products ({lowStock.length})</h3>
        {lowStock.length === 0 ? (
          <p className="text-xs text-slate-500">All tracked products are above their low-stock threshold.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {lowStock.map((p) => (
              <div key={p.id} className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
                <div className="font-semibold text-slate-900 dark:text-white">{p.titleEn}</div>
                <div className="text-rose-500 mt-0.5">{p.stock ?? 0} remaining (threshold {p.lowStockThreshold ?? 5})</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * CONTENT & BANNERS
 * ========================================================================= */
export function AdminContentSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  const [form, setForm] = useState<Partial<SiteSettingsRecord>>({ ...data.settings });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({ ...data.settings });
  }, [data.settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveSiteSettings(actorId, { ...data.settings, ...form }, actorEmail);
      await onRefresh();
      notify('Storefront content updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save content.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Content & Hero Banners</h2>
        <p className="text-xs text-slate-500">Edit homepage hero headlines, announcements, and About copy in EN & BN.</p>
      </div>
      <div className={`${CARD_CLS} p-5 space-y-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className={INPUT_CLS} placeholder="Hero Eyebrow (EN)" value={form.heroEyebrowEn || ''} onChange={(e) => setForm((p) => ({ ...p, heroEyebrowEn: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Hero Eyebrow (BN)" value={form.heroEyebrowBn || ''} onChange={(e) => setForm((p) => ({ ...p, heroEyebrowBn: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Hero Title (EN)" value={form.heroTitleEn || ''} onChange={(e) => setForm((p) => ({ ...p, heroTitleEn: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Hero Title (BN)" value={form.heroTitleBn || ''} onChange={(e) => setForm((p) => ({ ...p, heroTitleBn: e.target.value }))} />
        </div>
        <textarea className={INPUT_CLS} rows={2} placeholder="Hero Subtitle (EN)" value={form.heroSubtitleEn || ''} onChange={(e) => setForm((p) => ({ ...p, heroSubtitleEn: e.target.value }))} />
        <textarea className={INPUT_CLS} rows={2} placeholder="Hero Subtitle (BN)" value={form.heroSubtitleBn || ''} onChange={(e) => setForm((p) => ({ ...p, heroSubtitleBn: e.target.value }))} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className={INPUT_CLS} placeholder="Announcement Bar (EN)" value={form.announcementEn || ''} onChange={(e) => setForm((p) => ({ ...p, announcementEn: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Announcement Bar (BN)" value={form.announcementBn || ''} onChange={(e) => setForm((p) => ({ ...p, announcementBn: e.target.value }))} />
        </div>
        <textarea className={INPUT_CLS} rows={4} placeholder="About BX MOBILE ZONE (EN)" value={form.aboutEn || ''} onChange={(e) => setForm((p) => ({ ...p, aboutEn: e.target.value }))} />
        <textarea className={INPUT_CLS} rows={4} placeholder="About BX MOBILE ZONE (BN)" value={form.aboutBn || ''} onChange={(e) => setForm((p) => ({ ...p, aboutBn: e.target.value }))} />
        <button type="submit" disabled={busy} className={BTN_PRIMARY}>{busy ? 'Saving...' : 'Save Content'}</button>
      </div>
    </form>
  );
}

/* =========================================================================
 * NOTIFICATIONS BROADCAST
 * ========================================================================= */
export function AdminNotificationsSection({ data, actorId, actorEmail, notify }: OpsProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [sendAll, setSendAll] = useState(true);
  const [busy, setBusy] = useState(false);

  const customers = data.users.filter((u) => u.role === 'customer');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    const targets = sendAll ? customers.map((c) => c.uid) : selected;
    if (!targets.length) {
      notify('Select at least one customer.');
      return;
    }
    setBusy(true);
    try {
      const count = await adminBroadcastNotification(actorId, targets, title.trim(), message.trim(), actorEmail);
      setTitle('');
      setMessage('');
      notify(`Sent notification to ${count} customer(s).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Broadcast failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSend} className="space-y-5 max-w-3xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Broadcast Notifications</h2>
        <p className="text-xs text-slate-500">Send in-app notices to customer accounts ({customers.length} available).</p>
      </div>
      <div className={`${CARD_CLS} p-5 space-y-4`}>
        <input className={INPUT_CLS} placeholder="Notification Title *" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea className={INPUT_CLS} rows={3} placeholder="Message body *" value={message} onChange={(e) => setMessage(e.target.value)} required />
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={sendAll} onChange={(e) => setSendAll(e.target.checked)} />
          Send to all customers ({customers.length})
        </label>
        {!sendAll && (
          <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-1.5 text-xs">
            {customers.map((c) => (
              <label key={c.uid} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selected.includes(c.uid)}
                  onChange={(e) =>
                    setSelected((prev) => (e.target.checked ? [...prev, c.uid] : prev.filter((x) => x !== c.uid)))
                  }
                />
                <span>{c.displayName} ({c.email})</span>
              </label>
            ))}
          </div>
        )}
        <button type="submit" disabled={busy} className={BTN_PRIMARY}>
          <Send className="w-3.5 h-3.5" /> {busy ? 'Sending...' : 'Send Notification'}
        </button>
      </div>
    </form>
  );
}

/* =========================================================================
 * SETTINGS (Store, Shipping, Tax, Optional Verified Exchange Rates)
 * ========================================================================= */
export function AdminSettingsSection({ data, actorId, actorEmail, onRefresh, notify }: OpsProps) {
  const [form, setForm] = useState<SiteSettingsRecord>({
    siteName: data.settings?.siteName || 'BX MOBILE ZONE',
    supportEmail: data.settings?.supportEmail || '',
    supportPhone: data.settings?.supportPhone || '',
    defaultCurrency: data.settings?.defaultCurrency || 'BDT',
    defaultLanguage: data.settings?.defaultLanguage || 'en',
    shippingFlatBdt: data.settings?.shippingFlatBdt ?? 0,
    taxPercent: data.settings?.taxPercent ?? 0,
    enableExchangeConversion: Boolean(data.settings?.enableExchangeConversion),
    verifiedRatesFromBdt: { ...(data.settings?.verifiedRatesFromBdt || {}) },
    seoDescription: data.settings?.seoDescription || '',
    paymentMode: 'sandbox',
  });
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveSiteSettings(actorId, { ...data.settings, ...form, paymentMode: 'sandbox' }, actorEmail);
      await onRefresh();
      notify('Settings saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Platform Settings</h2>
        <p className="text-xs text-slate-500">Global configuration stored in <code>siteSettings/public</code>.</p>
      </div>
      <div className={`${CARD_CLS} p-5 space-y-4`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input className={INPUT_CLS} placeholder="Site Name" value={form.siteName || ''} onChange={(e) => setForm((p) => ({ ...p, siteName: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Support Email" value={form.supportEmail || ''} onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))} />
          <input className={INPUT_CLS} placeholder="Support Phone" value={form.supportPhone || ''} onChange={(e) => setForm((p) => ({ ...p, supportPhone: e.target.value }))} />
          <select className={INPUT_CLS} value={form.defaultLanguage} onChange={(e) => setForm((p) => ({ ...p, defaultLanguage: e.target.value as LanguageCode }))}>
            <option value="en">Default Language: English</option>
            <option value="bn">Default Language: Bangla</option>
          </select>
          <input className={INPUT_CLS} type="number" min={0} placeholder="Flat Shipping (BDT)" value={form.shippingFlatBdt ?? 0} onChange={(e) => setForm((p) => ({ ...p, shippingFlatBdt: Number(e.target.value) }))} />
          <input className={INPUT_CLS} type="number" min={0} max={50} step="0.1" placeholder="Tax (%)" value={form.taxPercent ?? 0} onChange={(e) => setForm((p) => ({ ...p, taxPercent: Number(e.target.value) }))} />
        </div>
        <textarea className={INPUT_CLS} rows={2} placeholder="Default SEO Meta Description" value={form.seoDescription || ''} onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))} />

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={Boolean(form.enableExchangeConversion)}
              onChange={(e) => setForm((p) => ({ ...p, enableExchangeConversion: e.target.checked }))}
            />
            Enable display conversion using verified admin-entered rates (1 BDT → target)
          </label>
          {form.enableExchangeConversion && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {SUPPORTED_CURRENCIES.filter((c) => c !== 'BDT').map((cur: CurrencyCode) => (
                <div key={cur} className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-500">1 BDT → {cur}</label>
                  <input
                    className={INPUT_CLS}
                    type="number"
                    step="0.00001"
                    min="0"
                    placeholder="Rate"
                    value={form.verifiedRatesFromBdt?.[cur] ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        verifiedRatesFromBdt: {
                          ...(p.verifiedRatesFromBdt || {}),
                          [cur]: e.target.value ? Number(e.target.value) : undefined,
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="text-xs text-amber-600 dark:text-amber-400">
          Payment Mode is locked to <strong>Sandbox Mode</strong>. Live gateways must be configured server-side before production billing.
        </div>
        <button type="submit" disabled={busy} className={BTN_PRIMARY}>{busy ? 'Saving...' : 'Save Settings'}</button>
      </div>
    </form>
  );
}

/* =========================================================================
 * IMMUTABLE AUDIT LOGS
 * ========================================================================= */
export function AdminAuditLogsSection({ data }: { data: AdminSnapshot }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Audit Logs</h2>
        <p className="text-xs text-slate-500">Read-only log of Super Admin mutations ({data.auditLogs.length} entries).</p>
      </div>
      <div className={`${CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.auditLogs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-mono text-[11px] font-semibold text-blue-600 dark:text-cyan-400">{l.action}</td>
                  <td className="px-4 py-3">{l.summary}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{l.targetType}/{l.targetId}</td>
                  <td className="px-4 py-3 text-slate-500">{l.actorEmail || l.actorId.slice(0, 8)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-400">{formatDateLocalized(l.createdAt)}</td>
                </tr>
              ))}
              {data.auditLogs.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No audit entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
