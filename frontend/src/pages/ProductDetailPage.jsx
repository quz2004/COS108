// Section 6 – Part 2, Step 4 (App 6)
// ProductDetailPage uses getApiUrl() for the fetch and shows a friendly error message
// when the product is not found or the backend is unavailable.

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { getApiUrl } from '../utils/api';

function ProductDetailPage() {
  const [quantity, setQuantity] = useState(1);
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product,   setProduct]   = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error,     setError]     = useState(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    setProduct(null);

    fetch(getApiUrl(`/products/${id}`))
      .then(res => {
        if (res.status === 404) throw new Error('Product not found');
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then(data => {
        setProduct(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch product:', err);
        setError(err.message);
        setIsLoading(false);
      });
  }, [id]);

  if (isLoading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#555' }}>
        Loading product…
      </div>
    );
  }

  if (error || !product) {
    return (
      <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>
        <div style={{
          background: '#fef2f2', border: '1px solid #fecaca',
          borderRadius: '6px', padding: '16px', marginBottom: '16px',
        }}>
          <p style={{ color: '#dc2626', fontWeight: '500', marginBottom: '4px' }}>
            Product not found or unavailable.
          </p>
          <p style={{ color: '#555', fontSize: '14px' }}>
            {error || 'The product may have been removed or the backend may be offline.'}
          </p>
        </div>
        <Link to="/store" style={{ color: '#4f46e5' }}>← Back to Products</Link>
      </div>
    );
  }

  const stockStatus = product.stock > 10 ? 'In Stock' : product.stock > 0 ? 'Low Stock' : 'Out of Stock';
  const stockColor  = product.stock > 10 ? 'green'    : product.stock > 0 ? 'orange'   : 'red';

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        stock: product.stock,
      });
    }
  };

  return (
    <div style={{ padding: '24px', background: '#fff', color: '#111', minHeight: '100vh' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>

        <p style={{ color: '#888', marginBottom: '24px', fontSize: '14px' }}>
          <Link to="/store" style={{ color: '#4f46e5' }}>Products</Link>
          {' > '}
          {product.name}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
          <div>
            <img
              src={product.image}
              alt={product.name}
              style={{ width: '100%', borderRadius: '8px', objectFit: 'cover' }}
            />
          </div>

          <div>
            <h1 style={{ marginBottom: '8px' }}>{product.name}</h1>

            <span style={{
              background: '#e0e7ff', color: '#3730a3',
              padding: '2px 10px', borderRadius: '9999px', fontSize: '13px',
            }}>{product.category}</span>

            <p style={{ fontSize: '2em', fontWeight: 'bold', margin: '12px 0 4px' }}>
              ${product.price}
            </p>

            <p style={{ color: stockColor, fontWeight: '500', marginBottom: '12px' }}>
              {stockStatus}
            </p>

            <p style={{ color: '#555', lineHeight: '1.6', marginBottom: '16px' }}>
              {product.description}
            </p>

            <div style={{ margin: '16px 0' }}>
              <label style={{ marginRight: '8px', fontWeight: '500' }}>Quantity:</label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                style={{ padding: '4px 8px' }}
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              style={{
                padding: '12px 24px',
                background: product.stock === 0 ? '#9ca3af' : '#4f46e5',
                color: '#fff', border: 'none', borderRadius: '4px',
                cursor: product.stock === 0 ? 'not-allowed' : 'pointer',
                width: '100%',
              }}
            >
              {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetailPage;
