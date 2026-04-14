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
      <div style={{ display: 'flex', gap: '8px' }}>
        <Link to="/store" style={linkStyle}>Products</Link>
        <Link to="/store/cart" style={linkStyle}>Cart ({cartCount})</Link>
      </div>
    </nav>
  );
}

export default Navbar;
