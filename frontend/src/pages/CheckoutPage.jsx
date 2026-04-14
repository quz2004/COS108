// Section 6 – Part 2, Step 4 (App 6)
// CheckoutPage shows a clear message when the cart is empty (e.g. after a backend failure).

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

function CheckoutPage() {
  const { cart, total } = useCart();

  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [phone,   setPhone]   = useState('');
  const [address, setAddress] = useState('');
  const [city,    setCity]    = useState('');
  const [usState, setUsState] = useState('');
  const [zip,     setZip]     = useState('');

  const [errors,    setErrors]    = useState({});
  const [submitted, setSubmitted] = useState(false);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSubmitted(true);
  };

  // Guard: cart is empty (products failed to load or user navigated here directly)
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
              disabled={!isFormValid}
              style={{
                padding: '12px 24px',
                background: isFormValid ? '#4f46e5' : '#9ca3af',
                color: '#fff', border: 'none', borderRadius: '4px',
                cursor: isFormValid ? 'pointer' : 'not-allowed',
                width: '100%', marginTop: '8px', fontSize: '1em',
              }}
            >
              Place Order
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
