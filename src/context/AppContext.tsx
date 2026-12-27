import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  signInWithGooglePopup,
  signOutUser,
  testConnection,
} from '../lib/firebase.ts';
import {
  ensureUserProfile,
  fetchApprovedServices,
  fetchCategories,
  fetchPublicSettings,
  fetchPublishedProducts,
  fetchSubcategories,
  fetchVerifiedProviders,
  resolveAuthorizedRoles,
  updateUserPreferences,
} from '../lib/firestoreApi.ts';
import { pathToRoute, routeToPath } from '../lib/router.ts';
import { CATALOG_TREE, FLAT_DEFAULT_SUBCATEGORIES } from '../lib/catalogTree.ts';
import type {
  AppRoute,
  CategoryRecord,
  CurrencyCode,
  LanguageCode,
  ProductRecord,
  PublicProviderRecord,
  ServiceRecord,
  SiteSettingsRecord,
  SubcategoryRecord,
  ThemeMode,
  UserProfileRecord,
  UserRole,
} from '../types/marketplace.ts';

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute, options?: { replace?: boolean }) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  currency: CurrencyCode;
  setCurrency: (cur: CurrencyCode) => void;
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  authReady: boolean;
  roleReady: boolean;
  firebaseUser: User | null;
  profile: UserProfileRecord | null;
  resolvedRole: UserRole;
  isAdmin: boolean;
  isProvider: boolean;
  categories: CategoryRecord[];
  subcategories: SubcategoryRecord[];
  products: ProductRecord[];
  services: ServiceRecord[];
  providers: PublicProviderRecord[];
  settings: SiteSettingsRecord | null;
  catalogLoading: boolean;
  catalogError: string | null;
  refreshCatalog: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signInGoogle: () => Promise<UserRole>;
  signOut: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'bx_lang';
const CUR_KEY = 'bx_currency';
const THEME_KEY = 'bx_theme';

const DEFAULT_CATEGORIES: CategoryRecord[] = CATALOG_TREE.map(
  ({ subcategories: _s, gradientClass: _g, ...cat }) => cat,
);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    pathToRoute(window.location.pathname, window.location.search),
  );
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'bn' ? 'bn' : 'en';
  });
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem(CUR_KEY) as CurrencyCode | null;
    return saved && ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'AED'].includes(saved) ? saved : 'BDT';
  });
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [authReady, setAuthReady] = useState(false);
  const [roleReady, setRoleReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isProvider, setIsProvider] = useState(false);
  const [resolvedRole, setResolvedRole] = useState<UserRole>('customer');
  const [categories, setCategories] = useState<CategoryRecord[]>(DEFAULT_CATEGORIES);
  const [subcategories, setSubcategories] = useState<SubcategoryRecord[]>(FLAT_DEFAULT_SUBCATEGORIES);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [providers, setProviders] = useState<PublicProviderRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(pathToRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const setTheme = useCallback((next: ThemeMode) => setThemeState(next), []);
  const toggleTheme = useCallback(() => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')), []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const navigate = useCallback((next: AppRoute, options?: { replace?: boolean }) => {
    const targetPath = routeToPath(next);
    if (options?.replace) {
      window.history.replaceState(null, '', targetPath);
    } else if (window.location.pathname + window.location.search !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      setLanguageState(lang);
      localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
      if (firebaseUser) {
        updateUserPreferences(firebaseUser.uid, { language: lang }).catch(() => {});
      }
    },
    [firebaseUser],
  );

  const setCurrency = useCallback(
    (cur: CurrencyCode) => {
      setCurrencyState(cur);
      localStorage.setItem(CUR_KEY, cur);
      if (firebaseUser) {
        updateUserPreferences(firebaseUser.uid, { currency: cur }).catch(() => {});
      }
    },
    [firebaseUser],
  );

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [cats, subs, prods, svcs, provs, cfg] = await Promise.all([
        fetchCategories(),
        fetchSubcategories(),
        fetchPublishedProducts(),
        fetchApprovedServices(),
        fetchVerifiedProviders(),
        fetchPublicSettings(),
      ]);
      setCategories(cats);
      setSubcategories(subs);
      setProducts(prods);
      setServices(svcs);
      setProviders(provs);
      setSettings(cfg);
    } catch {
      setCatalogError('Unable to load marketplace listings right now. Please refresh.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const syncUserAndRole = useCallback(
    async (user: User): Promise<UserRole> => {
      const [prof, roles] = await Promise.all([
        ensureUserProfile(user.uid, user.email ?? '', user.displayName ?? '', language, currency),
        resolveAuthorizedRoles(user.uid, user.emailVerified),
      ]);
      setProfile(prof);
      // Authoritative role resolution strictly from Firestore RBAC collections (`admins`, `roles`, verified `providers`).
      const adminOk = roles.isAdmin;
      const providerOk = roles.isProvider || prof.role === 'provider';
      const effectiveRole: UserRole = adminOk ? 'admin' : providerOk ? 'provider' : 'customer';
      setIsAdmin(adminOk);
      setIsProvider(providerOk);
      setResolvedRole(effectiveRole);
      return effectiveRole;
    },
    [currency, language],
  );

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      setIsAdmin(false);
      setIsProvider(false);
      setResolvedRole('customer');
      return;
    }
    await syncUserAndRole(auth.currentUser);
  }, [syncUserAndRole]);

  useEffect(() => {
    testConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setRoleReady(false);
      if (user) {
        try {
          await syncUserAndRole(user);
        } catch (err) {
          console.error('Failed to sync profile & role:', err);
          setIsAdmin(false);
          setIsProvider(false);
          setResolvedRole('customer');
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
        setIsProvider(false);
        setResolvedRole('customer');
      }
      setRoleReady(true);
      setAuthReady(true);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInGoogle = useCallback(async (): Promise<UserRole> => {
    const cred = await signInWithGooglePopup();
    const role = await syncUserAndRole(cred.user);
    setRoleReady(true);
    showToast(language === 'bn' ? 'সফলভাবে সাইন ইন হয়েছে।' : 'Signed in successfully.');
    return role;
  }, [language, showToast, syncUserAndRole]);

  const signOut = useCallback(async () => {
    await signOutUser();
    setProfile(null);
    setIsAdmin(false);
    setIsProvider(false);
    setResolvedRole('customer');
    navigate({ page: 'home' });
    showToast(language === 'bn' ? 'সাইন আউট সম্পন্ন হয়েছে।' : 'Signed out.');
  }, [language, navigate, showToast]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        language,
        setLanguage,
        currency,
        setCurrency,
        theme,
        setTheme,
        toggleTheme,
        authReady,
        roleReady,
        firebaseUser,
        profile,
        resolvedRole,
        isAdmin,
        isProvider,
        categories,
        subcategories,
        products,
        services,
        providers,
        settings,
        catalogLoading,
        catalogError,
        refreshCatalog,
        refreshProfile,
        signInGoogle,
        signOut,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
