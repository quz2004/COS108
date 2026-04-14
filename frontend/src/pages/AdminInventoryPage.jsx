// Section 7 – Part 1, App 2
// AdminInventoryPage – table connected to GET /api/products.
//
// Changes from App 1:
//   - Removed MOCK_PRODUCTS constant.
//   - Added useEffect + fetch to load products from the Flask backend on mount.
//   - Added loading, error, and lastUpdated states.
//   - "Try again" button in the error banner re-triggers the fetch.
//   - "Refresh" button in the header re-fetches products on demand.
//   - All filters (search, category, low-stock) still work identically.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to extend this component]
//
//   Extend my AdminInventoryPage so that:
//   - It fetches products from GET /api/products on mount using useEffect
//   - It shows:
//     - a loading message while fetching
//     - an error message if the request fails, with a "Try again" button
//   - It passes the fetched products into the existing table + filters
//   - It shows a "Last updated" timestamp and a "Refresh" button
//
//   Use fetch(), React hooks, getApiUrl() from '../utils/api', and
//   beginner-friendly code. Show me the full updated component.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../utils/api';

// ── Category options for the dropdown filter ──────────────────────────────────
const CATEGORIES = ['All', 'Laptops', 'Tablets', 'Audio', 'Accessories'];

// ── LOW_STOCK_THRESHOLD: rows with stock below this number are highlighted ────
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

  // ── fetchProducts: wrapped in useCallback so it can be safely called from
  //    useEffect AND from the "Try again" / "Refresh" buttons ─────────────────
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

  // ── Fetch products once when the component mounts ──────────────────────────
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ── Derived: apply all three filters ──────────────────────────────────────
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

  // ── Low-stock summary count ────────────────────────────────────────────────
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

      {/* ── Error banner (shown when fetch fails, above the rest of the UI) ─ */}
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

      {/* ── Page title + summary ─────────────────────────────────────────── */}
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

      {/* ── Result count ─────────────────────────────────────────────────── */}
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
                {['ID', 'Name', 'Category', 'Price', 'Stock', 'Status'].map(col => (
                  <th key={col} style={{
                    padding: '10px 14px', textAlign: 'left',
                    fontWeight: '600', whiteSpace: 'nowrap',
                  }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, idx) => {
                const isLow = p.stock < LOW_STOCK_THRESHOLD;
                const rowBg = isLow
                  ? '#fef2f2'
                  : idx % 2 === 0 ? '#ffffff' : '#f9fafb';

                return (
                  <tr key={p.id} style={{ background: rowBg, borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '10px 14px', color: '#6b7280', fontFamily: 'monospace' }}>
                      {p.id}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: '500' }}>{p.name}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        background: '#e0e7ff', color: '#3730a3',
                        padding: '2px 10px', borderRadius: '9999px', fontSize: '12px',
                      }}>{p.category}</span>
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: '500' }}>
                      ${Number(p.price).toFixed(2)}
                    </td>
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
