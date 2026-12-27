import React from 'react';
import {
  BarChart3,
  Briefcase,
  CreditCard,
  FolderTree,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  MapPin,
  Bell,
  Package,
  Percent,
  Settings,
  Shield,
  ShoppingBag,
  Smartphone,
  ToggleRight,
  User,
  Users,
  Wallet,
  ClipboardList,
  PlusCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CustomerPanel, type CustomerTab } from '../components/dashboard/CustomerPanel.tsx';
import { ProviderPanel, type ProviderTab } from '../components/dashboard/ProviderPanel.tsx';
import { AdminPanel, type AdminTab } from '../components/dashboard/AdminPanel.tsx';

type PortalSection = 'customer' | 'provider' | 'admin';

export function UnifiedDashboard({
  section,
  tab,
}: {
  section?: PortalSection;
  tab?: string;
}) {
  const {
    firebaseUser,
    profile,
    authReady,
    roleReady,
    resolvedRole,
    isAdmin,
    isProvider,
    navigate,
    signOut,
  } = useApp();

  if (!authReady || (firebaseUser && !roleReady)) {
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
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Sign in to your account
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Access your Customer, Provider, or Super Admin dashboard inside BX MOBILE ZONE using one verified Google account.
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Continue to Sign In
          </button>
        </div>
      </div>
    );
  }

  // Authoritative role-based section guard (protected routes inside one app).
  const requestedSection: PortalSection = section || (isAdmin ? 'admin' : isProvider ? 'provider' : 'customer');
  const accessDenied =
    (requestedSection === 'admin' && !isAdmin) ||
    (requestedSection === 'provider' && !isProvider);

  const activeSection: PortalSection = accessDenied ? 'customer' : requestedSection;

  const customerTabs: Array<{ id: CustomerTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Customer Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'My Orders', icon: ShoppingBag },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'devices', label: 'Saved Devices', icon: Smartphone },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'support', label: 'Support', icon: LifeBuoy },
  ];

  const providerTabs: Array<{ id: ProviderTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Provider Dashboard', icon: Briefcase },
    { id: 'services', label: 'My Services', icon: Package },
    { id: 'orders', label: 'Assigned Orders', icon: ClipboardList },
    { id: 'earnings', label: 'Earnings', icon: Wallet },
    { id: 'payouts', label: 'Payouts', icon: CreditCard },
    { id: 'availability', label: 'Availability', icon: ToggleRight },
    { id: 'create', label: 'New Listing', icon: PlusCircle },
  ];

  const adminTabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Admin Dashboard', icon: Shield },
    { id: 'categories', label: 'Categories & Subcats', icon: FolderTree },
    { id: 'products', label: 'Products & Services', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'providers', label: 'Providers', icon: Briefcase },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'commissions', label: 'Commissions', icon: Percent },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Website Settings', icon: Settings },
    { id: 'audit', label: 'Audit Logs', icon: ClipboardList },
  ];

  const validCustomerTab: CustomerTab = customerTabs.some((t) => t.id === tab) ? (tab as CustomerTab) : 'overview';
  const validProviderTab: ProviderTab = providerTabs.some((t) => t.id === tab) ? (tab as ProviderTab) : 'overview';
  const validAdminTab: AdminTab = adminTabs.some((t) => t.id === tab) ? (tab as AdminTab) : 'overview';

  const goTab = (nextSection: PortalSection, nextTab: string) => {
    navigate({ page: 'dashboard', section: nextSection, tab: nextTab });
  };

  const navBtnClass = (active: boolean) =>
    `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer ${
      active
        ? 'bg-blue-600 text-white'
        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Shared Unified Portal Sidebar */}
        <aside className="lg:col-span-3 liquid-glass rounded-2xl p-4 space-y-5 lg:sticky lg:top-20">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-4 space-y-1 px-1">
            <p className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
              {profile?.displayName || firebaseUser.displayName || 'Account'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{firebaseUser.email}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400 pt-0.5">
              {resolvedRole === 'admin' ? 'Super Admin' : resolvedRole === 'provider' ? 'Verified Provider' : 'Customer'}
            </p>
          </div>

          <nav className="space-y-5">
            {isAdmin && (
              <div className="space-y-1">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Super Admin
                </p>
                {adminTabs.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`a-${item.id}`}
                      type="button"
                      onClick={() => goTab('admin', item.id)}
                      className={navBtnClass(activeSection === 'admin' && validAdminTab === item.id)}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {isProvider && (
              <div className="space-y-1">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  Provider Workspace
                </p>
                {providerTabs.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`p-${item.id}`}
                      type="button"
                      onClick={() => goTab('provider', item.id)}
                      className={navBtnClass(activeSection === 'provider' && validProviderTab === item.id)}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Customer Account
              </p>
              {customerTabs.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={`c-${item.id}`}
                    type="button"
                    onClick={() => goTab('customer', item.id)}
                    className={navBtnClass(activeSection === 'customer' && validCustomerTab === item.id)}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
            {!isProvider && (
              <button
                type="button"
                onClick={() => navigate({ page: 'become-provider' })}
                className="w-full px-3 py-2 rounded-lg text-left text-xs font-medium text-blue-600 dark:text-cyan-400 hover:bg-blue-500/10 cursor-pointer"
              >
                Apply as Provider
              </button>
            )}
            <button
              type="button"
              onClick={signOut}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-500 hover:text-rose-500 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Unified Dashboard Content Area */}
        <section className="lg:col-span-9 space-y-4">
          {accessDenied && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
              That protected section requires {requestedSection === 'admin' ? 'Super Admin' : 'verified Provider'} authorization. Showing your Customer Dashboard instead.
            </div>
          )}

          {activeSection === 'admin' ? (
            <AdminPanel activeTab={validAdminTab} />
          ) : activeSection === 'provider' ? (
            <ProviderPanel activeTab={validProviderTab} onSelectTab={(t) => goTab('provider', t)} />
          ) : (
            <CustomerPanel activeTab={validCustomerTab} onSelectTab={(t) => goTab('customer', t)} />
          )}
        </section>
      </div>
    </div>
  );
}
