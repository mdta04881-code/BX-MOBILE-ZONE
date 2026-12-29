import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  FileText,
  FolderTree,
  HeadphonesIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  Package,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
  Sun,
  Tag,
  Users,
  Wallet,
  Wrench,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { AdminSection } from '../../types/marketplace.ts';
import { useApp } from '../../context/AppContext.tsx';
import { formatAuthError, signInWithEmail } from '../../lib/firebase.ts';
import { fetchAdminSnapshot, seedFullStarterCatalog, type AdminSnapshot } from '../../lib/firestoreApi.ts';
import { formatDateLocalized, formatMoney } from '../../lib/currency.ts';
import {
  AdminCategoriesSection,
  AdminCouponsSection,
  AdminInventorySection,
  AdminProductsSection,
  AdminServicesSection,
} from './AdminCatalogSections.tsx';
import {
  AdminAnalyticsSection,
  AdminAuditLogsSection,
  AdminContentSection,
  AdminCustomersSection,
  AdminDepositsSection,
  AdminNotificationsSection,
  AdminOrdersSection,
  AdminPaymentsSection,
  AdminRefundsSection,
  AdminReviewsSection,
  AdminSettingsSection,
  AdminSupportSection,
} from './AdminOperationsSections.tsx';
import { badgeClass, BTN_PRIMARY, BTN_SECONDARY, CARD_CLS, formatStatusLabel, INPUT_CLS } from './adminUi.ts';

const NAV_ITEMS: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'services', label: 'Services', icon: Wrench },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'deposits', label: 'Deposits', icon: Wallet },
  { id: 'refunds', label: 'Refunds', icon: RotateCcw },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'support', label: 'Support', icon: HeadphonesIcon },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'audit-logs', label: 'Audit Logs', icon: Activity },
];

