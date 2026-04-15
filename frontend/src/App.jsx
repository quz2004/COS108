// Section 7 – App 7
// App.jsx – routes for store, admin, POS, and orders with role-based guards.
//
// Routes:
//   /                    → redirects to /store
//   /store               → customer storefront (StoreLayout + cart) – public
//   /store/orders        → customer order history – requires any login
//   /admin               → admin panel (AdminLayout) – requires role: admin
//   /admin/orders        → admin order management – requires role: admin
//   /pos                 → POS view (POSLayout) – requires role: admin or cashier
//
// New in App 7: /store/orders and /admin/orders routes.

import './index.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import StoreLayout from './layouts/StoreLayout';
import AdminLayout from './layouts/AdminLayout';
import POSLayout from './layouts/POSLayout';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminInventoryPage from './pages/AdminInventoryPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import POSPage from './pages/POSPage';
import RequireRole from './auth/RequireRole';

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          {/* Redirect root to the store */}
          <Route path="/" element={<Navigate to="/store" replace />} />

          {/* Customer store routes – public */}
          <Route path="/store" element={<StoreLayout />}>
            <Route index element={<ProductsPage />} />
            <Route path="product/:id" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            {/* Order history – any logged-in user (customer, admin, or cashier) */}
            <Route element={<RequireRole roles={['customer', 'admin', 'cashier']} />}>
              <Route path="orders" element={<OrderHistoryPage />} />
            </Route>
          </Route>

          {/* Admin routes – requires admin role */}
          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminInventoryPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
            </Route>
          </Route>

          {/* POS routes – requires admin or cashier role */}
          <Route element={<RequireRole roles={['admin', 'cashier']} />}>
            <Route path="/pos" element={<POSLayout />}>
              <Route index element={<POSPage />} />
            </Route>
          </Route>
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}
