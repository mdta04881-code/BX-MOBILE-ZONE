import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { formatMoney } from '../../lib/currency.ts';
import {
  createPayoutRequest,
  createServiceListing,
  fetchProviderById,
  fetchProviderOrders,
  fetchProviderPayouts,
  fetchProviderServices,
  updateOrderStatusWithHistory,
  updateProviderAvailability,
  updateProviderServiceStatus,
} from '../../lib/firestoreApi.ts';
import type {
  OrderRecord,
  PayoutRequestRecord,
  PublicProviderRecord,
  ServiceMode,
  ServiceRecord,
} from '../../types/marketplace.ts';

export type ProviderTab =
  | 'overview'
  | 'services'
  | 'orders'
  | 'earnings'
  | 'payouts'
  | 'availability'
  | 'create';

export function ProviderPanel({
  activeTab,
  onSelectTab,
}: {
  activeTab: ProviderTab;
  onSelectTab: (t: ProviderTab) => void;
}) {
  const {
    firebaseUser,
    profile,
    isAdmin,
    currency,
    categories,
    subcategories,
    navigate,
    refreshCatalog,
    showToast,
  } = useApp();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [listings, setListings] = useState<ServiceRecord[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequestRecord[]>([]);
  const [providerDoc, setProviderDoc] = useState<PublicProviderRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'mobile-accessories');
  const [subcategory, setSubcategory] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [basePriceBdt, setBasePriceBdt] = useState(1500);
  const [deliveryDays, setDeliveryDays] = useState(2);
  const [serviceMode, setServiceMode] = useState<ServiceMode>('remote');
  const [creating, setCreating] = useState(false);

  const [payoutAmount, setPayoutAmount] = useState(1000);
  const [payoutMethod, setPayoutMethod] = useState<PayoutRequestRecord['method']>('bkash');
  const [payoutNote, setPayoutNote] = useState('');

  const matchingSubcats = subcategories.filter((s) => s.categoryId === categoryId);

  const loadData = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [ords, svcs, pays, pdoc] = await Promise.all([
        fetchProviderOrders(firebaseUser.uid),
        fetchProviderServices(firebaseUser.uid),
        fetchProviderPayouts(firebaseUser.uid),
        fetchProviderById(firebaseUser.uid).catch(() => null),
      ]);
      setOrders(ords);
      setListings(svcs);
      setPayouts(pays);
      setProviderDoc(pdoc);
    } catch {
      showToast('Could not load provider workspace.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!firebaseUser) return null;

  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white';

  const completedOrders = orders.filter((o) => o.status === 'completed' || o.status === 'closed');
  const completedRevenueBdt = completedOrders.reduce((sum, o) => sum + o.priceBdt, 0);
  const totalCommissionBdt = completedOrders.reduce((sum, o) => sum + o.commissionBdt, 0);
  const netEarningsBdt = completedRevenueBdt - totalCommissionBdt;

  if (loading) {
    return <div className="h-72 rounded-2xl liquid-glass animate-pulse" />;
  }

  if (activeTab === 'overview') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Assigned Orders', value: orders.length },
            { label: 'My Services', value: listings.length },
            { label: 'Gross Completed', value: formatMoney(completedRevenueBdt, currency) },
            { label: 'Net Earnings', value: formatMoney(netEarningsBdt, currency) },
          ].map((kpi) => (
            <div key={kpi.label} className="liquid-glass rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
              <p className="font-mono font-bold text-2xl text-slate-900 dark:text-white mt-1 tabular-nums">{kpi.value}</p>
            </div>
          ))}
        </div>

        <section className="liquid-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Provider Status</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {providerDoc?.available === false ? 'Currently marked unavailable for new assignments.' : 'Available for new marketplace assignments.'}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => onSelectTab('create')} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
              + New Service Listing
            </button>
            <button type="button" onClick={() => onSelectTab('availability')} className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer">
              Manage Availability
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (activeTab === 'orders') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Assigned Orders</h2>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No assigned orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Item</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-blue-600 dark:text-cyan-400">{ord.orderNumber}</td>
                    <td className="py-3 pr-4 text-slate-900 dark:text-white">{ord.serviceTitle}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">{ord.customerName}</td>
                    <td className="py-3 pr-4 text-xs capitalize text-slate-700 dark:text-slate-200">{ord.status.replace('_', ' ')}</td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap text-xs">
                      <button type="button" onClick={() => navigate({ page: 'track-order', orderNumber: ord.orderNumber })} className="text-blue-600 dark:text-cyan-400 cursor-pointer">Open</button>
                      {ord.status === 'pending' && (
                        <>
                          <button type="button" onClick={async () => { await updateOrderStatusWithHistory(ord.id, 'confirmed', firebaseUser.uid, 'Accepted by provider.'); loadData(); }} className="text-emerald-600 cursor-pointer">Accept</button>
                          <button type="button" onClick={async () => { await updateOrderStatusWithHistory(ord.id, 'rejected', firebaseUser.uid, 'Rejected by provider.'); loadData(); }} className="text-rose-500 cursor-pointer">Reject</button>
                        </>
                      )}
                      {(ord.status === 'confirmed' || ord.status === 'assigned') && (
                        <button type="button" onClick={async () => { await updateOrderStatusWithHistory(ord.id, 'in_progress', firebaseUser.uid, 'Work started.'); loadData(); }} className="text-amber-500 cursor-pointer">Start Work</button>
                      )}
                      {ord.status === 'in_progress' && (
                        <button type="button" onClick={async () => { await updateOrderStatusWithHistory(ord.id, 'completed', firebaseUser.uid, 'Marked completed by provider.'); loadData(); }} className="text-blue-600 dark:text-cyan-400 cursor-pointer">Complete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  if (activeTab === 'services') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">My Services ({listings.length})</h2>
          <button type="button" onClick={() => onSelectTab('create')} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
            + New Service
          </button>
        </div>
        {listings.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No service listings created yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {listings.map((svc) => (
              <div key={svc.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{svc.titleEn}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {svc.subcategory} · {formatMoney(svc.basePriceBdt, currency)} · <span className="capitalize text-blue-600 dark:text-cyan-400">{svc.status}</span>
                  </p>
                </div>
                <div className="flex gap-3 text-xs">
                  {svc.status !== 'inactive' ? (
                    <button type="button" onClick={async () => { await updateProviderServiceStatus(svc.id, 'inactive'); loadData(); refreshCatalog(); }} className="text-amber-500 cursor-pointer">Deactivate</button>
                  ) : (
                    <button type="button" onClick={async () => { await updateProviderServiceStatus(svc.id, 'pending'); loadData(); }} className="text-blue-600 dark:text-cyan-400 cursor-pointer">Resubmit</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (activeTab === 'create') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setCreating(true);
          try {
            await createServiceListing({
              providerId: firebaseUser.uid,
              providerName: profile?.displayName || firebaseUser.displayName || 'Provider',
              categoryId,
              subcategory: subcategory || matchingSubcats[0]?.nameEn || 'General',
              titleEn,
              titleBn,
              descriptionEn,
              basePriceBdt,
              deliveryDays,
              serviceMode,
              country: profile?.country || 'Bangladesh',
              isAdmin,
              packages: [
                { name: 'Standard', priceBdt: basePriceBdt, deliveryDays, summary: descriptionEn.slice(0, 100) },
                { name: 'Pro', priceBdt: Math.round(basePriceBdt * 1.5), deliveryDays: Math.max(1, deliveryDays), summary: 'Priority turnaround and extended support.' },
              ],
            });
            setTitleEn('');
            setTitleBn('');
            setDescriptionEn('');
            showToast(isAdmin ? 'Listing published.' : 'Listing submitted for admin review.');
            await loadData();
            await refreshCatalog();
            onSelectTab('services');
          } catch {
            showToast('Could not create listing. Ensure your provider account is approved.');
          } finally {
            setCreating(false);
          }
        }}
        className="liquid-glass rounded-2xl p-6 space-y-5 max-w-3xl"
      >
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Create New Service Listing</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Category</span>
            <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setSubcategory(''); }} className={inputClass}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Subcategory</span>
            <select value={subcategory} onChange={(e) => setSubcategory(e.target.value)} className={inputClass}>
              {matchingSubcats.map((s) => <option key={s.id} value={s.nameEn}>{s.nameEn}</option>)}
            </select>
          </label>
        </div>
        <input required value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder="Title (English) *" className={inputClass} />
        <input value={titleBn} onChange={(e) => setTitleBn(e.target.value)} placeholder="Title (Bangla, optional)" className={inputClass} />
        <textarea required rows={4} value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} placeholder="Description *" className={inputClass} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input type="number" min={100} value={basePriceBdt} onChange={(e) => setBasePriceBdt(Number(e.target.value))} placeholder="Price (BDT)" className={inputClass} />
          <input type="number" min={1} max={180} value={deliveryDays} onChange={(e) => setDeliveryDays(Number(e.target.value))} placeholder="Delivery Days" className={inputClass} />
          <select value={serviceMode} onChange={(e) => setServiceMode(e.target.value as ServiceMode)} className={inputClass}>
            <option value="remote">Remote</option>
            <option value="in-person">In-person</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </div>
        <button type="submit" disabled={creating} className="px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer">
          {creating ? 'Saving...' : 'Submit Listing'}
        </button>
      </form>
    );
  }

  if (activeTab === 'earnings') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Earnings &amp; Commission Summary</h2>
        <p className="text-xs text-amber-600 dark:text-amber-400">Totals reflect Sandbox Mode orders until live merchant payments are enabled.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Gross Completed</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums">{formatMoney(completedRevenueBdt, currency)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Platform Commission</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums text-rose-500">{formatMoney(totalCommissionBdt, currency)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs text-slate-500">Net Provider Earnings</p>
            <p className="font-mono text-2xl font-bold mt-1 tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(netEarningsBdt, currency)}</p>
          </div>
        </div>
        {completedOrders.length > 0 && (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {completedOrders.map((o) => (
              <div key={o.id} className="py-3 flex justify-between gap-3">
                <span className="font-mono text-xs text-blue-600 dark:text-cyan-400">{o.orderNumber} · {o.serviceTitle}</span>
                <span className="font-mono text-xs tabular-nums">{formatMoney(o.priceBdt - o.commissionBdt, currency)} net</span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (activeTab === 'payouts') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Payout Requests</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await createPayoutRequest({
              providerId: firebaseUser.uid,
              providerName: profile?.displayName || firebaseUser.displayName || 'Provider',
              amountBdt: payoutAmount,
              method: payoutMethod,
              accountNote: payoutNote,
            });
            setPayoutNote('');
            showToast('Payout request submitted.');
            loadData();
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-slate-200 dark:border-slate-800 pb-6"
        >
          <input type="number" min={100} value={payoutAmount} onChange={(e) => setPayoutAmount(Number(e.target.value))} placeholder="Amount (BDT)" className={inputClass} />
          <select value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value as PayoutRequestRecord['method'])} className={inputClass}>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="rocket">Rocket</option>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="international_wire">International Wire</option>
          </select>
          <input required value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} placeholder="Account reference note" className={inputClass} />
          <button type="submit" className="sm:col-span-3 justify-self-start px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer">Request Payout</button>
        </form>
        <div className="space-y-2">
          {payouts.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No payout requests yet.</p>
          ) : (
            payouts.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 py-2.5 text-sm">
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">৳{p.amountBdt.toLocaleString()} · {p.method}</span>
                <span className="text-xs text-blue-600 dark:text-cyan-400 capitalize">{p.status}</span>
              </div>
            ))
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="liquid-glass rounded-2xl p-6 space-y-5 max-w-2xl">
      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Provider Availability</h2>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Control whether your verified profile is open for new orders and admin assignments.
      </p>
      {!providerDoc ? (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          No verified provider profile document exists yet for this account. Availability can be toggled once approved in the Providers directory.
        </p>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-4">
          <div>
            <p className="font-semibold text-sm text-slate-900 dark:text-white">{providerDoc.businessName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {providerDoc.available ? 'Open and accepting orders' : 'Paused — hidden from new assignments'}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const next = !providerDoc.available;
              await updateProviderAvailability(providerDoc.id, next);
              setProviderDoc({ ...providerDoc, available: next });
              showToast(next ? 'Marked Available.' : 'Marked Unavailable.');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              providerDoc.available ? 'bg-emerald-600 text-white' : 'bg-slate-600 text-white'
            }`}
          >
            {providerDoc.available ? 'Available' : 'Unavailable'}
          </button>
        </div>
      )}
    </section>
  );
}
