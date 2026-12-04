import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { initializeAuthPageBehaviors } from './services/authPageBehaviors.js';
import './services/catalogPageBehaviors.js';
import HomePage from './pages/HomePage.jsx';
import AddressesPage from './pages/user/AddressesPage.jsx';
import CartPage from './pages/user/CartPage.jsx';
import EditProfilePage from './pages/user/EditProfilePage.jsx';
import ForgotPasswordPage from './pages/user/ForgotPasswordPage.jsx';
import LoginPage from './pages/user/LoginPage.jsx';
import ProductDetailPage from './pages/user/ProductDetailPage.jsx';
import ProductListPage from './pages/user/ProductListPage.jsx';
import OffersPage from './pages/user/OffersPage.jsx';
import ReviewsPage from './pages/user/ReviewsPage.jsx';
import ContactPage from './pages/user/ContactPage.jsx';
import ProfilePage from './pages/user/ProfilePage.jsx';
import RegisterPage from './pages/user/RegisterPage.jsx';
import ResetPasswordPage from './pages/user/ResetPasswordPage.jsx';
import VerifyOtpPage from './pages/user/VerifyOtpPage.jsx';
import WishlistPage from './pages/user/WishlistPage.jsx';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx';
import AdminCustomersPage from './pages/admin/AdminCustomersPage.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx';
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx';
import AdminInventoryPage from './pages/admin/AdminInventoryPage.jsx';
import AdminCouponsPage from './pages/admin/AdminCouponsPage.jsx';
import CheckoutPage from './pages/user/CheckoutPage.jsx';
import OrdersPage from './pages/user/OrdersPage.jsx';
import OrderDetailPage from './pages/user/OrderDetailPage.jsx';
import PaymentResultPage from './pages/user/PaymentResultPage.jsx';
import WalletPage from './pages/user/WalletPage.jsx';
import AdminWalletPage from './pages/admin/AdminWalletPage.jsx';

function PaymentSuccessPage() {
  return <PaymentResultPage />;
}
PaymentSuccessPage.pageTitle = 'Order confirmed | SecureLens';
PaymentSuccessPage.bodyClass = PaymentResultPage.bodyClass;

function PaymentFailurePage() {
  return <PaymentResultPage failed />;
}
PaymentFailurePage.pageTitle = 'Payment not completed | SecureLens';
PaymentFailurePage.bodyClass = PaymentResultPage.bodyClass;

const pages = [
  { paths: ['/', '/index'], Page: HomePage },
  { paths: ['/pages/user/addresses'], Page: AddressesPage },
  { paths: ['/pages/user/cart'], Page: CartPage },
  { paths: ['/pages/user/checkout'], Page: CheckoutPage },
  { paths: ['/pages/user/orders'], Page: OrdersPage },
  { paths: ['/pages/user/offers'], Page: OffersPage },
  { paths: ['/pages/user/reviews'], Page: ReviewsPage },
  { paths: ['/pages/user/contact'], Page: ContactPage },
  { paths: ['/pages/user/order'], Page: OrderDetailPage },
  { paths: ['/pages/user/payment-success'], Page: PaymentSuccessPage },
  { paths: ['/pages/user/payment-failure'], Page: PaymentFailurePage },
  { paths: ['/pages/user/edit-profile'], Page: EditProfilePage },
  { paths: ['/pages/user/forgot-password'], Page: ForgotPasswordPage },
  { paths: ['/pages/user/login'], Page: LoginPage },
  { paths: ['/pages/user/product'], Page: ProductDetailPage },
  { paths: ['/pages/user/product'], Page: ProductListPage },
  { paths: ['/pages/user/profile'], Page: ProfilePage },
  { paths: ['/pages/user/register'], Page: RegisterPage },
  { paths: ['/pages/user/reset-password'], Page: ResetPasswordPage },
  { paths: ['/pages/user/verify-otp'], Page: VerifyOtpPage },
  { paths: ['/pages/user/wishlist'], Page: WishlistPage },
  { paths: ['/pages/user/wallet'], Page: WalletPage },
  { paths: ['/pages/admin/categories'], Page: AdminCategoriesPage },
  { paths: ['/pages/admin/customers'], Page: AdminCustomersPage },
  { paths: ['/pages/admin/login'], Page: AdminLoginPage },
  { paths: ['/pages/admin/products'], Page: AdminProductsPage },
  { paths: ['/pages/admin/orders'], Page: AdminOrdersPage },
  { paths: ['/pages/admin/inventory'], Page: AdminInventoryPage },
  { paths: ['/pages/admin/coupons'], Page: AdminCouponsPage },
  { paths: ['/pages/admin/wallet'], Page: AdminWalletPage },
];

function RoutedPage({ Page }) {
  const location = useLocation();
  const page = pages.find((item) => item.Page === Page);

  useEffect(() => {
    document.title = page?.Page.pageTitle || 'SecureLens';
    document.body.className = page?.Page.bodyClass || '';
    initializeAuthPageBehaviors();
    window.initializeCatalogPageBehaviors?.();
  }, [location.pathname, Page, page]);

  return <Page />;
}

function NotFound() {
  useEffect(() => {
    document.title = 'Page not found | SecureLens';
    document.body.className = 'storefront';
  }, []);

  return (
    <main className="catalog-empty-state react-not-found">
      <h1>Page not found</h1>
      <p>This SecureLens page is not available.</p>
      <Link className="button primary" to="/">
        Return home
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {pages.flatMap(({ paths, Page }) =>
          paths.map((routePath) => (
            <Route key={routePath} path={routePath} element={<RoutedPage Page={Page} />} />
          )),
        )}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
