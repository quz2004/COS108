// Section 7 – Part 1
// Navbar.jsx – store navigation bar.
// Added "Admin" link so students can navigate to the admin panel from the store.
// (In Part 2 this link will be gated behind Google sign-in.)

import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

function Navbar() {
  const { cart } = useCart();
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
        {/* Admin link – visible to everyone for now; auth added in Section 7 Part 2 */}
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
      </div>
    </nav>
  );
}

export default Navbar;
