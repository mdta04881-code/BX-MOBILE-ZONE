import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Plus,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import {
  addUserAddress,
  createRefundRequest,
  createSupportTicket,
  deleteUserAddress,
  fetchCustomerDeposits,
  fetchCustomerOrders,
  fetchCustomerPayments,
  fetchCustomerRefunds,
  fetchMySupportTickets,
  fetchOrderByIdForUser,
  fetchOrderHistory,
  fetchOrderItems,
  fetchOrderMessages,
  fetchUserAddresses,
  fetchUserNotifications,
  fetchUserWishlist,
  markNotificationRead,
  removeFromWishlist,
  sendOrderMessage,
  submitOrderReview,
  updateOrderStatusWithHistory,
  updateUserPreferences,
} from '../lib/firestoreApi.ts';
import { downloadDepositReceiptHtml, getPaymentMethodLabel } from '../components/BdPaymentCheckout.tsx';
import { formatDateLocalized, formatMoney, SUPPORTED_COUNTRIES, SUPPORTED_CURRENCIES } from '../lib/currency.ts';
import { sendResetEmail } from '../lib/firebase.ts';
import type {
  AccountSection,
  CurrencyCode,
  NotificationRecord,
  OrderHistoryRecord,
  OrderItemSnapshotRecord,
  OrderMessageRecord,
  OrderRecord,
  PaymentRecord,
  RefundRecord,
  SavedAddressRecord,
  SupportTicketRecord,
  WalletDepositRecord,
  WishlistItemRecord,
} from '../types/marketplace.ts';

/**
 * PURE CUSTOMER ACCOUNT PORTAL (/account/*)
 * Contains ZERO Super Admin links, ZERO admin role selectors, and ZERO internal management controls.
 */
