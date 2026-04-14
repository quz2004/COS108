// Section 6 – Part 2, Step 2 (App 4)
// CartPage uses only CartContext data (no productData.js).
// Shows stock info from cart items and warns when quantity is at the stock limit.

import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

function CartPage() {
  const { cart, removeFromCart, updateQuantity, total } = useCart();

  if (cart.length === 0) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', background: '#fff', color: '#111', minHeight: '100vh' }}>
        <h2 style={{ marginBottom: '16px' }}>Your cart is empty</h2>
        <Link to="/store" style={{ color: '#4f46e5' }}>Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>
      <div style={{ maxWidth: '700px', margin: '0 auto' }}>

        <h1 style={{ marginBottom: '24px' }}>Shopping Cart</h1>

        {cart.map(item => {
          const atStockLimit = item.quantity >= item.stock;
          return (
            <div key={item.productId} style={{
              display: 'flex', alignItems: 'center', gap: '16px',
              borderBottom: '1px solid #f0f0f0', padding: '16px 0',
            }}>
              <img
                src={item.image}
                alt={item.name}
                style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '4px', flexShrink: 0 }}
              />

              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 'bold', margin: '0 0 4px' }}>{item.name}</p>
                <p style={{ color: '#888', margin: 0, fontSize: '14px' }}>${item.price}</p>
                {/* Stock info from cart item (originally from API) */}
                {atStockLimit && (
                  <p style={{ color: 'orange', fontSize: '12px', margin: '4px 0 0' }}>
                    Max quantity reached ({item.stock} in stock)
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                  style={{ width: '28px', height: '28px', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer', background: '#fff' }}
                >−</button>
                <span style={{ minWidth: '24px', textAlign: 'center' }}>{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                  disabled={atStockLimit}
                  style={{
                    width: '28px', height: '28px', border: '1px solid #ddd', borderRadius: '4px',
                    cursor: atStockLimit ? 'not-allowed' : 'pointer',
                    background: atStockLimit ? '#f3f4f6' : '#fff',
                    color: atStockLimit ? '#9ca3af' : '#111',
                  }}
                >+</button>
              </div>

              <span style={{ minWidth: '70px', textAlign: 'right', fontWeight: 'bold' }}>
                ${(item.price * item.quantity).toFixed(2)}
              </span>

              <button
                onClick={() => removeFromCart(item.productId)}
                style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#9ca3af' }}
              >×</button>
            </div>
          );
        })}

        <div style={{ textAlign: 'right', marginTop: '24px' }}>
          <p style={{ fontSize: '1.3em', fontWeight: 'bold' }}>
            Total: ${total.toFixed(2)}
          </p>
          <Link to="/store/checkout">
            <button style={{
              padding: '12px 24px', background: '#4f46e5', color: '#fff',
              border: 'none', borderRadius: '4px', cursor: 'pointer',
              marginTop: '16px', fontSize: '1em',
            }}>
              Proceed to Checkout
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default CartPage;
