// Section 7 – Part 1, App 3
// AdminInventoryPage – table + filters + per-row Restock action.
//
// Changes from App 2:
//   - Added per-row "Restock" button that opens an inline editing form in the row.
//   - The inline form has a number input and Save / Cancel buttons.
//   - Save sends PUT /api/products/<id>/stock with the new stock value.
//   - On success: the row updates in-place (no full re-fetch needed).
//   - On error: an inline error message appears under the input.
//   - The button shows "Saving…" and is disabled while the request is in flight.
//   - Low-stock highlighting and badge update instantly after a successful restock.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to add restock]
//
//   Update my AdminInventoryPage so that each row has a "Restock" button.
//   When clicked:
//   - The row shows an inline number input pre-filled with the current stock.
//   - "Save" sends PUT /api/products/<id>/stock with {"stock": newStock}.
//   - On success: update that product's stock in local state so the row reflects
//     the new value immediately (no page reload needed).
//   - On error: show an inline error message next to the input.
//   - "Cancel" closes the form without making any changes.
//   - While saving, disable the Save button and show "Saving…"
//   Use fetch(), useState for tracking which row is being edited,
//   and getApiUrl() for the endpoint URL.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../utils/api';

const CATEGORIES = ['All', 'Laptops', 'Tablets', 'Audio', 'Accessories'];
const LOW_STOCK_THRESHOLD = 5;

