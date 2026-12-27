import type { AppRoute } from '../types/marketplace.ts';

export function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'categories':
      return '/categories';
    case 'services': {
      const params = new URLSearchParams();
      if (route.category) params.set('category', route.category);
      if (route.subcategory) params.set('subcategory', route.subcategory);
      if (route.query) params.set('q', route.query);
      const qs = params.toString();
      return qs ? `/catalog?${qs}` : '/catalog';
    }
    case 'service-detail':
      return `/services/${encodeURIComponent(route.serviceId)}`;
    case 'product-detail':
      return `/products/${encodeURIComponent(route.productId)}`;
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'order-confirmation':
      return `/orders/confirmation/${encodeURIComponent(route.orderNumber)}`;
    case 'providers':
      return '/providers';
    case 'provider-profile':
      return `/providers/${encodeURIComponent(route.providerId)}`;
    case 'become-provider':
      return '/become-provider';
    case 'booking':
      return `/booking/${encodeURIComponent(route.serviceId)}${route.packageIndex ? `?pkg=${route.packageIndex}` : ''}`;
    case 'track-order':
      return route.orderNumber ? `/track-order?order=${encodeURIComponent(route.orderNumber)}` : '/track-order';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'help':
      return '/help';
    case 'faq':
      return '/faq';
    case 'terms':
      return '/terms';
    case 'privacy':
      return '/privacy';
    case 'refund':
      return '/refund';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'forgot-password':
      return '/forgot-password';
    case 'dashboard': {
      const base =
        route.section === 'admin'
          ? '/dashboard/admin'
          : route.section === 'provider'
            ? '/dashboard/provider'
            : '/dashboard';
      return route.tab ? `${base}?tab=${encodeURIComponent(route.tab)}` : base;
    }
    default:
      return '/';
  }
}

export function pathToRoute(pathname: string, search: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  if (clean === '/') return { page: 'home' };
  if (clean === '/categories') return { page: 'categories' };
  if (clean === '/catalog' || clean === '/services') {
    return {
      page: 'services',
      category: params.get('category') || undefined,
      subcategory: params.get('subcategory') || undefined,
      query: params.get('q') || undefined,
    };
  }
  if (clean.startsWith('/services/')) {
    return { page: 'service-detail', serviceId: decodeURIComponent(clean.slice('/services/'.length)) };
  }
  if (clean.startsWith('/products/')) {
    return { page: 'product-detail', productId: decodeURIComponent(clean.slice('/products/'.length)) };
  }
  if (clean === '/cart') return { page: 'cart' };
  if (clean === '/checkout') return { page: 'checkout' };
  if (clean.startsWith('/orders/confirmation/')) {
    return {
      page: 'order-confirmation',
      orderNumber: decodeURIComponent(clean.slice('/orders/confirmation/'.length)),
    };
  }
  if (clean === '/providers') return { page: 'providers' };
  if (clean.startsWith('/providers/')) {
    return { page: 'provider-profile', providerId: decodeURIComponent(clean.slice('/providers/'.length)) };
  }
  if (clean === '/become-provider') return { page: 'become-provider' };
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
  if (clean === '/help') return { page: 'help' };
  if (clean === '/faq') return { page: 'faq' };
  if (clean === '/terms') return { page: 'terms' };
  if (clean === '/privacy') return { page: 'privacy' };
  if (clean === '/refund') return { page: 'refund' };
  if (clean === '/login') return { page: 'login' };
  if (clean === '/register') return { page: 'register' };
  if (clean === '/forgot-password') return { page: 'forgot-password' };

  // Unified protected dashboard routes
  if (clean === '/dashboard/admin' || clean.startsWith('/dashboard/admin/')) {
    return { page: 'dashboard', section: 'admin', tab: params.get('tab') || undefined };
  }
  if (clean === '/dashboard/provider' || clean.startsWith('/dashboard/provider/')) {
    return { page: 'dashboard', section: 'provider', tab: params.get('tab') || undefined };
  }
  if (clean === '/dashboard' || clean.startsWith('/dashboard/')) {
    return { page: 'dashboard', section: 'customer', tab: params.get('tab') || undefined };
  }

  return { page: 'home' };
}
