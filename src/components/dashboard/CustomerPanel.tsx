import React, { useCallback, useEffect, useState } from 'react';
import { Heart, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { formatMoney, SUPPORTED_COUNTRIES, SUPPORTED_CURRENCIES } from '../../lib/currency.ts';
import {
  addUserAddress,
  addUserDevice,
  createRefundRequest,
  createSupportTicket,
  deleteUserAddress,
  deleteUserDevice,
  fetchCustomerOrders,
  fetchCustomerPayments,
  fetchCustomerRefunds,
  fetchMySupportTickets,
  fetchUserAddresses,
  fetchUserDevices,
  fetchUserNotifications,
  fetchUserWishlist,
  markNotificationRead,
  removeFromWishlist,
  submitOrderReview,
  updateOrderStatusWithHistory,
  updateUserPreferences,
} from '../../lib/firestoreApi.ts';
import type {
  CurrencyCode,
  NotificationRecord,
  OrderRecord,
  PaymentRecord,
  RefundRecord,
  SavedAddressRecord,
  SavedDeviceRecord,
  SupportTicketRecord,
  WishlistItemRecord,
} from '../../types/marketplace.ts';

export type CustomerTab =
  | 'overview'
  | 'orders'
  | 'payments'
  | 'wishlist'
  | 'profile'
  | 'addresses'
  | 'devices'
  | 'notifications'
  | 'support';

export function CustomerPanel({
  activeTab,
  onSelectTab,
}: {
  activeTab: CustomerTab;
  onSelectTab: (t: CustomerTab) => void;
}) {
  const {
    firebaseUser,
    profile,
    currency,
    setCurrency,
    language,
    setLanguage,
    navigate,
    refreshProfile,
    showToast,
  } = useApp();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItemRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [addresses, setAddresses] = useState<SavedAddressRecord[]>([]);
  const [devices, setDevices] = useState<SavedDeviceRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [country, setCountry] = useState(profile?.country ?? 'Bangladesh');

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrCity, setAddrCity] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCountry, setAddrCountry] = useState('Bangladesh');

  const [devBrand, setDevBrand] = useState('');
  const [devModel, setDevModel] = useState('');
  const [devOs, setDevOs] = useState('');

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketOrderId, setTicketOrderId] = useState('');

  const [refundOrder, setRefundOrder] = useState<OrderRecord | null>(null);
  const [refundReason, setRefundReason] = useState('');

  const [reviewOrder, setReviewOrder] = useState<OrderRecord | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadData = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [ords, wish, pays, refs, addrs, devs, notifs, tks] = await Promise.all([
        fetchCustomerOrders(firebaseUser.uid),
        fetchUserWishlist(firebaseUser.uid),
        fetchCustomerPayments(firebaseUser.uid),
        fetchCustomerRefunds(firebaseUser.uid),
        fetchUserAddresses(firebaseUser.uid),
        fetchUserDevices(firebaseUser.uid),
        fetchUserNotifications(firebaseUser.uid),
        fetchMySupportTickets(firebaseUser.uid),
      ]);
      setOrders(ords);
      setWishlist(wish);
      setPayments(pays);
      setRefunds(refs);
      setAddresses(addrs);
      setDevices(devs);
      setNotifications(notifs);
      setTickets(tks);
    } catch {
      showToast('Some account records could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPhone(profile.phone ?? '');
      setCountry(profile.country ?? 'Bangladesh');
    }
  }, [profile]);

  if (!firebaseUser) return null;

  const inputClass =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white';

  const activeOrders = orders.filter((o) => !['closed', 'cancelled', 'rejected', 'refunded'].includes(o.status));
  const totalSpentBdt = orders
    .filter((o) => !['cancelled', 'rejected', 'refunded'].includes(o.status))
    .reduce((sum, o) => sum + o.priceBdt, 0);

  if (loading) {
    return <div className="h-72 rounded-2xl liquid-glass animate-pulse" />;
  }

  if (activeTab === 'overview') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Orders', value: orders.length },
            { label: 'Active Orders', value: activeOrders.length },
            { label: 'Saved Wishlist', value: wishlist.length },
            { label: 'Total Spent (Sandbox)', value: formatMoney(totalSpentBdt, currency) },
          ].map((kpi) => (
            <div key={kpi.label} className="liquid-glass rounded-xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
              <p className="font-mono font-bold text-2xl text-slate-900 dark:text-white mt-1 tabular-nums">{kpi.value}</p>
            </div>
          ))}
        </div>

        <section className="liquid-glass rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Recent Orders</h2>
            <button type="button" onClick={() => onSelectTab('orders')} className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer">
              View all orders
            </button>
          </div>
          {orders.length === 0 ? (
            <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">You have not placed any orders yet.</p>
              <button type="button" onClick={() => navigate({ page: 'services' })} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
              {orders.slice(0, 5).map((ord) => (
                <div key={ord.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{ord.serviceTitle}</p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{ord.orderNumber} · {ord.status.replace('_', ' ')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums">{formatMoney(ord.priceBdt, currency)}</span>
                    <button type="button" onClick={() => navigate({ page: 'track-order', orderNumber: ord.orderNumber })} className="text-xs text-blue-600 dark:text-cyan-400 cursor-pointer">
                      Track
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button type="button" onClick={() => onSelectTab('profile')} className="liquid-glass rounded-xl p-4 text-left hover:border-blue-500/50 cursor-pointer">
            <p className="font-semibold text-sm text-slate-900 dark:text-white">Profile &amp; Preferences</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage contact info, currency &amp; language.</p>
          </button>
          <button type="button" onClick={() => onSelectTab('devices')} className="liquid-glass rounded-xl p-4 text-left hover:border-blue-500/50 cursor-pointer">
            <p className="font-semibold text-sm text-slate-900 dark:text-white">Saved Devices ({devices.length})</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Store phones &amp; tablets for faster servicing.</p>
          </button>
          <button type="button" onClick={() => onSelectTab('support')} className="liquid-glass rounded-xl p-4 text-left hover:border-blue-500/50 cursor-pointer">
            <p className="font-semibold text-sm text-slate-900 dark:text-white">Support &amp; Disputes ({tickets.length})</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Open tickets or ask about any order.</p>
          </button>
        </div>
      </div>
    );
  }

  if (activeTab === 'orders') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">My Orders &amp; Tracking</h2>
          <button type="button" onClick={() => navigate({ page: 'services' })} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer">
            Browse Catalog
          </button>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-6">No orders placed yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Item</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4 text-right">Amount</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3.5 pr-4 font-mono text-xs text-blue-600 dark:text-cyan-400 whitespace-nowrap">{ord.orderNumber}</td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-900 dark:text-white">{ord.serviceTitle}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{ord.providerName} · {ord.packageName}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs capitalize text-slate-700 dark:text-slate-200 whitespace-nowrap">{ord.status.replace('_', ' ')}</td>
                    <td className="py-3.5 pr-4 text-right font-mono text-xs text-slate-900 dark:text-white tabular-nums whitespace-nowrap">{formatMoney(ord.priceBdt, currency)}</td>
                    <td className="py-3.5 text-right whitespace-nowrap space-x-2 text-xs">
                      <button type="button" onClick={() => navigate({ page: 'track-order', orderNumber: ord.orderNumber })} className="text-blue-600 dark:text-cyan-400 cursor-pointer">Track</button>
                      {ord.status === 'pending' && (
                        <button type="button" onClick={async () => { await updateOrderStatusWithHistory(ord.id, 'cancelled', firebaseUser.uid, 'Cancelled by customer.'); loadData(); }} className="text-rose-500 cursor-pointer">Cancel</button>
                      )}
                      {ord.status === 'completed' && (
                        <>
                          <button type="button" onClick={async () => { await updateOrderStatusWithHistory(ord.id, 'closed', firebaseUser.uid, 'Closed by customer.'); loadData(); }} className="text-emerald-600 dark:text-emerald-400 cursor-pointer">Close</button>
                          <button type="button" onClick={() => setReviewOrder(ord)} className="text-amber-500 cursor-pointer">Review</button>
                        </>
                      )}
                      {!['cancelled', 'rejected', 'refunded'].includes(ord.status) && (
                        <button type="button" onClick={() => setRefundOrder(ord)} className="text-slate-500 hover:text-rose-500 cursor-pointer">Refund</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {refundOrder && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await createRefundRequest({ orderId: refundOrder.id, customerId: firebaseUser.uid, amountBdt: refundOrder.priceBdt, reason: refundReason });
              setRefundOrder(null);
              setRefundReason('');
              showToast('Refund request submitted.');
              loadData();
            }}
            className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-3"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Request refund for {refundOrder.orderNumber}</h3>
            <textarea required rows={2} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Explain why you are requesting a refund..." className={inputClass} />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">Submit Request</button>
              <button type="button" onClick={() => setRefundOrder(null)} className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">Cancel</button>
            </div>
          </form>
        )}

        {reviewOrder && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await submitOrderReview({
                orderId: reviewOrder.id,
                serviceId: reviewOrder.serviceId,
                providerId: reviewOrder.providerId,
                customerId: firebaseUser.uid,
                customerName: profile?.displayName || firebaseUser.displayName || 'Customer',
                rating: reviewRating,
                comment: reviewComment,
              });
              setReviewOrder(null);
              setReviewComment('');
              showToast('Review submitted.');
            }}
            className="rounded-xl border border-slate-300 dark:border-slate-700 p-4 space-y-3"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Review {reviewOrder.orderNumber}</h3>
            <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))} className={inputClass}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <textarea required rows={3} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} placeholder="Share honest feedback..." className={inputClass} />
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">Submit Review</button>
              <button type="button" onClick={() => setReviewOrder(null)} className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer">Cancel</button>
            </div>
          </form>
        )}
      </section>
    );
  }

  if (activeTab === 'wishlist') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">My Wishlist</h2>
        {wishlist.length === 0 ? (
          <div className="py-10 text-center space-y-2 text-slate-500 dark:text-slate-400">
            <Heart className="w-8 h-8 mx-auto opacity-50" />
            <p className="text-sm">No saved products or services yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {wishlist.map((w) => (
              <div key={w.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(w.itemType === 'product' ? { page: 'product-detail', productId: w.itemId } : { page: 'service-detail', serviceId: w.itemId })}
                  className="text-left min-w-0 cursor-pointer"
                >
                  <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{w.title}</p>
                  <p className="text-xs text-blue-600 dark:text-cyan-400 tabular-nums">{formatMoney(w.priceBdt, currency)} · {w.itemType}</p>
                </button>
                <button type="button" onClick={async () => { await removeFromWishlist(firebaseUser.uid, w.id); loadData(); }} className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer" aria-label="Remove">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (activeTab === 'payments') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Payments &amp; Refunds (Sandbox)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">All records reflect Sandbox Mode transactions — no live charges processed.</p>
        </div>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No payment records yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {payments.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs text-blue-600 dark:text-cyan-400">{p.reference || p.orderId}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.method.replace('_', ' ')}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">{formatMoney(p.amountBdt, currency)}</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 capitalize">{p.status.replace('_', ' ')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Refund Requests</h3>
          {refunds.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No refund requests submitted.</p>
          ) : (
            refunds.map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-mono text-xs text-blue-600 dark:text-cyan-400">{r.orderId}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{r.reason}</p>
                </div>
                <span className="text-xs font-semibold capitalize text-amber-600 dark:text-amber-400">{r.status}</span>
              </div>
            ))
          )}
        </div>
      </section>
    );
  }

  if (activeTab === 'profile') {
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await updateUserPreferences(firebaseUser.uid, { displayName, phone, country, language, currency });
          await refreshProfile();
          showToast('Profile updated.');
        }}
        className="liquid-glass rounded-2xl p-6 space-y-5"
      >
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Profile &amp; Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Display Name</span>
            <input required value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">International Phone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880 1XXX-XXXXXX" className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Country</span>
            <select value={country} onChange={(e) => setCountry(e.target.value)} className={inputClass}>
              {SUPPORTED_COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Preferred Currency</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className={inputClass}>
              {SUPPORTED_CURRENCIES.map((cur) => <option key={cur} value={cur}>{cur}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="text-slate-600 dark:text-slate-300">Language</span>
            <select value={language} onChange={(e) => setLanguage(e.target.value as 'en' | 'bn')} className={inputClass}>
              <option value="en">English</option>
              <option value="bn">বাংলা</option>
            </select>
          </label>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium cursor-pointer">Save Changes</button>
      </form>
    );
  }

  if (activeTab === 'addresses') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Saved Addresses</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await addUserAddress(firebaseUser.uid, { label: addrLabel, country: addrCountry, city: addrCity, street: addrStreet });
            setAddrCity('');
            setAddrStreet('');
            showToast('Address saved.');
            loadData();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-b border-slate-200 dark:border-slate-800 pb-6"
        >
          <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label" className={inputClass} />
          <input required value={addrCountry} onChange={(e) => setAddrCountry(e.target.value)} placeholder="Country" className={inputClass} />
          <input required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City" className={inputClass} />
          <input required value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} placeholder="Street address" className={inputClass} />
          <button type="submit" className="sm:col-span-2 justify-self-start px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer">Save Address</button>
        </form>
        <div className="space-y-3">
          {addresses.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-4 border-b border-slate-200/70 dark:border-slate-800/70 pb-3">
              <div className="text-sm">
                <p className="font-medium text-slate-900 dark:text-white">{a.label}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{a.street}, {a.city}, {a.country}</p>
              </div>
              <button type="button" onClick={async () => { await deleteUserAddress(firebaseUser.uid, a.id); loadData(); }} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (activeTab === 'devices') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-6">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Saved Devices</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await addUserDevice(firebaseUser.uid, { brand: devBrand, model: devModel, osVersion: devOs });
            setDevBrand('');
            setDevModel('');
            setDevOs('');
            showToast('Device added.');
            loadData();
          }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-slate-200 dark:border-slate-800 pb-6"
        >
          <input required value={devBrand} onChange={(e) => setDevBrand(e.target.value)} placeholder="Brand" className={inputClass} />
          <input required value={devModel} onChange={(e) => setDevModel(e.target.value)} placeholder="Model" className={inputClass} />
          <input value={devOs} onChange={(e) => setDevOs(e.target.value)} placeholder="OS Version" className={inputClass} />
          <button type="submit" className="sm:col-span-3 justify-self-start px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer">Save Device</button>
        </form>
        <div className="space-y-3">
          {devices.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-4 border-b border-slate-200/70 dark:border-slate-800/70 pb-3">
              <div className="text-sm">
                <p className="font-medium text-slate-900 dark:text-white">{d.brand} {d.model}</p>
                {d.osVersion && <p className="text-xs text-slate-500 dark:text-slate-400">{d.osVersion}</p>}
              </div>
              <button type="button" onClick={async () => { await deleteUserDevice(firebaseUser.uid, d.id); loadData(); }} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (activeTab === 'notifications') {
    return (
      <section className="liquid-glass rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Notifications</h2>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No notifications yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {notifications.map((n) => (
              <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                <div>
                  <p className={`text-sm font-medium ${n.read ? 'text-slate-500' : 'text-slate-900 dark:text-white'}`}>{n.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{n.message}</p>
                </div>
                {!n.read && (
                  <button type="button" onClick={async () => { await markNotificationRead(firebaseUser.uid, n.id); loadData(); }} className="text-xs text-blue-600 dark:text-cyan-400 cursor-pointer">
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="liquid-glass rounded-2xl p-6 space-y-6">
      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Support Tickets &amp; Disputes</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await createSupportTicket({
            ownerId: firebaseUser.uid,
            ownerName: profile?.displayName || firebaseUser.displayName || 'Customer',
            orderId: ticketOrderId || undefined,
            type: ticketOrderId ? 'dispute' : 'support',
            subject: ticketSubject,
            message: ticketMessage,
          });
          setTicketSubject('');
          setTicketMessage('');
          setTicketOrderId('');
          showToast('Support ticket created.');
          loadData();
        }}
        className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6"
      >
        <input value={ticketOrderId} onChange={(e) => setTicketOrderId(e.target.value)} placeholder="Order number (optional)" className={inputClass} />
        <input required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className={inputClass} />
        <textarea required rows={3} value={ticketMessage} onChange={(e) => setTicketMessage(e.target.value)} placeholder="Describe your request..." className={inputClass} />
        <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer">Submit Ticket</button>
      </form>
      <div className="space-y-3">
        {tickets.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No support tickets submitted.</p>
        ) : (
          tickets.map((tk) => (
            <div key={tk.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-medium text-slate-900 dark:text-white">{tk.subject}</p>
                <span className="text-xs text-blue-600 dark:text-cyan-400 capitalize">{tk.status.replace('_', ' ')}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">{tk.message}</p>
              {tk.adminResponse && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                  Admin response: {tk.adminResponse}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
