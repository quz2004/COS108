// Section 7 – App 7
// CheckoutPage – submit cart to POST /api/orders, then clear the cart.
//
// Changes from App 6:
//   - Imports useAuth to get the JWT token.
//   - handleSubmit now calls POST /api/orders with the cart items.
//   - On success, calls clearCart() so the cart is empty after checkout.
//   - Shows order id in the confirmation screen.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to update this file]
//
//   Update CheckoutPage.jsx so that when the form is submitted:
//   1. Send POST /api/orders with the cart items to the Flask backend.
//      Include the JWT token in the Authorization header.
//   2. If the request succeeds, call clearCart() to empty the cart.
//   3. Show the order id returned by the backend in the confirmation message.
//   4. If the request fails, show an error message – don't clear the cart.
//   Use useAuth() for the token and useCart() for items + clearCart.
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../auth/AuthContext';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const { token } = useAuth();

  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [phone,   setPhone]   = useState('');
  const [address, setAddress] = useState('');
  const [city,    setCity]    = useState('');
  const [usState, setUsState] = useState('');
  const [zip,     setZip]     = useState('');

  const [errors,    setErrors]    = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [orderId,   setOrderId]   = useState(null);
  const [apiError,  setApiError]  = useState('');
  const [loading,   setLoading]   = useState(false);

  const shipping   = 10;
  const tax        = total * 0.08;
  const grandTotal = total + shipping + tax;

  const validate = () => {
    const errs = {};
    if (!name.trim())           errs.name    = 'Name is required';
    if (!email.includes('@'))   errs.email   = 'Enter a valid email';
    const digits = phone.replace(/\D/g, '');
    if (phone && digits.length !== 10) errs.phone = 'Phone must be 10 digits';
    if (!address.trim())        errs.address = 'Address is required';
    if (!city.trim())           errs.city    = 'City is required';
    if (!usState.trim())        errs.state   = 'State is required';
    if (!zip.trim())            errs.zip     = 'ZIP is required';
    return errs;
  };

  const isFormValid = name.trim() !== '' && email.trim() !== '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    setApiError('');

    try {
      const resp = await fetch(`${API}/api/orders`, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map(item => ({
            product_id: item.productId,
            name:       item.name,
            price:      item.price,
            quantity:   item.quantity,
          })),
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || 'Order submission failed');
      }

      const order = await resp.json();
      setOrderId(order.id);
      clearCart();          // ← cart is cleared only on success
      setSubmitted(true);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Guard: cart is empty
  if (cart.length === 0 && !submitted) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', background: '#fff', color: '#111', minHeight: '100vh' }}>
        <h2 style={{ marginBottom: '16px', color: '#555' }}>Your cart is empty or products failed to load.</h2>
        <p style={{ color: '#888', marginBottom: '24px', fontSize: '14px' }}>
          Add items to your cart before checking out.
        </p>
        <Link to="/store" style={{
          display: 'inline-block', padding: '10px 20px',
          background: '#4f46e5', color: '#fff',
          borderRadius: '4px', textDecoration: 'none',
        }}>
          Back to Products
        </Link>
      </div>
    );
  }

  if (submitted) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', background: '#fff', color: '#111', minHeight: '100vh' }}>
        <h2 style={{ color: '#16a34a', marginBottom: '16px' }}>Order Placed!</h2>
        <p>Thank you, {name}! A confirmation has been sent to <strong>{email}</strong>.</p>
        {orderId && <p style={{ color: '#6b7280', marginTop: '8px' }}>Order #{orderId}</p>}
        <div style={{ marginTop: '24px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <Link to="/store" style={{
            display: 'inline-block', padding: '10px 20px',
            background: '#4f46e5', color: '#fff',
            borderRadius: '4px', textDecoration: 'none',
          }}>
            Continue Shopping
          </Link>
          <Link to="/store/orders" style={{
            display: 'inline-block', padding: '10px 20px',
            background: '#f3f4f6', color: '#111',
            borderRadius: '4px', textDecoration: 'none',
            border: '1px solid #e5e7eb',
          }}>
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const inputStyle = (field) => ({
    display: 'block', width: '100%', padding: '8px 10px', marginBottom: '4px',
    borderRadius: '4px', fontSize: '14px',
    border: `1px solid ${errors[field] ? '#dc2626' : '#ddd'}`,
  });
  const errorStyle = { color: '#dc2626', fontSize: '12px', marginBottom: '10px' };

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        <h1 style={{ marginBottom: '24px' }}>Checkout</h1>

        {apiError && (
          <div style={{
            background: '#fee2e2', border: '1px solid #fca5a5',
            color: '#dc2626', padding: '12px 16px', borderRadius: '6px',
            marginBottom: '16px', fontSize: '14px',
          }}>
            {apiError}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>

          <form onSubmit={handleSubmit}>
            <h3 style={{ marginBottom: '12px' }}>Customer Information</h3>

            <label>Full Name *</label>
            <input style={inputStyle('name')} value={name}
              onChange={e => { setName(e.target.value); setErrors(prev => ({ ...prev, name: '' })); }}
              placeholder="Jane Smith" />
            {errors.name && <p style={errorStyle}>{errors.name}</p>}

            <label>Email *</label>
            <input style={inputStyle('email')} type="text" value={email}
              onChange={e => { setEmail(e.target.value); setErrors(prev => ({ ...prev, email: '' })); }}
              placeholder="jane@example.com" />
            {errors.email && <p style={errorStyle}>{errors.email}</p>}

            <label>Phone</label>
            <input style={inputStyle('phone')} value={phone}
              onChange={e => { setPhone(e.target.value); setErrors(prev => ({ ...prev, phone: '' })); }}
              placeholder="555-867-5309" />
            {errors.phone && <p style={errorStyle}>{errors.phone}</p>}

            <h3 style={{ marginBottom: '12px', marginTop: '8px' }}>Shipping Address</h3>

            <label>Street Address</label>
            <input style={inputStyle('address')} value={address}
              onChange={e => { setAddress(e.target.value); setErrors(prev => ({ ...prev, address: '' })); }}
              placeholder="123 Main St" />
            {errors.address && <p style={errorStyle}>{errors.address}</p>}

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' }}>
              <div>
                <label>City</label>
                <input style={inputStyle('city')} value={city} onChange={e => setCity(e.target.value)} placeholder="Boston" />
                {errors.city && <p style={errorStyle}>{errors.city}</p>}
              </div>
              <div>
                <label>State</label>
                <input style={inputStyle('state')} value={usState} onChange={e => setUsState(e.target.value)} placeholder="MA" />
                {errors.state && <p style={errorStyle}>{errors.state}</p>}
              </div>
              <div>
                <label>ZIP</label>
                <input style={inputStyle('zip')} value={zip} onChange={e => setZip(e.target.value)} placeholder="02101" />
                {errors.zip && <p style={errorStyle}>{errors.zip}</p>}
              </div>
            </div>

            <button
              type="submit"
              disabled={!isFormValid || loading}
              style={{
                padding: '12px 24px',
                background: isFormValid && !loading ? '#4f46e5' : '#9ca3af',
                color: '#fff', border: 'none', borderRadius: '4px',
                cursor: isFormValid && !loading ? 'pointer' : 'not-allowed',
                width: '100%', marginTop: '8px', fontSize: '1em',
              }}
            >
              {loading ? 'Placing Order…' : 'Place Order'}
            </button>
          </form>

          <div style={{
            background: '#f9fafb', padding: '24px', borderRadius: '8px',
            alignSelf: 'start', border: '1px solid #e5e7eb',
          }}>
            <h3 style={{ marginBottom: '16px' }}>Order Summary</h3>

            {cart.length === 0 ? (
              <p style={{ color: '#888', fontSize: '14px' }}>Cart is empty.</p>
            ) : (
              cart.map(item => (
                <div key={item.productId} style={{
                  display: 'flex', justifyContent: 'space-between',
                  marginBottom: '8px', fontSize: '14px',
                }}>
                  <span>{item.name} × {item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))
            )}

            <hr style={{ margin: '16px 0', border: 'none', borderTop: '1px solid #e5e7eb' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#666' }}>
              <span>Subtotal</span><span>${total.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#666' }}>
              <span>Shipping</span><span>${shipping.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#666' }}>
              <span>Tax (8%)</span><span>${tax.toFixed(2)}</span>
            </div>
            <hr style={{ margin: '16px 0', border: 'none', borderTop: '1px solid #e5e7eb' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.1em' }}>
              <span>Total</span><span>${grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CheckoutPage;
