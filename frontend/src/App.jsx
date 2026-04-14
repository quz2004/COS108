// Section 6 – Connected Store
// Clean app with only the store routes.
// Visit http://localhost:5173/store to start.

import './index.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import StoreLayout from './layouts/StoreLayout';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Routes>
          {/* Redirect root to the store */}
          <Route path="/" element={<Navigate to="/store" replace />} />

          {/* All store routes share the StoreLayout (Navbar + Outlet) */}
          <Route path="/store" element={<StoreLayout />}>
            <Route index element={<ProductsPage />} />
            <Route path="product/:id" element={<ProductDetailPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
          </Route>
        </Routes>
      </CartProvider>
    </BrowserRouter>
  );
}
