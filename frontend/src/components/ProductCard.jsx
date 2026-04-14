import { Link } from 'react-router-dom';

function ProductCard({ id, name, price, image, category, stock, onSale, addToCart }) {
  const stockStatus = stock > 10 ? 'In Stock' : stock > 0 ? 'Low Stock' : 'Out of Stock';
  const stockColor  = stock > 10 ? 'green'    : stock > 0 ? 'orange'   : 'red';
  const isOutOfStock = stock === 0;

  return (
    <div style={{
      border: '1px solid #ddd',
      borderRadius: '8px',
      padding: '16px',
      boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
      background: '#fff',
      color: '#111',
      position: 'relative',
    }}>
      {onSale && (
        <span style={{
          position: 'absolute', top: '8px', right: '8px',
          background: '#dc2626', color: '#fff',
          padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 'bold',
        }}>SALE!</span>
      )}

      <Link to={`/store/product/${id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        <img
          src={image}
          alt={name}
          style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '4px' }}
        />
        <h3 style={{ margin: '8px 0 4px' }}>{name}</h3>
      </Link>

      <span style={{
        background: '#e0e7ff', color: '#3730a3',
        padding: '2px 8px', borderRadius: '9999px', fontSize: '12px',
      }}>{category}</span>

      <p style={{ fontWeight: 'bold', fontSize: '1.2em', margin: '8px 0' }}>${price}</p>

      <span style={{ color: stockColor, fontSize: '13px' }}>{stockStatus}</span>

      <button
        onClick={() => addToCart({ id, name, price, image, stock })}
        disabled={isOutOfStock}
        style={{
          marginTop: '8px', width: '100%', padding: '8px',
          background: isOutOfStock ? '#9ca3af' : '#4f46e5',
          color: '#fff', border: 'none', borderRadius: '4px',
          cursor: isOutOfStock ? 'not-allowed' : 'pointer',
        }}
      >
        {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
      </button>
    </div>
  );
}

export default ProductCard;
