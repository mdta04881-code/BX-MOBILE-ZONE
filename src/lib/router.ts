import type { AccountSection, AdminSection, AppRoute } from '../types/marketplace.ts';

const ACCOUNT_SECTIONS = new Set<AccountSection>([
  'overview',
  'wallet',
  'profile',
  'orders',
  'order-detail',
  'wishlist',
  'cart',
  'addresses',
  'notifications',
  'support',
  'security',
]);

const ADMIN_SECTIONS = new Set<AdminSection>([
  'login',
  'dashboard',
  'categories',
  'products',
  'services',
  'orders',
  'customers',
  'payments',
  'deposits',
  'refunds',
  'reviews',
  'support',
  'analytics',
  'content',
  'coupons',
  'inventory',
  'notifications',
  'settings',
  'audit-logs',
]);

export function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'shop': {
      const p = new URLSearchParams();
      if (route.category) p.set('category', route.category);
      if (route.subcategory) p.set('subcategory', route.subcategory);
      if (route.query) p.set('q', route.query);
      if (route.dealsOnly) p.set('deals', '1');
      const qs = p.toString();
      return qs ? `/shop?${qs}` : '/shop';
    }
    case 'categories':
      return '/categories';
    case 'category-detail':
      return `/categories/${encodeURIComponent(route.slug)}`;
    case 'products': {
      const p = new URLSearchParams();
      if (route.category) p.set('category', route.category);
      if (route.query) p.set('q', route.query);
      const qs = p.toString();
      return qs ? `/products?${qs}` : '/products';
    }
    case 'product-detail':
      return `/products/${encodeURIComponent(route.slug)}`;
    case 'services': {
      const p = new URLSearchParams();
      if (route.category) p.set('category', route.category);
      if (route.query) p.set('q', route.query);
      const qs = p.toString();
      return qs ? `/services?${qs}` : '/services';
    }
    case 'service-detail':
      return `/services/${encodeURIComponent(route.slug)}`;
    case 'search':
      return route.query ? `/search?q=${encodeURIComponent(route.query)}` : '/search';
    case 'deals':
      return '/deals';
    case 'deposit':
      return '/deposit';
    case 'cart':
      return '/account/cart';
    case 'checkout':
      return '/checkout';
    case 'order-confirmation':
      return `/orders/confirmation/${encodeURIComponent(route.orderNumber)}`;
    case 'booking':
      return `/booking/${encodeURIComponent(route.serviceId)}${route.packageIndex ? `?pkg=${route.packageIndex}` : ''}`;
    case 'track-order':
      return route.orderNumber ? `/track-order?order=${encodeURIComponent(route.orderNumber)}` : '/track-order';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'faq':
      return '/faq';
    case 'privacy-policy':
      return '/privacy-policy';
    case 'terms':
      return '/terms';
    case 'refund-policy':
      return '/refund-policy';
    case 'shipping-policy':
      return '/shipping-policy';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'forgot-password':
      return '/forgot-password';
    case 'account': {
      if (route.section === 'overview') return '/account';
      if (route.section === 'order-detail' && route.orderId) {
        return `/account/orders/${encodeURIComponent(route.orderId)}`;
      }
      return `/account/${route.section}`;
    }
    case 'admin': {
      return route.section === 'dashboard'
        ? '/bx-control-center/dashboard'
        : `/bx-control-center/${route.section}`;
    }
    default:
      return '/';
  }
}

export function pathToRoute(pathname: string, search: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  // Separate Super Admin Portal (/bx-control-center)
  if (clean === '/bx-control-center') {
    return { page: 'admin', section: 'dashboard' };
  }
  if (clean.startsWith('/bx-control-center/')) {
    const seg = clean.slice('/bx-control-center/'.length).split('/')[0] as AdminSection;
    if (ADMIN_SECTIONS.has(seg)) {
      return { page: 'admin', section: seg };
    }
    return { page: 'admin', section: 'dashboard' };
  }

  // Public Customer Storefront
  if (clean === '/') return { page: 'home' };
  if (clean === '/shop' || clean === '/catalog') {
    return {
      page: 'shop',
      category: params.get('category') || undefined,
      subcategory: params.get('subcategory') || undefined,
      query: params.get('q') || undefined,
      dealsOnly: params.get('deals') === '1',
    };
  }
  if (clean === '/categories') return { page: 'categories' };
  if (clean.startsWith('/categories/')) {
    return { page: 'category-detail', slug: decodeURIComponent(clean.slice('/categories/'.length)) };
  }
  if (clean === '/products') {
    return {
      page: 'products',
      category: params.get('category') || undefined,
      query: params.get('q') || undefined,
    };
  }
  if (clean.startsWith('/products/')) {
    return { page: 'product-detail', slug: decodeURIComponent(clean.slice('/products/'.length)) };
  }
  if (clean === '/services') {
    return {
      page: 'services',
      category: params.get('category') || undefined,
      query: params.get('q') || undefined,
    };
  }
  if (clean.startsWith('/services/')) {
    return { page: 'service-detail', slug: decodeURIComponent(clean.slice('/services/'.length)) };
  }
  if (clean === '/search') {
    return { page: 'search', query: params.get('q') || undefined };
  }
  if (clean === '/deals') return { page: 'deals' };
  if (clean === '/deposit' || clean === '/wallet' || clean === '/add-funds') return { page: 'deposit' };
  if (clean === '/cart') return { page: 'cart' };
  if (clean === '/checkout') return { page: 'checkout' };
  if (clean.startsWith('/orders/confirmation/')) {
    return {
      page: 'order-confirmation',
      orderNumber: decodeURIComponent(clean.slice('/orders/confirmation/'.length)),
    };
  }
  if (clean.startsWith('/booking/')) {
    return {
      page: 'booking',
      serviceId: decodeURIComponent(clean.slice('/booking/'.length)),
      packageIndex: params.get('pkg') ? Number(params.get('pkg')) : undefined,
    };
  }
  if (clean === '/track-order') {
    return { page: 'track-order', orderNumber: params.get('order') || undefined };
  }
  if (clean === '/about') return { page: 'about' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/faq' || clean === '/help') return { page: 'faq' };
  if (clean === '/privacy-policy' || clean === '/privacy') return { page: 'privacy-policy' };
  if (clean === '/terms') return { page: 'terms' };
  if (clean === '/refund-policy' || clean === '/refund') return { page: 'refund-policy' };
  if (clean === '/shipping-policy') return { page: 'shipping-policy' };

  // Customer Auth & Account
  if (clean === '/login') return { page: 'login' };
  if (clean === '/register') return { page: 'register' };
  if (clean === '/forgot-password') return { page: 'forgot-password' };

  if (clean === '/account' || clean === '/dashboard') {
    return { page: 'account', section: 'overview' };
  }
  if (clean.startsWith('/account/orders/')) {
    return {
      page: 'account',
      section: 'order-detail',
      orderId: decodeURIComponent(clean.slice('/account/orders/'.length)),
    };
  }
  if (clean.startsWith('/account/')) {
    const seg = clean.slice('/account/'.length).split('/')[0] as AccountSection;
    if (ACCOUNT_SECTIONS.has(seg)) {
      return { page: 'account', section: seg };
    }
    return { page: 'account', section: 'overview' };
  }

  return { page: 'home' };
}
