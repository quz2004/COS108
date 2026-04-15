// Section 7 – App 7
// Navbar.jsx – role-aware navigation bar.
//
// Rules:
//   - Not signed in → show "Sign in with Google" only (no Admin/POS links).
//   - Signed in as admin → show Products, Cart, Admin, Orders (admin), POS + user badge.
//   - Signed in as cashier → show Products, POS link + user badge.
//   - Signed in as customer → show Products, Cart, Orders link + user badge.
//
// App 7 changes:
//   - "My Orders" link added for customers (/store/orders).
//   - "Orders" link added for admins under the Admin section (/admin/orders).
//   - logout() now passes clearCart so the cart is emptied on sign-out.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt]
//   Update my React app to respect AuthContext roles:
//   - When no user, show "Sign in with Google" only.
//   - When logged in: show Hi <name>, role badge, Sign Out.
//   - If role === "admin", show links: Store, Admin, Orders (admin view), POS.
//   - If role === "cashier", show links: Store, POS.
//   - If role === "customer", show links: Store, My Orders.
//   - On sign out, also call clearCart() from CartContext.
// ─────────────────────────────────────────────────────────────────────────────

import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../auth/AuthContext';
import GoogleLoginButton from './GoogleLoginButton';

function Navbar() {
  const { cart, clearCart } = useCart();
  const { user, logout, isAdmin, isCashier } = useAuth();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const linkStyle = {
    color: '#c7d2fe',
    textDecoration: 'none',
    padding: '4px 8px',
    borderRadius: '4px',
  };

  const badgeColor = {
    admin:    '#16a34a',
    cashier:  '#d97706',
    customer: '#6b7280',
  };

  return (
    <nav style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '12px 24px',
      background: '#1e1b4b',
      color: '#fff',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <Link to="/store" style={{ fontWeight: 'bold', fontSize: '1.2em', color: '#fff', textDecoration: 'none' }}>
        Campus Tech Store
      </Link>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {/* Store + cart links – always visible when signed in */}
        {user && (
          <>
            <Link to="/store" style={linkStyle}>Products</Link>
            {(user.role === 'customer' || isAdmin) && (
              <Link to="/store/cart" style={linkStyle}>Cart ({cartCount})</Link>
            )}
            {/* My Orders – customers see their own order history */}
            {user.role === 'customer' && (
              <Link to="/store/orders" style={linkStyle}>My Orders</Link>
            )}
          </>
        )}

        {/* Admin link – only for admins */}
        {isAdmin && (
          <Link
            to="/admin"
            style={{
              ...linkStyle,
              background: '#4f46e5',
              color: '#fff',
              padding: '4px 12px',
              fontSize: '13px',
              fontWeight: '500',
            }}
          >
            Admin
          </Link>
        )}

        {/* Admin Orders link */}
        {isAdmin && (
          <Link
            to="/admin/orders"
            style={{
              ...linkStyle,
              background: '#7c3aed',
              color: '#fff',
              padding: '4px 12px',
              fontSize: '13px',
              fontWeight: '500',
            }}
          >
            Orders
          </Link>
        )}

        {/* POS link – for admins and cashiers */}
        {(isAdmin || isCashier) && (
          <Link
            to="/pos"
            style={{
              ...linkStyle,
              background: '#0891b2',
              color: '#fff',
              padding: '4px 12px',
              fontSize: '13px',
              fontWeight: '500',
            }}
          >
            POS
          </Link>
        )}

        {/* Auth section */}
        {user ? (
          <>
            <span style={{ color: '#c7d2fe', fontSize: '13px' }}>
              Hi, {user.name.split(' ')[0]}
            </span>
            <span style={{
              background: badgeColor[user.role] || '#6b7280',
              color: '#fff',
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: '600',
            }}>
              {user.role}
            </span>
            <button
              onClick={() => logout(clearCart)}
              style={{
                background: 'transparent',
                border: '1px solid #6b7280',
                color: '#c7d2fe',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              Sign out
            </button>
          </>
        ) : (
          <GoogleLoginButton />
        )}
      </div>
    </nav>
  );
}

export default Navbar;
