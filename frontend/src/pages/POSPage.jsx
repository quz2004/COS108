// Section 7 – App 6
// POSPage.jsx – web-based Point of Sale interface for admins and cashiers.
//
// Layout: two-column (product list on the left, POS cart/ticket on the right).
//
// Product list:
//   - Fetches all products from GET /api/products using the existing JWT.
//   - Shows name, price, stock, and an "Add" button per product.
//   - Dims and disables the Add button when stock is 0 (can't sell what you don't have).
//
// POS cart panel:
//   - Lists selected items with quantity, line total.
//   - +/- buttons to adjust quantity.
//   - "Remove" to take an item off the ticket entirely.
//   - Shows grand total.
//   - "Clear" button to start over.
//   - "Complete Sale" button:
//       - Sends POST /api/pos/sale with { items: [...] }
//       - On success: shows a receipt, clears the cart, refreshes product list.
//       - On error: shows an inline error message.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to create this file]
//
//   In my React project, create a POSPage component that:
//   - Fetches products from GET /api/products using the existing JWT.
//   - Shows a product list with: name, price, stock, and an "Add" button.
//   - Has a POS cart panel that:
//     - Lists selected items with quantity and line total.
//     - Shows grand total.
//     - Has "Clear" and "Complete sale" buttons.
//   - "Complete sale" sends POST /api/pos/sale with the items list.
//   - On success: shows a receipt, clears the cart, refreshes product stock.
//   - Use basic CSS (inline styles), beginner-friendly React, useAuth() for the token.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../utils/api';
import { useAuth } from '../auth/AuthContext';

