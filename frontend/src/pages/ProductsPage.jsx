// Section 6 – Part 2, Step 4 (App 6)
// ProductsPage with error banner, "Try again" button, and getApiUrl() for all fetches.

import { useState } from 'react';
import { useCart } from '../context/CartContext';
import useProducts from '../hooks/useProducts';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Laptops', 'Tablets', 'Accessories', 'Audio'];

function ProductsPage() {
  const [searchQuery,      setSearchQuery]      = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const { addToCart } = useCart();
  const { products, isLoading, error, lastUpdated, refresh } = useProducts();

  const filteredProducts = products.filter(p => {
    const matchesSearch   = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#555' }}>
        Loading products…
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>

      {/* Error banner – shown inline above the grid when the backend is down */}
      {error && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: '6px', padding: '12px 16px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: '16px',
        }}>
          <span style={{ color: '#dc2626', fontSize: '14px' }}>
            Could not load products: {error} — check that the Flask backend is running on port 5000.
          </span>
          <button
            onClick={refresh}
            style={{
              padding: '6px 14px', background: '#dc2626', color: '#fff',
              border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px',
              marginLeft: '16px', flexShrink: 0,
            }}
          >
            Try again
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <h1>All Products</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {lastUpdated && (
            <span style={{ fontSize: '13px', color: '#888' }}>
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={refresh}
            style={{
              padding: '6px 14px', background: '#4f46e5', color: '#fff',
              border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px',
            }}
          >
            Refresh products
          </button>
        </div>
      </div>

      <input
        type="text"
        placeholder="Search products..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{
          padding: '8px 12px', width: '100%', maxWidth: '400px',
          borderRadius: '4px', border: '1px solid #ddd', marginBottom: '16px',
          fontSize: '14px',
        }}
      />

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {CATEGORIES.map(cat => {
          const isActive = cat === selectedCategory;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '6px 14px',
                borderRadius: '9999px',
                border: '2px solid #4f46e5',
                background: isActive ? '#4f46e5' : '#fff',
                color:      isActive ? '#fff'    : '#4f46e5',
                cursor: 'pointer',
                fontWeight: isActive ? 'bold' : 'normal',
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <p style={{ color: '#666', marginBottom: '16px', fontSize: '14px' }}>
        Showing {filteredProducts.length} of {products.length} products
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '16px',
      }}>
        {filteredProducts.map(product => (
          <ProductCard key={product.id} {...product} addToCart={addToCart} />
        ))}

        {filteredProducts.length === 0 && !error && (
          <p style={{ color: '#888', gridColumn: '1 / -1' }}>
            No products match your search or filter.
          </p>
        )}
      </div>
    </div>
  );
}

export default ProductsPage;
