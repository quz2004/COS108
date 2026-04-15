// Section 7 – App 7
// OrderHistoryPage.jsx – customer's order history.
//
// Features:
//   - Fetches GET /api/orders/my and lists the user's orders (newest first).
//   - Each order shows: order #, date, total, status badge.
//   - Clicking an order expands it to show the line items.
//   - Status badge colors: pending=yellow, fulfilled=green, refunded=red.
//   - Handles loading, empty state, and API errors gracefully.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to create this file]
//
//   Create OrderHistoryPage.jsx for my React + Flask app:
//   - Fetch GET /api/orders/my with the JWT token from AuthContext.
//   - Show a list of the user's orders (newest first).
//   - Each row shows: Order #id, date, total, and a status badge
//     (pending=yellow, fulfilled=green, refunded=red).
//   - Clicking a row toggles an expanded panel showing the line items
//     (name, quantity, unit price, line total).
//   - Handle loading spinner, empty state ("No orders yet"), and API errors.
//   Use beginner-friendly React (useState, useEffect) and inline styles.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

// ── Status badge ──────────────────────────────────────────────────────────────

const STATUS_COLORS = {
  pending:   { background: '#fef3c7', color: '#92400e', border: '#fde68a' },
  fulfilled: { background: '#d1fae5', color: '#065f46', border: '#a7f3d0' },
  refunded:  { background: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
};

function StatusBadge({ status }) {
  const style = STATUS_COLORS[status] || STATUS_COLORS.pending;
  return (
    <span style={{
      padding: '2px 10px',
      borderRadius: '999px',
      fontSize: '12px',
      fontWeight: '600',
      background: style.background,
      color:      style.color,
      border:     `1px solid ${style.border}`,
    }}>
      {status}
    </span>
  );
}

// ── Order row ─────────────────────────────────────────────────────────────────

function OrderRow({ order }) {
  const [expanded, setExpanded] = useState(false);

  const date = new Date(order.created_at + 'Z').toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });

  return (
    <div style={{
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      marginBottom: '12px',
      overflow: 'hidden',
    }}>
      {/* Header row */}
      <button
        onClick={() => setExpanded(prev => !prev)}
        style={{
          display: 'flex',
          width: '100%',
          alignItems: 'center',
          gap: '16px',
          padding: '14px 18px',
          background: '#f9fafb',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          fontSize: '14px',
          color: '#111',
        }}
      >
        <span style={{ fontWeight: '600', minWidth: '80px' }}>#{order.id}</span>
        <span style={{ flex: 1, color: '#6b7280' }}>{date}</span>
        <StatusBadge status={order.status} />
        <span style={{ fontWeight: '600', minWidth: '80px', textAlign: 'right' }}>
          ${order.total.toFixed(2)}
        </span>
        <span style={{ color: '#9ca3af', fontSize: '12px' }}>{expanded ? '▲' : '▼'}</span>
      </button>

      {/* Expanded items */}
      {expanded && (
        <div style={{ padding: '14px 18px', borderTop: '1px solid #e5e7eb' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ color: '#6b7280', textAlign: 'left' }}>
                <th style={{ paddingBottom: '8px', fontWeight: '500' }}>Item</th>
                <th style={{ paddingBottom: '8px', fontWeight: '500', textAlign: 'right' }}>Qty</th>
                <th style={{ paddingBottom: '8px', fontWeight: '500', textAlign: 'right' }}>Unit Price</th>
                <th style={{ paddingBottom: '8px', fontWeight: '500', textAlign: 'right' }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map(item => (
                <tr key={item.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '6px 0' }}>{item.name}</td>
                  <td style={{ padding: '6px 0', textAlign: 'right' }}>{item.quantity}</td>
                  <td style={{ padding: '6px 0', textAlign: 'right' }}>${item.price.toFixed(2)}</td>
                  <td style={{ padding: '6px 0', textAlign: 'right' }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ textAlign: 'right', marginTop: '10px', fontWeight: '600' }}>
            Order Total: ${order.total.toFixed(2)}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

function OrderHistoryPage() {
  const { token } = useAuth();
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    async function fetchOrders() {
      try {
        const resp = await fetch(`${API}/api/orders/my`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!resp.ok) throw new Error('Failed to load orders');
        setOrders(await resp.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, [token]);

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>
        Loading your orders…
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#dc2626' }}>
        {error}
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1>My Orders</h1>
          <Link to="/store" style={{
            color: '#4f46e5', textDecoration: 'none', fontSize: '14px',
          }}>
            ← Back to Products
          </Link>
        </div>

        {orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0', color: '#6b7280' }}>
            <p style={{ fontSize: '1.1em', marginBottom: '16px' }}>No orders yet.</p>
            <Link to="/store" style={{
              display: 'inline-block', padding: '10px 20px',
              background: '#4f46e5', color: '#fff',
              borderRadius: '4px', textDecoration: 'none',
            }}>
              Start Shopping
            </Link>
          </div>
        ) : (
          orders.map(order => <OrderRow key={order.id} order={order} />)
        )}
      </div>
    </div>
  );
}

export default OrderHistoryPage;
