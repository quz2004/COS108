// Section 7 – App 6
// App.jsx – routes for store, admin, and POS with role-based guards.
//
// Routes:
//   /          → redirects to /store
//   /store     → customer storefront (StoreLayout + cart) – public
//   /admin     → admin panel (AdminLayout) – requires role: admin
//   /pos       → POS view (POSLayout) – requires role: admin or cashier
//
// New in App 6: /pos route with POSLayout and POSPage.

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
          </Route>

          {/* Admin routes – requires admin role */}
          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminInventoryPage />} />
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