function AdminInventoryPage() {
  // ── Data fetching state ────────────────────────────────────────────────────
  const [products,    setProducts]    = useState([]);
  const [isLoading,   setIsLoading]   = useState(true);
  const [error,       setError]       = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // ── Filter state ────────────────────────────────────────────────────────────
  const [searchQuery,  setSearchQuery]  = useState('');
  const [selectedCat,  setSelectedCat]  = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // ── Restock editing state ──────────────────────────────────────────────────
  // editingId: the product id whose row is currently in edit mode (null = none)
  // editValue: the value in the stock input while editing
  // saveError: per-row error message shown under the input (keyed by product id)
  // savingId:  the product id currently being saved (for "Saving…" state)
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [saveError, setSaveError] = useState({});  // { [productId]: errorMessage }
  const [savingId,  setSavingId]  = useState(null);

  // ── Fetch products ──────────────────────────────────────────────────────────
  const fetchProducts = useCallback(() => {
    setIsLoading(true);
    setError(null);
    fetch(getApiUrl('/products'))
      .then(res => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then(data => {
        setProducts(data);
        setLastUpdated(new Date());
        setIsLoading(false);
      })
      .catch(err => {
        console.error('AdminInventoryPage fetch failed:', err);
        setError(err.message);
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ── Restock handlers ────────────────────────────────────────────────────────

  // Open the inline form for a product row
  function startEditing(product) {
    setEditingId(product.id);
    setEditValue(String(product.stock));  // pre-fill with current stock
    setSaveError(prev => ({ ...prev, [product.id]: null }));
  }

  // Close the inline form without saving
  function cancelEditing() {
    setEditingId(null);
    setEditValue('');
  }

  // Send the PUT /api/products/<id>/stock request
  function saveStock(productId) {
    // ── Validate input before sending ─────────────────────────────────────
    const parsed = Number(editValue);
    if (editValue.trim() === '' || isNaN(parsed)) {
      setSaveError(prev => ({ ...prev, [productId]: 'Enter a valid number.' }));
      return;
    }
    if (!Number.isInteger(parsed)) {
      setSaveError(prev => ({ ...prev, [productId]: 'Stock must be a whole number.' }));
      return;
    }
    if (parsed < 0) {
      setSaveError(prev => ({ ...prev, [productId]: 'Stock cannot be negative.' }));
      return;
    }

    setSavingId(productId);
    setSaveError(prev => ({ ...prev, [productId]: null }));

    fetch(getApiUrl(`/products/${productId}/stock`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stock: parsed }),
    })
      .then(res => {
        if (!res.ok) return res.json().then(e => { throw new Error(e.error || `Error ${res.status}`); });
        return res.json();
      })
      .then(updatedProduct => {
        // Update only the changed product in local state (no full re-fetch)
        setProducts(prev =>
          prev.map(p => p.id === productId ? updatedProduct : p)
        );
        setEditingId(null);
        setEditValue('');
        setSavingId(null);
      })
      .catch(err => {
        setSaveError(prev => ({ ...prev, [productId]: err.message }));
        setSavingId(null);
      });
  }

  // ── Derived: apply filters ─────────────────────────────────────────────────
  const filtered = products.filter(p => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(searchLower) ||
      String(p.id).includes(searchLower);
    const matchesCategory =
      selectedCat === 'All' || p.category === selectedCat;
    const matchesLowStock =
      !lowStockOnly || p.stock < LOW_STOCK_THRESHOLD;
    return matchesSearch && matchesCategory && matchesLowStock;
  });

  const lowStockCount = products.filter(p => p.stock < LOW_STOCK_THRESHOLD).length;

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#555' }}>
        <p style={{ fontSize: '18px', marginBottom: '8px' }}>Loading inventory…</p>
        <p style={{ fontSize: '13px', color: '#888' }}>
          Fetching from Flask backend at {getApiUrl('/products')}
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>

      {/* ── Error banner ─────────────────────────────────────────────────── */}
      {error && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: '6px', padding: '12px 16px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: '16px',
        }}>
          <span style={{ color: '#dc2626', fontSize: '14px' }}>
            Could not load products: {error} — is the Flask backend running on port 5001?
          </span>
          <button
            onClick={fetchProducts}
            style={{
              padding: '6px 14px', background: '#dc2626', color: '#fff',
              border: 'none', borderRadius: '4px', cursor: 'pointer',
              fontSize: '13px', marginLeft: '16px', flexShrink: 0,
            }}
          >
            Try again
          </button>
        </div>
      )}

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px',
      }}>
        <div>
          <h1 style={{ marginBottom: '4px' }}>Inventory Dashboard</h1>
          <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>
            {products.length} total products &nbsp;|&nbsp;
            <span style={{ color: lowStockCount > 0 ? '#dc2626' : '#16a34a', fontWeight: '500' }}>
              {lowStockCount} low-stock
            </span>
            &nbsp;(stock &lt; {LOW_STOCK_THRESHOLD})
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
          {lastUpdated && (
            <span style={{ fontSize: '12px', color: '#9ca3af' }}>
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={fetchProducts}
            style={{
              padding: '6px 14px', background: '#4f46e5', color: '#fff',
              border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px',
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* ── Filter controls ──────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '12px',
        alignItems: 'center', marginBottom: '16px',
      }}>
        <input
          type="text"
          placeholder="Search by name or ID…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{
            padding: '8px 12px', fontSize: '14px',
            border: '1px solid #ddd', borderRadius: '4px',
            minWidth: '220px', flex: '1 1 220px',
          }}
        />
        <select
          value={selectedCat}
          onChange={e => setSelectedCat(e.target.value)}
          style={{
            padding: '8px 12px', fontSize: '14px',
            border: '1px solid #ddd', borderRadius: '4px', background: '#fff',
          }}
        >
          {CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={e => setLowStockOnly(e.target.checked)}
            style={{ width: '16px', height: '16px', cursor: 'pointer' }}
          />
          Low stock only
        </label>
        {(searchQuery || selectedCat !== 'All' || lowStockOnly) && (
          <button
            onClick={() => { setSearchQuery(''); setSelectedCat('All'); setLowStockOnly(false); }}
            style={{
              padding: '6px 14px', fontSize: '13px',
              background: '#f3f4f6', color: '#374151',
              border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer',
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <p style={{ color: '#666', fontSize: '13px', marginBottom: '12px' }}>
        Showing {filtered.length} of {products.length} products
      </p>

      {/* ── Table ───────────────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <p style={{ color: '#888', padding: '24px 0', textAlign: 'center' }}>
          {products.length === 0
            ? 'No products in the database. Is the backend seeded?'
            : 'No products match your filters.'}
        </p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#1e1b4b', color: '#fff' }}>
                {['ID', 'Name', 'Category', 'Price', 'Stock', 'Status', 'Actions'].map(col => (
                  <th key={col} style={{
                    padding: '10px 14px', textAlign: 'left',
                    fontWeight: '600', whiteSpace: 'nowrap',
                  }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, idx) => {
                const isLow     = p.stock < LOW_STOCK_THRESHOLD;
                const isEditing = editingId === p.id;
                const isSaving  = savingId  === p.id;
                const rowErr    = saveError[p.id];

                const rowBg = isEditing
                  ? '#eff6ff'   // blue tint when row is in edit mode
                  : isLow
                    ? '#fef2f2' // red tint for low stock
                    : idx % 2 === 0 ? '#ffffff' : '#f9fafb';

                return (
                  <tr key={p.id} style={{ background: rowBg, borderBottom: '1px solid #e5e7eb' }}>
                    {/* ID */}
                    <td style={{ padding: '10px 14px', color: '#6b7280', fontFamily: 'monospace' }}>
                      {p.id}
                    </td>

                    {/* Name */}
                    <td style={{ padding: '10px 14px', fontWeight: '500' }}>{p.name}</td>

                    {/* Category */}
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        background: '#e0e7ff', color: '#3730a3',
                        padding: '2px 10px', borderRadius: '9999px', fontSize: '12px',
                      }}>{p.category}</span>
                    </td>

                    {/* Price */}
                    <td style={{ padding: '10px 14px', fontWeight: '500' }}>
                      ${Number(p.price).toFixed(2)}
                    </td>

                    {/* Stock + badge */}
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        color: isLow ? '#dc2626' : '#111',
                        fontWeight: isLow ? '700' : '400',
                      }}>
                        {p.stock}
                      </span>
                      {isLow && (
                        <span style={{
                          marginLeft: '6px',
                          background: '#dc2626', color: '#fff',
                          padding: '1px 7px', borderRadius: '9999px',
                          fontSize: '11px', fontWeight: '700',
                          verticalAlign: 'middle',
                        }}>
                          {p.stock === 0 ? 'OUT' : 'LOW'}
                        </span>
                      )}
                    </td>

                    {/* Status badges */}
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {p.featured && (
                          <span style={{
                            background: '#fef3c7', color: '#92400e',
                            padding: '2px 8px', borderRadius: '9999px',
                            fontSize: '11px', fontWeight: '600',
                          }}>Featured</span>
                        )}
                        {p.onSale && (
                          <span style={{
                            background: '#fee2e2', color: '#991b1b',
                            padding: '2px 8px', borderRadius: '9999px',
                            fontSize: '11px', fontWeight: '600',
                          }}>On Sale</span>
                        )}
                        {!p.featured && !p.onSale && (
                          <span style={{ color: '#9ca3af', fontSize: '12px' }}>Active</span>
                        )}
                      </span>
                    </td>

                    {/* Actions column */}
                    <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                      {isEditing ? (
                        // ── Inline edit form ──────────────────────────────
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={editValue}
                              onChange={e => {
                                setEditValue(e.target.value);
                                setSaveError(prev => ({ ...prev, [p.id]: null }));
                              }}
                              onKeyDown={e => {
                                if (e.key === 'Enter') saveStock(p.id);
                                if (e.key === 'Escape') cancelEditing();
                              }}
                              autoFocus
                              style={{
                                width: '70px', padding: '4px 8px',
                                border: rowErr ? '1px solid #dc2626' : '1px solid #6366f1',
                                borderRadius: '4px', fontSize: '14px',
                              }}
                            />
                            <button
                              onClick={() => saveStock(p.id)}
                              disabled={isSaving}
                              style={{
                                padding: '4px 12px',
                                background: isSaving ? '#9ca3af' : '#16a34a',
                                color: '#fff', border: 'none',
                                borderRadius: '4px', cursor: isSaving ? 'not-allowed' : 'pointer',
                                fontSize: '13px', fontWeight: '500',
                              }}
                            >
                              {isSaving ? 'Saving…' : 'Save'}
                            </button>
                            <button
                              onClick={cancelEditing}
                              disabled={isSaving}
                              style={{
                                padding: '4px 10px',
                                background: '#f3f4f6', color: '#374151',
                                border: '1px solid #d1d5db', borderRadius: '4px',
                                cursor: isSaving ? 'not-allowed' : 'pointer',
                                fontSize: '13px',
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                          {/* Per-row validation / server error */}
                          {rowErr && (
                            <p style={{
                              color: '#dc2626', fontSize: '12px',
                              margin: '4px 0 0', lineHeight: '1.3',
                            }}>
                              {rowErr}
                            </p>
                          )}
                        </div>
                      ) : (
                        // ── Normal row: Restock button ────────────────────
                        <button
                          onClick={() => startEditing(p)}
                          style={{
                            padding: '4px 12px',
                            background: '#4f46e5', color: '#fff',
                            border: 'none', borderRadius: '4px',
                            cursor: 'pointer', fontSize: '13px',
                          }}
                        >
                          Restock
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminInventoryPage;
