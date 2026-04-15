// Section 7 – App 7
// AdminOrdersPage.jsx – admin view of all orders.
//
// Features:
//   - Fetches GET /api/orders (admin JWT required).
//   - Shows all orders in a table: #, customer email, date, items, total, status.
//   - Fulfill button (pending → fulfilled).
//   - Refund button (pending or fulfilled → refunded).
//   - Modify button: inline form to adjust item quantities in a pending order.
//   - Status badge colors: pending=yellow, fulfilled=green, refunded=red.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to create this file]
//
//   Create AdminOrdersPage.jsx for my React + Flask app:
//   - Fetch GET /api/orders (admin only) with the JWT from AuthContext.
//   - Display a table with columns: Order #, Customer, Date, Total, Status, Actions.
//   - Actions column:
//       Pending orders: "Fulfill" button + "Refund" button + "Modify" button.
//       Fulfilled orders: "Refund" button only.
//       Refunded orders: no action buttons.
//   - "Modify" shows an inline edit form below the row where the admin can
//     change quantities (integers >= 1) for each line item and save.
//   - Each action calls the appropriate backend endpoint with the admin JWT.
//   - Refresh the order list after a successful action.
//   Use beginner-friendly React (useState, useEffect) and inline styles.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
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

function AdminOrderRow({ order, token, onRefresh }) {
  const [modifying,  setModifying]  = useState(false);
  const [editItems,  setEditItems]  = useState(order.items.map(i => ({ ...i })));
  const [actionError, setActionError] = useState('');

  const date = new Date(order.created_at + 'Z').toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  async function doAction(url, method = 'POST', body = null) {
    setActionError('');
    try {
      const opts = {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      };
      const resp = await fetch(url, opts);
      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || 'Action failed');
      }
      onRefresh();
    } catch (err) {
      setActionError(err.message);
    }
  }

  function handleFulfill() {
    doAction(`${API}/api/orders/${order.id}/fulfill`);
  }

  function handleRefund() {
    doAction(`${API}/api/orders/${order.id}/refund`);
  }

  function handleSaveModify() {
    doAction(
      `${API}/api/orders/${order.id}`,
      'PUT',
      {
        items: editItems.map(i => ({
          product_id: i.product_id,
          name:       i.name,
          price:      i.price,
          quantity:   Number(i.quantity),
        })),
      },
    );
    setModifying(false);
  }

  const btnBase = {
    padding: '4px 10px',
    borderRadius: '4px',
    border: 'none',
    fontSize: '12px',
    cursor: 'pointer',
    fontWeight: '500',
  };

  return (
    <>
      <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
        <td style={{ padding: '12px 8px', fontWeight: '600' }}>#{order.id}</td>
        <td style={{ padding: '12px 8px', fontSize: '13px', color: '#374151' }}>
          {order.user_email}
        </td>
        <td style={{ padding: '12px 8px', fontSize: '13px', color: '#6b7280' }}>{date}</td>
        <td style={{ padding: '12px 8px', fontSize: '13px' }}>
          {order.items.map(i => `${i.name} ×${i.quantity}`).join(', ')}
        </td>
        <td style={{ padding: '12px 8px', fontWeight: '600' }}>${order.total.toFixed(2)}</td>
        <td style={{ padding: '12px 8px' }}><StatusBadge status={order.status} /></td>
        <td style={{ padding: '12px 8px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {order.status === 'pending' && (
              <>
                <button
                  style={{ ...btnBase, background: '#d1fae5', color: '#065f46' }}
                  onClick={handleFulfill}
                >
                  Fulfill
                </button>
                <button
                  style={{ ...btnBase, background: '#f3f4f6', color: '#374151' }}
                  onClick={() => { setModifying(prev => !prev); setActionError(''); }}
                >
                  {modifying ? 'Cancel' : 'Modify'}
                </button>
              </>
            )}
            {order.status !== 'refunded' && (
              <button
                style={{ ...btnBase, background: '#fee2e2', color: '#991b1b' }}
                onClick={handleRefund}
              >
                Refund
              </button>
            )}
          </div>
          {actionError && (
            <p style={{ color: '#dc2626', fontSize: '11px', marginTop: '4px' }}>{actionError}</p>
          )}
        </td>
      </tr>

      {/* Inline modify form */}
      {modifying && (
        <tr>
          <td colSpan={7} style={{ background: '#f9fafb', padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
            <p style={{ fontWeight: '600', marginBottom: '10px', fontSize: '13px' }}>
              Modify Order #{order.id}
            </p>
            {editItems.map((item, idx) => (
              <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                <span style={{ flex: 1, fontSize: '13px' }}>{item.name}</span>
                <span style={{ fontSize: '12px', color: '#6b7280' }}>${item.price.toFixed(2)} each</span>
                <label style={{ fontSize: '12px' }}>Qty:</label>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={e => {
                    const updated = [...editItems];
                    updated[idx] = { ...updated[idx], quantity: parseInt(e.target.value, 10) || 1 };
                    setEditItems(updated);
                  }}
                  style={{
                    width: '64px', padding: '4px 6px',
                    border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '13px',
                  }}
                />
              </div>
            ))}
            <button
              style={{ ...btnBase, background: '#4f46e5', color: '#fff', padding: '6px 16px', marginTop: '8px' }}
              onClick={handleSaveModify}
            >
              Save Changes
            </button>
          </td>
        </tr>
      )}
    </>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

function AdminOrdersPage() {
  const { token } = useAuth();
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  async function fetchOrders() {
    setLoading(true);
    try {
      const resp = await fetch(`${API}/api/orders`, {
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

  useEffect(() => { fetchOrders(); }, [token]);  // eslint-disable-line

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#6b7280' }}>
        Loading orders…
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
    <div style={{ padding: '24px', color: '#111' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ margin: 0 }}>All Orders</h1>
        <button
          onClick={fetchOrders}
          style={{
            padding: '6px 14px', background: '#f3f4f6',
            border: '1px solid #e5e7eb', borderRadius: '4px',
            cursor: 'pointer', fontSize: '13px',
          }}
        >
          Refresh
        </button>
      </div>

      {orders.length === 0 ? (
        <p style={{ color: '#6b7280' }}>No orders yet.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Order</th>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Customer</th>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Date</th>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Items</th>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Total</th>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Status</th>
                <th style={{ padding: '10px 8px', fontWeight: '600' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <AdminOrderRow
                  key={order.id}
                  order={order}
                  token={token}
                  onRefresh={fetchOrders}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminOrdersPage;