function POSPage() {
  const { token, user } = useAuth();

  // ── Products state ─────────────────────────────────────────────────────────
  const [products,    setProducts]    = useState([]);
  const [loadingProd, setLoadingProd] = useState(true);
  const [prodError,   setProdError]   = useState(null);

  // ── Cart state ─────────────────────────────────────────────────────────────
  // cart: array of { product, quantity }
  const [cart, setCart] = useState([]);

  // ── Sale state ─────────────────────────────────────────────────────────────
  const [completing, setCompleting] = useState(false);
  const [saleError,  setSaleError]  = useState(null);
  const [receipt,    setReceipt]    = useState(null);   // last completed sale receipt

  // ── Fetch products ──────────────────────────────────────────────────────────
  const fetchProducts = useCallback(() => {
    setLoadingProd(true);
    setProdError(null);
    fetch(getApiUrl('/products'))
      .then(res => {
        if (!res.ok) throw new Error(`Server error ${res.status}`);
        return res.json();
      })
      .then(data => {
        setProducts(data);
        setLoadingProd(false);
      })
      .catch(err => {
        setProdError(err.message);
        setLoadingProd(false);
      });
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // ── Cart helpers ───────────────────────────────────────────────────────────

  function addToCart(product) {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        // Check we're not exceeding available stock
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      if (product.stock === 0) return prev;
      return [...prev, { product, quantity: 1 }];
    });
    setReceipt(null);
    setSaleError(null);
  }

  function updateQuantity(productId, delta) {
    setCart(prev =>
      prev
        .map(item => item.product.id === productId
          ? { ...item, quantity: item.quantity + delta }
          : item
        )
        .filter(item => item.quantity > 0)
    );
  }

  function removeFromCart(productId) {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  }

  function clearCart() {
    setCart([]);
    setReceipt(null);
    setSaleError(null);
  }

  // ── Complete sale ──────────────────────────────────────────────────────────

  async function completeSale() {
    if (cart.length === 0) return;
    setCompleting(true);
    setSaleError(null);
    setReceipt(null);

    try {
      const res = await fetch(getApiUrl('/pos/sale'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: cart.map(item => ({
            product_id: item.product.id,
            quantity:   item.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSaleError(data.error || `Server error ${res.status}`);
      } else {
        setReceipt(data);
        setCart([]);
        fetchProducts();   // refresh stock levels
      }
    } catch (err) {
      setSaleError('Network error – is Flask running?');
    } finally {
      setCompleting(false);
    }
  }

  // ── Derived ────────────────────────────────────────────────────────────────
  const cartTotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity, 0
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 60px)', background: '#f9fafb' }}>

      {/* ── Left: Product list ─────────────────────────────────────────── */}
      <div style={{
        flex: '1 1 60%', overflowY: 'auto',
        padding: '20px', borderRight: '1px solid #e5e7eb',
      }}>
        <h2 style={{ marginTop: 0, marginBottom: '16px', fontSize: '18px', color: '#1e1b4b' }}>
          Products
        </h2>

        {loadingProd && <p style={{ color: '#888' }}>Loading products…</p>}
        {prodError && (
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: '6px', padding: '10px 14px',
            color: '#dc2626', fontSize: '14px', marginBottom: '12px',
          }}>
            {prodError}
            <button
              onClick={fetchProducts}
              style={{ marginLeft: '12px', background: '#dc2626', color: '#fff',
                border: 'none', borderRadius: '4px', padding: '3px 10px', cursor: 'pointer' }}
            >Retry</button>
          </div>
        )}

        {!loadingProd && !prodError && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: '10px' }}>
            {products.map(p => {
              const outOfStock = p.stock === 0;
              const inCart = cart.find(i => i.product.id === p.id);
              const atMax = inCart && inCart.quantity >= p.stock;
              const disabled = outOfStock || atMax;

              return (
                <div key={p.id} style={{
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  padding: '12px',
                  opacity: outOfStock ? 0.55 : 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}>
                  <span style={{ fontWeight: '600', fontSize: '14px', color: '#111' }}>{p.name}</span>
                  <span style={{ color: '#4f46e5', fontWeight: '500', fontSize: '14px' }}>
                    ${Number(p.price).toFixed(2)}
                  </span>
                  <span style={{
                    fontSize: '12px',
                    color: p.stock < 5 ? '#dc2626' : '#6b7280',
                  }}>
                    Stock: {p.stock} {p.stock === 0 ? '(OUT)' : p.stock < 5 ? '(LOW)' : ''}
                  </span>
                  <button
                    onClick={() => addToCart(p)}
                    disabled={disabled}
                    style={{
                      marginTop: '6px',
                      padding: '5px 0',
                      background: disabled ? '#e5e7eb' : '#4f46e5',
                      color: disabled ? '#9ca3af' : '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: disabled ? 'not-allowed' : 'pointer',
                      fontSize: '13px',
                      fontWeight: '500',
                    }}
                  >
                    {outOfStock ? 'Out of stock' : atMax ? 'Max qty' : '+ Add'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Right: POS ticket ──────────────────────────────────────────── */}
      <div style={{
        width: '340px', flexShrink: 0,
        overflowY: 'auto',
        padding: '20px',
        background: '#fff',
        display: 'flex', flexDirection: 'column', gap: '12px',
      }}>
        <h2 style={{ marginTop: 0, fontSize: '18px', color: '#1e1b4b' }}>
          POS Ticket
          {user && (
            <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: '400', marginLeft: '8px' }}>
              {user.name}
            </span>
          )}
        </h2>

        {/* ── Cart items ────────────────────────────────────────────────── */}
        {cart.length === 0 ? (
          <p style={{ color: '#9ca3af', fontSize: '14px', textAlign: 'center', margin: '24px 0' }}>
            No items yet — click "+ Add" to begin.
          </p>
        ) : (
          <>
            {cart.map(item => (
              <div key={item.product.id} style={{
                display: 'flex', flexDirection: 'column', gap: '4px',
                padding: '10px', background: '#f9fafb',
                borderRadius: '6px', border: '1px solid #e5e7eb',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: '500', fontSize: '14px', flex: 1, marginRight: '8px' }}>
                    {item.product.name}
                  </span>
                  <span style={{ fontWeight: '600', color: '#4f46e5', fontSize: '14px' }}>
                    ${(item.product.price * item.quantity).toFixed(2)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '12px', color: '#6b7280' }}>
                    ${item.product.price.toFixed(2)} each
                  </span>
                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button
                      onClick={() => updateQuantity(item.product.id, -1)}
                      style={{ width: '24px', height: '24px', borderRadius: '4px', border: '1px solid #d1d5db',
                        background: '#f3f4f6', cursor: 'pointer', fontSize: '14px', lineHeight: '1' }}
                    >−</button>
                    <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: '600', fontSize: '14px' }}>
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id, +1)}
                      disabled={item.quantity >= item.product.stock}
                      style={{ width: '24px', height: '24px', borderRadius: '4px', border: '1px solid #d1d5db',
                        background: item.quantity >= item.product.stock ? '#f9fafb' : '#f3f4f6',
                        cursor: item.quantity >= item.product.stock ? 'not-allowed' : 'pointer',
                        fontSize: '14px', lineHeight: '1', color: item.quantity >= item.product.stock ? '#9ca3af' : '#111' }}
                    >+</button>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      style={{ marginLeft: '4px', background: 'transparent', border: 'none',
                        color: '#dc2626', cursor: 'pointer', fontSize: '13px', padding: '0 4px' }}
                    >✕</button>
                  </div>
                </div>
              </div>
            ))}

            {/* ── Grand total ───────────────────────────────────────────── */}
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              padding: '12px', background: '#f0fdf4',
              borderRadius: '6px', border: '1px solid #bbf7d0',
            }}>
              <span style={{ fontWeight: '700', fontSize: '16px' }}>Total</span>
              <span style={{ fontWeight: '700', fontSize: '16px', color: '#16a34a' }}>
                ${cartTotal.toFixed(2)}
              </span>
            </div>
          </>
        )}

        {/* ── Sale error ────────────────────────────────────────────────── */}
        {saleError && (
          <div style={{
            background: '#fef2f2', border: '1px solid #fecaca',
            borderRadius: '6px', padding: '10px 14px',
            color: '#dc2626', fontSize: '13px',
          }}>
            {saleError}
          </div>
        )}

        {/* ── Receipt ───────────────────────────────────────────────────── */}
        {receipt && (
          <div style={{
            background: '#f0fdf4', border: '1px solid #86efac',
            borderRadius: '6px', padding: '12px',
          }}>
            <p style={{ fontWeight: '700', color: '#16a34a', margin: '0 0 8px', fontSize: '14px' }}>
              ✓ Sale completed!
            </p>
            {receipt.items.map(i => (
              <p key={i.product_id} style={{ margin: '2px 0', fontSize: '13px', color: '#374151' }}>
                {i.name} × {i.quantity} = ${i.line_total.toFixed(2)}
              </p>
            ))}
            <p style={{ fontWeight: '700', margin: '8px 0 0', fontSize: '14px' }}>
              Grand total: ${receipt.grand_total.toFixed(2)}
            </p>
          </div>
        )}

        {/* ── Action buttons ────────────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
          <button
            onClick={clearCart}
            disabled={cart.length === 0 && !receipt}
            style={{
              flex: 1, padding: '10px',
              background: '#f3f4f6', color: '#374151',
              border: '1px solid #d1d5db', borderRadius: '6px',
              cursor: cart.length === 0 && !receipt ? 'not-allowed' : 'pointer',
              fontSize: '14px', fontWeight: '500',
              opacity: cart.length === 0 && !receipt ? 0.5 : 1,
            }}
          >
            Clear
          </button>
          <button
            onClick={completeSale}
            disabled={cart.length === 0 || completing}
            style={{
              flex: 2, padding: '10px',
              background: cart.length === 0 || completing ? '#9ca3af' : '#16a34a',
              color: '#fff',
              border: 'none', borderRadius: '6px',
              cursor: cart.length === 0 || completing ? 'not-allowed' : 'pointer',
              fontSize: '14px', fontWeight: '600',
            }}
          >
            {completing ? 'Processing…' : 'Complete Sale'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default POSPage;