export function CustomerAccountPage({ section, orderId }: { section: AccountSection; orderId?: string }) {
  const {
    firebaseUser,
    profile,
    authReady,
    currency,
    language,
    settings,
    setCurrency,
    setLanguage,
    refreshProfile,
    navigate,
    signOut,
    showToast,
  } = useApp();
  const { itemCount } = useCart();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [deposits, setDeposits] = useState<WalletDepositRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItemRecord[]>([]);
  const [addresses, setAddresses] = useState<SavedAddressRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Order detail state
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItemSnapshotRecord[]>([]);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryRecord[]>([]);
  const [orderMessages, setOrderMessages] = useState<OrderMessageRecord[]>([]);
  const [msgText, setMsgText] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  // Forms
  const [dispName, setDispName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrCity, setAddrCity] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  const loadAll = async (uid: string) => {
    setLoading(true);
    try {
      const [o, p, dp, r, w, a, n, tks] = await Promise.all([
        fetchCustomerOrders(uid),
        fetchCustomerPayments(uid),
        fetchCustomerDeposits(uid),
        fetchCustomerRefunds(uid),
        fetchUserWishlist(uid),
        fetchUserAddresses(uid),
        fetchUserNotifications(uid),
        fetchMySupportTickets(uid),
      ]);
      setOrders(o);
      setPayments(p);
      setDeposits(dp);
      setRefunds(r);
      setWishlist(w);
      setAddresses(a);
      setNotifications(n);
      setTickets(tks);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (firebaseUser) {
      setDispName(profile?.displayName || firebaseUser.displayName || '');
      setPhone(profile?.phone || '');
      setCountry(profile?.country || 'Bangladesh');
      loadAll(firebaseUser.uid);
    }
  }, [firebaseUser, profile?.displayName, profile?.phone, profile?.country]);

  useEffect(() => {
    if (!firebaseUser || section !== 'order-detail' || !orderId) return;
    Promise.all([
      fetchOrderByIdForUser(orderId),
      fetchOrderItems(orderId, firebaseUser.uid),
      fetchOrderHistory(orderId),
      fetchOrderMessages(orderId),
    ]).then(([ord, its, hist, msgs]) => {
      setActiveOrder(ord && ord.customerId === firebaseUser.uid ? ord : null);
      setOrderItems(its);
      setOrderHistory(hist);
      setOrderMessages(msgs);
    });
  }, [firebaseUser, section, orderId]);

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="liquid-glass rounded-2xl h-96 animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="liquid-glass rounded-2xl p-8 space-y-4">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Sign in to view your account
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Access your orders, wishlist, saved addresses, notifications, and support requests.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (section === 'cart') {
    navigate({ page: 'cart' }, { replace: true });
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: Array<{ id: AccountSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'wallet', label: 'Wallet & Deposit', icon: <Wallet className="w-4 h-4" />, badge: deposits.filter((d) => d.status === 'pending').length || undefined },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" />, badge: orders.length || undefined },
    { id: 'wishlist', label: 'Wishlist', icon: <Heart className="w-4 h-4" />, badge: wishlist.length || undefined },
    { id: 'cart', label: 'Cart', icon: <ShoppingCart className="w-4 h-4" />, badge: itemCount || undefined },
    { id: 'addresses', label: 'Addresses', icon: <MapPin className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount || undefined },
    { id: 'support', label: 'Support', icon: <LifeBuoy className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
    { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserPreferences(firebaseUser.uid, { displayName: dispName, phone, country, language, currency });
    await refreshProfile();
    showToast('Profile saved.');
  };

  const handleAddAddr = async (e: React.FormEvent) => {
    e.preventDefault();
    await addUserAddress(firebaseUser.uid, { label: addrLabel, country, city: addrCity, street: addrStreet, phone: addrPhone });
    setAddrCity('');
    setAddrStreet('');
    setAddrPhone('');
    setAddresses(await fetchUserAddresses(firebaseUser.uid));
    showToast('Address saved.');
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await createSupportTicket({
      ownerId: firebaseUser.uid,
      ownerName: profile?.displayName || firebaseUser.displayName || 'Customer',
      type: 'support',
      subject: ticketSubject,
      message: ticketMsg,
    });
    setTicketSubject('');
    setTicketMsg('');
    setTickets(await fetchMySupportTickets(firebaseUser.uid));
    showToast('Support ticket submitted.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 liquid-glass rounded-2xl p-4 space-y-4 lg:sticky lg:top-24">
          <div className="px-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Customer Account</p>
            <h1 className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
              {profile?.displayName || firebaseUser.displayName || 'Customer'}
            </h1>
            <p className="text-xs text-slate-500 truncate">{firebaseUser.email}</p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = section === item.id || (section === 'order-detail' && item.id === 'orders');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    item.id === 'cart'
                      ? navigate({ page: 'cart' })
                      : navigate({ page: 'account', section: item.id })
                  }
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className={`text-[11px] font-semibold tabular-nums ${active ? 'text-white/90' : 'text-slate-400'}`}>
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => signOut({ page: 'home' })}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer border-t border-slate-200 dark:border-slate-800 pt-3"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-9 space-y-6">
          {loading && <div className="liquid-glass rounded-2xl h-64 animate-pulse" />}

          {!loading && section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Wallet Balance', value: formatMoney(profile?.walletBalanceBdt ?? 0, currency, settings) },
                  { label: 'Orders', value: orders.length },
                  { label: 'Deposits', value: deposits.length },
                  { label: 'Open Tickets', value: tickets.filter((x) => x.status !== 'closed').length },
                ].map((stat) => (
                  <div key={stat.label} className="liquid-glass rounded-xl p-4 space-y-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                    <p className="font-display font-bold text-2xl text-slate-900 dark:text-white tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="liquid-glass rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'account', section: 'orders' })}
                    className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">You have not placed any orders yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs text-blue-600 dark:text-cyan-400">{o.orderNumber}</p>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">{o.serviceTitle}</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-xs capitalize text-slate-500 dark:text-slate-400">
                            {o.status.replace(/_/g, ' ')}
                          </span>
                          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                            {formatMoney(o.priceBdt, currency, settings)}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'account', section: 'order-detail', orderId: o.id })}
                            className="text-xs font-semibold text-blue-600 dark:text-cyan-400 cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {!loading && section === 'wallet' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
                    {language === 'bn' ? 'আমার ওয়ালেট ব্যালেন্স' : 'My Wallet Balance'}
                  </p>
                  <p className="font-display font-bold text-3xl text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(profile?.walletBalanceBdt ?? 0, currency, settings)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'bn'
                      ? 'অনুমোদিত ডিপোজিট সরাসরি আপনার ব্যালেন্সে যোগ হয়।'
                      : 'Verified deposits are credited directly to your wallet balance.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'deposit' })}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {language === 'bn' ? 'ব্যালেন্স ডিপোজিট করুন' : 'Deposit Funds'}
                </button>
              </div>

              <div className="liquid-glass rounded-2xl p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {language === 'bn' ? 'ডিপোজিট ইতিহাস' : 'Deposit History'}
                </h2>
                {deposits.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {language === 'bn' ? 'এখনো কোনো ডিপোজিট রিকোয়েস্ট নেই।' : 'You have not submitted any deposit requests yet.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2 pr-3">Deposit #</th>
                          <th className="py-2 pr-3">Method</th>
                          <th className="py-2 pr-3">TrxID</th>
                          <th className="py-2 pr-3">Amount</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Receipt</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
                        {deposits.map((d) => (
                          <tr key={d.id}>
                            <td className="py-3 pr-3 font-mono font-semibold text-blue-600 dark:text-cyan-400">
                              {d.depositNumber}
                              <div className="text-[10px] font-sans font-normal text-slate-500">
                                {formatDateLocalized(d.createdAt, language)}
                              </div>
                            </td>
                            <td className="py-3 pr-3">{getPaymentMethodLabel(d.method)}</td>
                            <td className="py-3 pr-3 font-mono">
                              <div>{d.trxId || '—'}</div>
                              {d.senderNumber && <div className="text-[10px] text-slate-500">{d.senderNumber}</div>}
                            </td>
                            <td className="py-3 pr-3 font-mono font-bold tabular-nums">
                              {formatMoney(d.amountBdt, currency, settings)}
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                  d.status === 'approved'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                    : d.status === 'rejected'
                                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                }`}
                              >
                                {d.status}
                              </span>
                              {d.adminNote && <div className="text-[10px] text-slate-500 mt-1">{d.adminNote}</div>}
                            </td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  downloadDepositReceiptHtml({
                                    depositNumber: d.depositNumber,
                                    paymentMethod: d.method,
                                    amountBdt: d.amountBdt,
                                    senderNumber: d.senderNumber,
                                    trxId: d.trxId,
                                    customerName: d.customerName || profile?.displayName || 'Customer',
                                    status: d.status,
                                    date: formatDateLocalized(d.createdAt, 'en'),
                                  })
                                }
                                className="inline-flex items-center gap-1 text-blue-600 dark:text-cyan-400 hover:underline font-semibold cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" /> HTML
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {!loading && section === 'orders' && (
            <div className="space-y-6">
              <div className="liquid-glass rounded-2xl p-6 space-y-4">
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">My Orders</h2>
                {orders.length === 0 ? (
                  <div className="text-sm text-slate-500 space-y-3">
                    <p>No orders yet.</p>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'shop' })}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Explore Shop
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2 pr-3">Order</th>
                          <th className="py-2 pr-3">Item</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 pr-3">Total</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                        {orders.map((o) => (
                          <tr key={o.id}>
                            <td className="py-3 pr-3 font-mono text-xs text-blue-600 dark:text-cyan-400">{o.orderNumber}</td>
                            <td className="py-3 pr-3 text-slate-900 dark:text-white">{o.serviceTitle}</td>
                            <td className="py-3 pr-3 capitalize text-xs text-slate-600 dark:text-slate-300">{o.status.replace(/_/g, ' ')}</td>
                            <td className="py-3 pr-3 font-mono tabular-nums">{formatMoney(o.priceBdt, currency, settings)}</td>
                            <td className="py-3">
                              <button
                                type="button"
                                onClick={() => navigate({ page: 'account', section: 'order-detail', orderId: o.id })}
                                className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="liquid-glass rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">Payment History (Sandbox)</h3>
                {payments.length === 0 ? (
                  <p className="text-xs text-slate-500">No payment records yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {payments.map((p) => (
                      <div key={p.id} className="py-2.5 flex justify-between gap-2">
                        <span className="font-mono">{p.reference || p.orderNumber || p.orderId}</span>
                        <span className="capitalize">{p.method.replace(/_/g, ' ')} · {p.status.replace(/_/g, ' ')}</span>
                        <span className="font-mono font-semibold tabular-nums">{formatMoney(p.amountBdt, currency, settings)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {refunds.length > 0 && (
                <div className="liquid-glass rounded-2xl p-6 space-y-3">
                  <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">Refund Requests</h3>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {refunds.map((r) => (
                      <div key={r.id} className="py-2.5 flex justify-between gap-2">
                        <span>{r.orderNumber || r.orderId} — {r.reason}</span>
                        <span className="capitalize font-semibold">{r.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'order-detail' && (
            <div className="space-y-6">
              {!activeOrder ? (
                <div className="liquid-glass rounded-2xl p-8 text-sm text-slate-500">
                  Order not found or inaccessible.
                </div>
              ) : (
                <>
                  <div className="liquid-glass rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                      <div>
                        <p className="font-mono text-xs text-blue-600 dark:text-cyan-400">{activeOrder.orderNumber}</p>
                        <h2 className="font-display font-bold text-2xl text-slate-900 dark:text-white">{activeOrder.serviceTitle}</h2>
                        <p className="text-xs text-slate-500 mt-1">{formatDateLocalized(activeOrder.createdAt, language)}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold capitalize text-blue-600 dark:text-cyan-400">
                          {activeOrder.status.replace(/_/g, ' ')}
                        </span>
                        <p className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                          {formatMoney(activeOrder.priceBdt, currency, settings)}
                        </p>
                      </div>
                    </div>

                    {orderItems.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Items Snapshot</h3>
                        {orderItems.map((it) => (
                          <div key={it.id} className="flex justify-between text-sm">
                            <span>{it.titleSnapshot} {it.variantSnapshot ? `(${it.variantSnapshot})` : ''} ×{it.quantity}</span>
                            <span className="font-mono tabular-nums">{formatMoney(it.subtotalBdt, currency, settings)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeOrder.status === 'pending' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateOrderStatusWithHistory(activeOrder.id, 'cancelled', 'Cancelled by customer.', firebaseUser.uid);
                          showToast('Order cancelled.');
                          loadAll(firebaseUser.uid);
                          setActiveOrder({ ...activeOrder, status: 'cancelled' });
                        }}
                        className="rounded-lg border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                      >
                        Cancel Pending Order
                      </button>
                    )}

                    {activeOrder.adminCustomerNote && (
                      <div className="rounded-lg bg-blue-500/10 border border-blue-500/25 p-3 text-xs">
                        <strong>Store Note:</strong> {activeOrder.adminCustomerNote}
                      </div>
                    )}
                  </div>

                  {/* History & Messages */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="liquid-glass rounded-2xl p-5 space-y-3">
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">Timeline</h3>
                      <ol className="space-y-2.5 border-l border-slate-300 dark:border-slate-700 pl-3.5 text-xs">
                        {orderHistory.map((h) => (
                          <li key={h.id}>
                            <p className="font-semibold capitalize text-slate-900 dark:text-white">{h.status.replace(/_/g, ' ')}</p>
                            <p className="text-slate-500">{h.note}</p>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="liquid-glass rounded-2xl p-5 space-y-3">
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">Messages</h3>
                      <div className="space-y-2 max-h-56 overflow-y-auto">
                        {orderMessages.map((m) => (
                          <div key={m.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs">
                            <p className="font-semibold">{m.senderName}</p>
                            <p className="text-slate-600 dark:text-slate-300">{m.body}</p>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!msgText.trim()) return;
                          await sendOrderMessage(activeOrder.id, firebaseUser.uid, profile?.displayName || 'Customer', 'customer', msgText);
                          setMsgText('');
                          setOrderMessages(await fetchOrderMessages(activeOrder.id));
                        }}
                        className="flex gap-2"
                      >
                        <input
                          value={msgText}
                          onChange={(e) => setMsgText(e.target.value)}
                          placeholder="Ask a question..."
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                        />
                        <button type="submit" className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                          Send
                        </button>
                      </form>
                    </div>
                  </div>

                  {/* Refund & Review */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await createRefundRequest({
                          orderId: activeOrder.id,
                          orderNumber: activeOrder.orderNumber,
                          customerId: firebaseUser.uid,
                          amountBdt: activeOrder.priceBdt,
                          reason: refundReason,
                        });
                        setRefundReason('');
                        showToast('Refund request submitted.');
                        setRefunds(await fetchCustomerRefunds(firebaseUser.uid));
                      }}
                      className="liquid-glass rounded-2xl p-5 space-y-3"
                    >
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">Request Refund</h3>
                      <textarea
                        required
                        rows={2}
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        placeholder="Describe reason for refund request..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                      />
                      <button type="submit" className="rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-4 py-2 text-xs font-semibold cursor-pointer">
                        Submit Refund Request
                      </button>
                    </form>

                    {['completed', 'closed'].includes(activeOrder.status) && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await submitOrderReview({
                            orderId: activeOrder.id,
                            itemId: activeOrder.serviceId,
                            itemType: orderItems[0]?.itemType === 'service' ? 'service' : 'product',
                            customerId: firebaseUser.uid,
                            customerName: profile?.displayName || 'Customer',
                            rating: reviewRating,
                            comment: reviewComment,
                          });
                          setReviewComment('');
                          showToast('Review submitted. Thank you!');
                        }}
                        className="liquid-glass rounded-2xl p-5 space-y-3"
                      >
                        <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">Leave a Review</h3>
                        <select
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                          ))}
                        </select>
                        <textarea
                          required
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share your honest experience..."
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                        />
                        <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                          Submit Review
                        </button>
                      </form>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {!loading && section === 'wishlist' && (
            <div className="liquid-glass rounded-2xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">My Wishlist</h2>
              {wishlist.length === 0 ? (
                <p className="text-sm text-slate-500">No saved items yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlist.map((w) => (
                    <div key={w.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              w.itemType === 'service'
                                ? { page: 'service-detail', slug: w.itemId }
                                : { page: 'product-detail', slug: w.itemId },
                            )
                          }
                          className="font-semibold text-sm text-slate-900 dark:text-white hover:text-blue-600 truncate block cursor-pointer"
                        >
                          {w.title}
                        </button>
                        <p className="text-xs font-mono text-slate-500">{formatMoney(w.priceBdt, currency, settings)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeFromWishlist(firebaseUser.uid, w.id);
                          setWishlist((prev) => prev.filter((x) => x.id !== w.id));
                        }}
                        className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!loading && section === 'addresses' && (
            <div className="space-y-6">
              <form onSubmit={handleAddAddr} className="liquid-glass rounded-2xl p-6 space-y-4">
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Add Address</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (Home, Office)" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  <input required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} placeholder="City" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  <input required value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} placeholder="Street address" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm sm:col-span-2" />
                  <input value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} placeholder="Phone (+880 ...)" className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                  <button type="submit" className="rounded-lg bg-blue-600 text-white text-sm font-semibold px-4 py-2 cursor-pointer">
                    Save Address
                  </button>
                </div>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((a) => (
                  <div key={a.id} className="liquid-glass rounded-xl p-4 flex justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-semibold text-slate-900 dark:text-white">{a.label}</p>
                      <p className="text-xs text-slate-500">{a.street}, {a.city}, {a.country}</p>
                      {a.phone && <p className="text-xs text-slate-500 font-mono">{a.phone}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteUserAddress(firebaseUser.uid, a.id);
                        setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                      }}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && section === 'notifications' && (
            <div className="liquid-glass rounded-2xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Notifications</h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500">You are all caught up.</p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {notifications.map((n) => (
                    <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {n.title} {!n.read && <span className="text-[10px] text-blue-600 dark:text-cyan-400 uppercase ml-1">New</span>}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={async () => {
                            await markNotificationRead(firebaseUser.uid, n.id);
                            setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
                          }}
                          className="text-xs font-medium text-blue-600 dark:text-cyan-400 shrink-0 cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!loading && section === 'support' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateTicket} className="liquid-glass rounded-2xl p-6 space-y-4">
                <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Open Support Ticket</h2>
                <input required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                <textarea required rows={3} value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} placeholder="How can we help?" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
                <button type="submit" className="rounded-lg bg-blue-600 text-white text-sm font-semibold px-5 py-2 cursor-pointer">
                  Submit Ticket
                </button>
              </form>
              <div className="liquid-glass rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">My Tickets</h3>
                {tickets.length === 0 ? (
                  <p className="text-xs text-slate-500">No support tickets yet.</p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((tk) => (
                      <div key={tk.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-1.5 text-sm">
                        <div className="flex justify-between gap-2">
                          <p className="font-semibold text-slate-900 dark:text-white">{tk.subject}</p>
                          <span className="text-xs capitalize text-blue-600 dark:text-cyan-400">{tk.status.replace('_', ' ')}</span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{tk.message}</p>
                        {tk.adminResponse && (
                          <div className="rounded-lg bg-emerald-500/10 p-2.5 text-xs text-emerald-800 dark:text-emerald-300 mt-1">
                            <strong>Reply:</strong> {tk.adminResponse}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {!loading && section === 'profile' && (
            <form onSubmit={handleSaveProfile} className="liquid-glass rounded-2xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Profile &amp; Preferences</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-sm">
                  <span className="text-xs text-slate-500">Display Name</span>
                  <input value={dispName} onChange={(e) => setDispName(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-xs text-slate-500">Phone</span>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880 ..." className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2" />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-xs text-slate-500">Country</span>
                  <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                    {SUPPORTED_COUNTRIES.map((c) => <option key={c.code} value={c.name}>{c.name}</option>)}
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-xs text-slate-500">Preferred Language</span>
                  <select value={language} onChange={(e) => setLanguage(e.target.value === 'bn' ? 'bn' : 'en')} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                    <option value="en">English</option>
                    <option value="bn">বাংলা</option>
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-xs text-slate-500">Display Currency</span>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                    {SUPPORTED_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </div>
              <button type="submit" className="rounded-lg bg-blue-600 text-white text-sm font-semibold px-5 py-2.5 cursor-pointer">
                Save Changes
              </button>
            </form>
          )}

          {!loading && section === 'security' && (
            <div className="liquid-glass rounded-2xl p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Account Security</h2>
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <p><strong>Email:</strong> {firebaseUser.email}</p>
                <p><strong>Verification Status:</strong> {firebaseUser.emailVerified ? 'Verified' : 'Unverified'}</p>
                <p><strong>Sign-In Providers:</strong> {firebaseUser.providerData.map((p) => p.providerId).join(', ') || 'Google'}</p>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                {firebaseUser.email && (
                  <button
                    type="button"
                    onClick={async () => {
                      await sendResetEmail(firebaseUser.email!);
                      showToast('Password reset link sent to your email.');
                    }}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Send Password Reset Email
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => signOut({ page: 'home' })}
                  className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
