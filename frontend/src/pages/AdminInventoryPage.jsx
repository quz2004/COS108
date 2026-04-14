// Section 7 – Part 1, App 1
// AdminInventoryPage – table of products with mock data, search, filters,
// low-stock highlighting, and a read-only Status column.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to scaffold this component]
//
//   Create a new AdminInventoryPage component for my React app that:
//   - Shows all products in a table with columns:
//     id, name, category, price, stock, status (featured badge)
//   - Highlights rows where stock < 5 with a red background tint
//     and shows a "Low" warning badge next to the stock number
//   - Includes:
//     - a text search box that filters by name or id
//     - a category dropdown filter
//     - a "Low stock only" checkbox
//   - For now, accept products as a prop (array) so I can mock data
//     before wiring up the Flask API.
//
//   Use beginner-friendly React code, inline styles, and export the component.
// ─────────────────────────────────────────────────────────────────────────────

// ── Mock data (mirrors productData.js used by the Flask backend) ──────────────
// This is replaced by a real API call in App 2.
const MOCK_PRODUCTS = [
  {
    id: 1,
    name: 'MacBook Air M3',
    price: 1299,
    category: 'Laptops',
    stock: 18,
    featured: true,
    onSale: false,
    image: 'https://picsum.photos/seed/macbook/300/200',
    description: 'Ultra-thin laptop with Apple M3 chip.',
  },
  {
    id: 2,
    name: 'Dell XPS 13',
    price: 999,
    category: 'Laptops',
    stock: 7,
    featured: false,
    onSale: true,
    image: 'https://picsum.photos/seed/dellxps/300/200',
    description: 'Compact Windows laptop with OLED display.',
  },
  {
    id: 3,
    name: 'Lenovo ThinkPad X1',
    price: 1149,
    category: 'Laptops',
    stock: 12,
    featured: false,
    onSale: false,
    image: 'https://picsum.photos/seed/thinkpad/300/200',
    description: 'Business-grade laptop with outstanding keyboard.',
  },
  {
    id: 4,
    name: 'iPad Pro 11-inch',
    price: 799,
    category: 'Tablets',
    stock: 25,
    featured: true,
    onSale: false,
    image: 'https://picsum.photos/seed/ipadpro/300/200',
    description: 'Professional tablet with M2 chip.',
  },
  {
    id: 5,
    name: 'Samsung Galaxy Tab S9',
    price: 649,
    category: 'Tablets',
    stock: 0,
    featured: false,
    onSale: false,
    image: 'https://picsum.photos/seed/galaxytab/300/200',
    description: 'Android tablet with S-Pen included.',
  },
  {
    id: 6,
    name: 'Sony WH-1000XM5',
    price: 349,
    category: 'Audio',
    stock: 30,
    featured: true,
    onSale: false,
    image: 'https://picsum.photos/seed/sonywh/300/200',
    description: 'Industry-leading noise cancelling headphones.',
  },
  {
    id: 7,
    name: 'AirPods Pro',
    price: 249,
    category: 'Audio',
    stock: 3,
    featured: false,
    onSale: true,
    image: 'https://picsum.photos/seed/airpodspro/300/200',
    description: 'True wireless earbuds with adaptive noise cancellation.',
  },
  {
    id: 8,
    name: 'USB-C Hub 7-in-1',
    price: 49,
    category: 'Accessories',
    stock: 50,
    featured: false,
    onSale: false,
    image: 'https://picsum.photos/seed/usbhub/300/200',
    description: 'Expand your laptop ports with HDMI, USB-A, SD card reader.',
  },
  {
    id: 9,
    name: 'Logitech MX Master 3',
    price: 99,
    category: 'Accessories',
    stock: 22,
    featured: false,
    onSale: false,
    image: 'https://picsum.photos/seed/mxmaster/300/200',
    description: 'Ergonomic wireless mouse with customizable buttons.',
  },
  {
    id: 10,
    name: 'Keychron K2 Keyboard',
    price: 89,
    category: 'Accessories',
    stock: 4,
    featured: false,
    onSale: false,
    image: 'https://picsum.photos/seed/keychron/300/200',
    description: 'Compact mechanical keyboard with wireless connectivity.',
  },
];

// ── Category options for the dropdown filter ──────────────────────────────────
const CATEGORIES = ['All', 'Laptops', 'Tablets', 'Audio', 'Accessories'];

