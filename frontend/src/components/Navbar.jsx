// Section 7 – Part 3
// Navbar.jsx – store navigation bar with auth-aware links.
//
// When no user is logged in:
//   - Shows "Sign in with Google" button.
// When logged in:
//   - Shows "Hi, <name>" and a Sign Out button.
//   - Admin link is always visible in this app (App 4).
//     Route-level protection is added in App 5.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt: see GoogleLoginButton.jsx and AuthContext.jsx]
// ─────────────────────────────────────────────────────────────────────────────

import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../auth/AuthContext';
import GoogleLoginButton from './GoogleLoginButton';

function Navbar() {
  const { cart } = useCart();
  const { user, logout } = useAuth();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const linkStyle = {
    color: '#c7d2fe',
    textDecoration: 'none',
    padding: '4px 8px',
    borderRadius: '4px',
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
        <Link to="/store" style={linkStyle}>Products</Link>
        <Link to="/store/cart" style={linkStyle}>Cart ({cartCount})</Link>

        {/* Admin link – visible for all users in App 4; gated by role in App 5 */}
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

        {/* Auth section */}
        {user ? (
          <>
            <span style={{ color: '#c7d2fe', fontSize: '13px' }}>
              Hi, {user.name.split(' ')[0]}
            </span>
            <span style={{
              background: user.role === 'admin' ? '#16a34a' : '#6b7280',
              color: '#fff',
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: '600',
            }}>
              {user.role}
            </span>
            <button
              onClick={logout}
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
