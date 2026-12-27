/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { ServiceDetailPage } from './pages/ServiceDetailPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { ProviderProfilePage, ProvidersPage } from './pages/ProvidersPage.tsx';
import { BecomeProviderPage } from './pages/BecomeProviderPage.tsx';
import { BookingPage } from './pages/BookingPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { InfoPage } from './pages/InfoPages.tsx';
import { UnifiedDashboard } from './pages/UnifiedDashboard.tsx';

function MarketplaceRouter() {
  const { route, toast } = useApp();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'categories':
        return <CategoriesPage />;
      case 'services':
        return (
          <ServicesPage
            key={`${route.category ?? 'all'}-${route.subcategory ?? 'all'}-${route.query ?? ''}`}
            initialCategory={route.category}
            initialSubcategory={route.subcategory}
            initialQuery={route.query}
          />
        );
      case 'service-detail':
        return <ServiceDetailPage serviceId={route.serviceId} />;
      case 'product-detail':
        return <ProductDetailPage productId={route.productId} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'order-confirmation':
        return <OrderConfirmationPage orderNumber={route.orderNumber} />;
      case 'providers':
        return <ProvidersPage />;
      case 'provider-profile':
        return <ProviderProfilePage providerId={route.providerId} />;
      case 'become-provider':
        return <BecomeProviderPage />;
      case 'booking':
        return <BookingPage serviceId={route.serviceId} packageIndex={route.packageIndex} />;
      case 'track-order':
        return <TrackOrderPage initialOrderNumber={route.orderNumber} />;
      case 'about':
        return <InfoPage page="about" />;
      case 'contact':
        return <InfoPage page="contact" />;
      case 'help':
        return <InfoPage page="help" />;
      case 'faq':
        return <InfoPage page="faq" />;
      case 'terms':
        return <InfoPage page="terms" />;
      case 'privacy':
        return <InfoPage page="privacy" />;
      case 'refund':
        return <InfoPage page="refund" />;
      case 'login':
        return <AuthPage mode="login" />;
      case 'register':
        return <AuthPage mode="register" />;
      case 'forgot-password':
        return <AuthPage mode="forgot-password" />;
      case 'dashboard':
        return <UnifiedDashboard section={route.section} tab={route.tab} />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-blue-500/35 bg-white dark:bg-[#0c1834] px-4 py-3 text-sm text-slate-900 dark:text-white shadow-xl max-w-sm"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <CartProvider>
            <MarketplaceRouter />
          </CartProvider>
        </AppProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