// ── LOW_STOCK_THRESHOLD: rows with stock below this number are highlighted ────
const LOW_STOCK_THRESHOLD = 5;

// ─────────────────────────────────────────────────────────────────────────────
// AdminInventoryPage
//
// Props (optional):
//   products – array of product objects. If omitted, uses MOCK_PRODUCTS.
//              In App 2 we will fetch real data and pass it in via state.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from 'react';

function AdminInventoryPage({ products: productsProp }) {
  // Use prop if provided, otherwise fall back to the local mock list.
  // In App 2, the parent (or this component itself) will fetch from the API.
  const allProducts = productsProp ?? MOCK_PRODUCTS;

  // ── Filter state ────────────────────────────────────────────────────────────
  const [searchQuery,    setSearchQuery]    = useState('');
  const [selectedCat,   setSelectedCat]    = useState('All');
  const [lowStockOnly,  setLowStockOnly]   = useState(false);

  // ── Derived: apply all three filters in sequence ───────────────────────────
  const filtered = allProducts.filter(p => {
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

  // ── Count helpers for the summary line ────────────────────────────────────
  const lowStockCount = allProducts.filter(p => p.stock < LOW_STOCK_THRESHOLD).length;

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>

      {/* ── Page title + summary ─────────────────────────────────────────── */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ marginBottom: '4px' }}>Inventory Dashboard</h1>
        <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>
          {allProducts.length} total products &nbsp;|&nbsp;
          <span style={{ color: lowStockCount > 0 ? '#dc2626' : '#16a34a', fontWeight: '500' }}>
            {lowStockCount} low-stock
          </span>
          &nbsp;(stock &lt; {LOW_STOCK_THRESHOLD})
        </p>
      </div>

      {/* ── Filter controls ──────────────────────────────────────────────── */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '12px',
        alignItems: 'center', marginBottom: '16px',
      }}>
        {/* Search by name or ID */}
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

        {/* Category dropdown */}
        <select
          value={selectedCat}
          onChange={e => setSelectedCat(e.target.value)}
          style={{
            padding: '8px 12px', fontSize: '14px',
            border: '1px solid #ddd', borderRadius: '4px',
            background: '#fff',
          }}
        >
          {CATEGORIES.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        {/* Low-stock-only checkbox */}
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={e => setLowStockOnly(e.target.checked)}
            style={{ width: '16px', height: '16px', cursor: 'pointer' }}
          />
          Low stock only
        </label>

        {/* Clear filters button — only shown when filters are active */}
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
        Showing {filtered.length} of {allProducts.length} products
      </p>

      {/* ── Table ───────────────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <p style={{ color: '#888', padding: '24px 0', textAlign: 'center' }}>
          No products match your filters.
        </p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%', borderCollapse: 'collapse', fontSize: '14px',
          }}>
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
                // Alternate row background; override with warning tint for low-stock rows
                const rowBg = isLow
                  ? '#fef2f2'                                   // red tint for low stock
                  : idx % 2 === 0 ? '#ffffff' : '#f9fafb';     // zebra striping otherwise

                return (
                  <tr
                    key={p.id}
                    style={{ background: rowBg, borderBottom: '1px solid #e5e7eb' }}
                  >
                    {/* ID */}
                    <td style={{ padding: '10px 14px', color: '#6b7280', fontFamily: 'monospace' }}>
                      {p.id}
                    </td>

                    {/* Name */}
                    <td style={{ padding: '10px 14px', fontWeight: '500' }}>
                      {p.name}
                    </td>

                    {/* Category badge */}
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        background: '#e0e7ff', color: '#3730a3',
                        padding: '2px 10px', borderRadius: '9999px', fontSize: '12px',
                      }}>
                        {p.category}
                      </span>
                    </td>

                    {/* Price */}
                    <td style={{ padding: '10px 14px', fontWeight: '500' }}>
                      ${p.price.toFixed(2)}
                    </td>

                    {/* Stock + Low badge */}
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

                    {/* Status: featured / on-sale badges */}
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {p.featured && (
                          <span style={{
                            background: '#fef3c7', color: '#92400e',
                            padding: '2px 8px', borderRadius: '9999px', fontSize: '11px', fontWeight: '600',
                          }}>Featured</span>
                        )}
                        {p.onSale && (
                          <span style={{
                            background: '#fee2e2', color: '#991b1b',
                            padding: '2px 8px', borderRadius: '9999px', fontSize: '11px', fontWeight: '600',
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
