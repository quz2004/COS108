// Section 7 – Part 1
// App.jsx – routes for both the customer store and the admin area.
//
// Routes:
//   /          → redirects to /store
//   /store     → customer storefront (StoreLayout + cart)
//   /admin     → admin panel (AdminLayout, no cart)
//
// New in Section 7: /admin route with AdminLayout and AdminInventoryPage.

import './index.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import StoreLayout from './layouts/StoreLayout';
import AdminLayout from './layouts/AdminLayout';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import AdminInventoryPage from './pages/AdminInventoryPage';

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          {/* Redirect root to the store */}
          <Route path="/" element={<Navigate to="/store" replace />} />

          {/* Customer store routes – share StoreLayout (Navbar + cart) */}
          <Route path="/store" element={<StoreLayout />}>
            <Route index element={<ProductsPage />} />
            <Route path="product/:id" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
          </Route>

          {/* Admin routes – share AdminLayout (admin header, no cart) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminInventoryPage />} />
          </Route>
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}
