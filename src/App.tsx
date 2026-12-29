import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { CartProvider } from './context/CartContext.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ServiceDetailPage } from './pages/ServiceDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { BookingPage } from './pages/BookingPage.tsx';
import { TrackOrderPage } from './pages/TrackOrderPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CustomerAccountPage } from './pages/CustomerAccountPage.tsx';
import { InfoPage } from './pages/InfoPages.tsx';
import { DepositPage } from './pages/DepositPage.tsx';
import { BxControlCenter } from './pages/admin/BxControlCenter.tsx';

function ToastBanner() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div
      role="status"
      className="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-300/60 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 shadow-lg max-w-sm"
    >
      {toast}
    </div>
  );
}

function AppRouter() {
  const { route } = useApp();

  // Completely independent Super Admin portal — NO customer Header or Footer!
  if (route.page === 'admin') {
    return (
      <>
        <BxControlCenter section={route.section} />
        <ToastBanner />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header />
      <main className="flex-1">
        {route.page === 'home' && <HomePage />}
        {route.page === 'categories' && <CategoriesPage />}
        {route.page === 'category-detail' && <CategoriesPage activeSlug={route.slug} />}
        {route.page === 'shop' && (
          <ServicesPage
            mode="all"
            initialCategory={route.category}
            initialSubcategory={route.subcategory}
            initialQuery={route.query}
            dealsOnly={route.dealsOnly}
          />
        )}
        {route.page === 'products' && (
          <ServicesPage mode="products" initialCategory={route.category} initialQuery={route.query} />
        )}
        {route.page === 'services' && (
          <ServicesPage mode="services" initialCategory={route.category} initialQuery={route.query} />
        )}
        {route.page === 'deals' && <ServicesPage mode="deals" dealsOnly />}
        {route.page === 'deposit' && <DepositPage />}
        {route.page === 'search' && <ServicesPage mode="search" initialQuery={route.query} />}
        {route.page === 'product-detail' && <ProductDetailPage productSlug={route.slug} />}
        {route.page === 'service-detail' && <ServiceDetailPage serviceSlug={route.slug} />}
        {route.page === 'cart' && <CartPage />}
        {route.page === 'checkout' && <CheckoutPage />}
        {route.page === 'order-confirmation' && <OrderConfirmationPage orderNumber={route.orderNumber} />}
        {route.page === 'booking' && (
          <BookingPage serviceId={route.serviceId} packageIndex={route.packageIndex} />
        )}
        {route.page === 'track-order' && <TrackOrderPage initialOrderNumber={route.orderNumber} />}
        {route.page === 'about' && <InfoPage page="about" />}
        {route.page === 'contact' && <InfoPage page="contact" />}
        {route.page === 'faq' && <InfoPage page="faq" />}
        {route.page === 'privacy-policy' && <InfoPage page="privacy-policy" />}
        {route.page === 'terms' && <InfoPage page="terms" />}
        {route.page === 'refund-policy' && <InfoPage page="refund-policy" />}
        {route.page === 'shipping-policy' && <InfoPage page="shipping-policy" />}
        {route.page === 'login' && <AuthPage mode="login" />}
        {route.page === 'register' && <AuthPage mode="register" />}
        {route.page === 'forgot-password' && <AuthPage mode="forgot-password" />}
        {route.page === 'account' && (
          <CustomerAccountPage section={route.section} orderId={route.orderId} />
        )}
      </main>
      <Footer />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <CartProvider>
        <AppRouter />
      </CartProvider>
    </AppProvider>
  );
}