export function BxControlCenter({ section }: { section: AdminSection }) {
  const {
    authReady,
    roleReady,
    firebaseUser,
    isSuperAdmin,
    theme,
    toggleTheme,
    navigate,
    signInGoogle,
    signOut,
    refreshProfile,
    refreshCatalog,
    showToast,
  } = useApp();

  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Independent email/password admin sign-in state (NO registration!)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await fetchAdminSnapshot();
      setSnapshot(snap);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load control center data.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([loadSnapshot(), refreshCatalog()]);
  }, [loadSnapshot, refreshCatalog]);

  useEffect(() => {
    if (authReady && roleReady && firebaseUser && isSuperAdmin) {
      loadSnapshot();
    }
  }, [authReady, roleReady, firebaseUser, isSuperAdmin, loadSnapshot]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithEmail(email.trim(), password);
      await refreshProfile();
      navigate({ page: 'admin', section: 'dashboard' }, { replace: true });
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const role = await signInGoogle();
      if (role === 'super_admin') {
        navigate({ page: 'admin', section: 'dashboard' }, { replace: true });
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  // Loading gate
  if (!authReady || !roleReady) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
          Verifying administrator session...
        </div>
      </div>
    );
  }

  // Independent Super Admin Login Gate (NO public registration!)
  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-cyan-400">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">BX Control Center</h1>
              <p className="text-xs text-slate-400">Authorized Super Admin Access Only</p>
            </div>
          </div>

          {authError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {authError}
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Admin Email</label>
              <input
                type="email"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bxmobilezone.com"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Password</label>
              <input
                type="password"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
            >
              {authBusy ? 'Signing in...' : 'Sign In to Control Center'}
            </button>
          </form>

          <div className="relative text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800" />
            </div>
            <span className="relative bg-slate-900 px-3 text-[11px] text-slate-500 uppercase">or</span>
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            className="w-full rounded-lg border border-slate-700 hover:bg-slate-800 py-2.5 text-sm font-medium text-slate-100 transition cursor-pointer"
          >
            Continue with Google
          </button>

          <p className="text-[11px] text-slate-500 text-center">
            No self-registration is permitted. Super Admin access requires server-verified role records in Firestore.
          </p>
        </div>
      </div>
    );
  }

  // Strictly block non-admin customer sessions — NEVER auto-promote!
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-slate-900 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">Access Denied</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            The signed-in account (<span className="text-slate-200">{firebaseUser.email}</span>) does not have Super Admin privileges.
            Grant access in Firebase Console under <code className="text-cyan-400">admins/{firebaseUser.uid}</code> or{' '}
            <code className="text-cyan-400">roles/{firebaseUser.uid}</code> (with verified email).
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => signOut({ page: 'admin', section: 'login' })}
              className="rounded-lg bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeSection: AdminSection = section === 'login' ? 'dashboard' : section;
  const actorName = firebaseUser.displayName || firebaseUser.email || 'Super Admin';

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Independent Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transform transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold leading-none">BX Control</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Super Admin Portal</div>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  navigate({ page: 'admin', section: id });
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {id === 'deposits' && snapshot && snapshot.deposits.some((d) => d.status === 'pending') && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${active ? 'bg-white/25 text-white' : 'bg-amber-500/20 text-amber-600 dark:text-amber-300'}`}>
                    {snapshot.deposits.filter((d) => d.status === 'pending').length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="px-2 text-[11px] text-slate-500 truncate">{firebaseUser.email}</div>
          <button
            type="button"
            onClick={() => signOut({ page: 'admin', section: 'login' })}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 py-2 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-500 cursor-pointer">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm font-bold capitalize">{activeSection.replace(/-/g, ' ')}</h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">BX MOBILE ZONE · Single-Owner Admin Console (Sandbox Mode)</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" disabled={loading} onClick={handleRefreshAll} className={BTN_SECONDARY}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle theme"
              className="rounded-lg border border-slate-300 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          {!snapshot && loading ? (
            <div className="py-20 text-center text-sm text-slate-500">Loading Firestore data...</div>
          ) : snapshot ? (
            <>
              {activeSection === 'dashboard' && (
                <DashboardOverview
                  data={snapshot}
                  actorId={firebaseUser.uid}
                  actorEmail={firebaseUser.email || undefined}
                  onRefresh={handleRefreshAll}
                  notify={showToast}
                  navigateAdmin={(s) => navigate({ page: 'admin', section: s })}
                />
              )}
              {activeSection === 'categories' && <AdminCategoriesSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'products' && <AdminProductsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'services' && <AdminServicesSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'inventory' && <AdminInventorySection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'coupons' && <AdminCouponsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'orders' && <AdminOrdersSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'customers' && <AdminCustomersSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'payments' && <AdminPaymentsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'deposits' && <AdminDepositsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'refunds' && <AdminRefundsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'reviews' && <AdminReviewsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'support' && <AdminSupportSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'analytics' && <AdminAnalyticsSection data={snapshot} />}
              {activeSection === 'content' && <AdminContentSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'notifications' && <AdminNotificationsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'settings' && <AdminSettingsSection data={snapshot} actorId={firebaseUser.uid} actorEmail={firebaseUser.email || undefined} actorName={actorName} onRefresh={handleRefreshAll} notify={showToast} />}
              {activeSection === 'audit-logs' && <AdminAuditLogsSection data={snapshot} />}
            </>
          ) : (
            <div className="py-12 text-center">
              <button type="button" onClick={loadSnapshot} className={BTN_PRIMARY}>Retry Loading Data</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/* =========================================================================
 * Dashboard Overview with Date Range Filter & Inline SVG Bar Chart
 * ========================================================================= */
function DashboardOverview({
  data,
  actorId,
  actorEmail,
  onRefresh,
  notify,
  navigateAdmin,
}: {
  data: AdminSnapshot;
  actorId: string;
  actorEmail?: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
  navigateAdmin: (s: AdminSection) => void;
}) {
  const [rangeDays, setRangeDays] = useState<'all' | '7' | '30'>('30');
  const [seeding, setSeeding] = useState(false);

  const handleSeedAll = async () => {
    setSeeding(true);
    try {
      const res = await seedFullStarterCatalog(actorId, actorEmail);
      await onRefresh();
      notify(`Loaded ${res.categories} categories, ${res.products} products, and ${res.services} services.`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const scopedOrders = useMemo(() => {
    if (rangeDays === 'all') return data.orders;
    const cutoff = Date.now() - Number(rangeDays) * 86400_000;
    return data.orders.filter((o) => {
      const ms = o.createdAt?.toMillis?.() ?? 0;
      return ms === 0 || ms >= cutoff;
    });
  }, [data.orders, rangeDays]);

  const totalCustomers = data.users.filter((u) => u.role === 'customer').length;
  const pendingOrders = scopedOrders.filter((o) => o.status === 'pending').length;
  const completedOrders = scopedOrders.filter((o) => o.status === 'completed' || o.status === 'closed').length;
  const grossRevenue = scopedOrders
    .filter((o) => o.status !== 'cancelled' && o.status !== 'rejected' && o.status !== 'refunded')
    .reduce((s, o) => s + (o.priceBdt || 0), 0);
  const refundedAmount = data.refunds.filter((r) => r.status === 'processed').reduce((s, r) => s + r.amountBdt, 0);
  const lowStock = data.products.filter((p) => typeof p.stock === 'number' && p.stock <= (p.lowStockThreshold ?? 5));
  const openTickets = data.tickets.filter((t) => t.status === 'open' || t.status === 'in_review').length;

  // Daily bar buckets for lightweight SVG chart
  const chartBuckets = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of scopedOrders) {
      const key = o.bookingDate || 'N/A';
      map.set(key, (map.get(key) || 0) + o.priceBdt);
    }
    return Array.from(map.entries()).slice(-10);
  }, [scopedOrders]);
  const maxVal = Math.max(1, ...chartBuckets.map(([, v]) => v));

  const kpis = [
    { label: 'Total Customers', value: totalCustomers, action: () => navigateAdmin('customers') },
    { label: 'Products / Services', value: `${data.products.length} / ${data.services.length}`, action: () => navigateAdmin('products') },
    { label: 'Pending Deposits', value: data.deposits.filter((d) => d.status === 'pending').length, action: () => navigateAdmin('deposits') },
    { label: 'Orders (Range)', value: scopedOrders.length, action: () => navigateAdmin('orders') },
    { label: 'Pending Orders', value: pendingOrders, action: () => navigateAdmin('orders') },
    { label: 'Completed Orders', value: completedOrders, action: () => navigateAdmin('orders') },
    { label: 'Revenue (Sandbox)', value: formatMoney(grossRevenue, 'BDT'), action: () => navigateAdmin('payments') },
    { label: 'Refunds Processed', value: formatMoney(refundedAmount, 'BDT'), action: () => navigateAdmin('refunds') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Overview</h2>
          <p className="text-xs text-slate-500">Real-time summary across your single-owner marketplace.</p>
        </div>
        <select className={`${INPUT_CLS} max-w-44`} value={rangeDays} onChange={(e) => setRangeDays(e.target.value as 'all' | '7' | '30')}>
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
          <option value="all">All Time</option>
        </select>
      </div>

      {data.products.length === 0 && data.services.length === 0 && (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Start: Load All 13 Categories, Products &amp; Services</h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Populate 13 separate categories with 20 starter products and 8 starter services (lawful, bilingual EN/BN, editable BDT prices &amp; stock).
            </p>
          </div>
          <button type="button" disabled={seeding} onClick={handleSeedAll} className={BTN_PRIMARY}>
            {seeding ? 'Loading Catalog...' : 'Load Starter Catalog Now'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.action}
            className={`${CARD_CLS} p-4 text-left hover:border-blue-500/40 transition cursor-pointer`}
          >
            <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">{k.value}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className={`${CARD_CLS} p-5 xl:col-span-2 space-y-4`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Order Volume Trend (BDT)</h3>
            <span className="text-[11px] text-slate-500">Open Support Tickets: {openTickets}</span>
          </div>
          {chartBuckets.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-slate-500">No orders in this date range yet.</div>
          ) : (
            <div className="w-full h-48 flex items-end gap-2 pt-4">
              {chartBuckets.map(([day, val]) => {
                const h = Math.max(8, Math.round((val / maxVal) * 100));
                return (
                  <div key={day} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                    <span className="text-[10px] text-slate-500 truncate max-w-full">{formatMoney(val, 'BDT')}</span>
                    <div className="w-full bg-blue-600/85 dark:bg-cyan-400/85 rounded-t-md transition-all" style={{ height: `${h}%` }} />
                    <span className="text-[10px] text-slate-400 truncate max-w-full">{day.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`${CARD_CLS} p-5 space-y-3`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-500" /> Low-Stock Alerts
            </h3>
            <button type="button" onClick={() => navigateAdmin('inventory')} className="text-xs text-blue-500 hover:underline cursor-pointer">
              Manage
            </button>
          </div>
          {lowStock.length === 0 ? (
            <div className="text-xs text-slate-500 py-4">No low-stock warnings.</div>
          ) : (
            <div className="space-y-2 text-xs">
              {lowStock.slice(0, 6).map((p) => (
                <div key={p.id} className="flex justify-between gap-2 rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2">
                  <span className="truncate font-medium">{p.titleEn}</span>
                  <span className="text-rose-500 font-bold shrink-0">{p.stock ?? 0} left</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${CARD_CLS} p-5 space-y-3`}>
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Orders</h3>
            <button type="button" onClick={() => navigateAdmin('orders')} className="text-xs text-blue-500 hover:underline cursor-pointer">View all</button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {data.orders.slice(0, 6).map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono font-bold truncate">{o.orderNumber}</div>
                  <div className="text-slate-500 truncate">{o.customerName} · {o.serviceTitle}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold">{formatMoney(o.priceBdt, 'BDT')}</div>
                  <span className={`inline-flex rounded-md border px-1.5 py-0.5 text-[10px] capitalize ${badgeClass(o.status)}`}>{formatStatusLabel(o.status)}</span>
                </div>
              </div>
            ))}
            {data.orders.length === 0 && <div className="py-4 text-slate-500">No orders yet.</div>}
          </div>
        </div>

        <div className={`${CARD_CLS} p-5 space-y-3`}>
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Customers</h3>
            <button type="button" onClick={() => navigateAdmin('customers')} className="text-xs text-blue-500 hover:underline cursor-pointer">View all</button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {data.users.filter((u) => u.role === 'customer').slice(0, 6).map((u) => (
              <div key={u.uid} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{u.displayName || 'Customer'}</div>
                  <div className="text-slate-500 truncate">{u.email}</div>
                </div>
                <span className="text-slate-400 shrink-0">{formatDateLocalized(u.createdAt)}</span>
              </div>
            ))}
            {data.users.filter((u) => u.role === 'customer').length === 0 && (
              <div className="py-4 text-slate-500">No registered customers yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
