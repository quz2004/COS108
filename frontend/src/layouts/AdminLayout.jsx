// Section 7 – Part 1
// AdminLayout – a minimal layout for the admin area.
//
// Unlike StoreLayout (which wraps the customer-facing store with a cart navbar),
// AdminLayout has a simple "Admin Panel" header with a link back to the store.
// There is no cart in the admin area.

import { Outlet, Link } from 'react-router-dom';

function AdminLayout() {
  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>

      {/* ── Admin nav bar ──────────────────────────────────────────────── */}
      <nav style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 24px',
        background: '#1e1b4b',
        color: '#fff',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ fontWeight: 'bold', fontSize: '1.1em', letterSpacing: '0.02em' }}>
          🏪 Campus Tech Store &mdash;{' '}
          <span style={{ background: '#4f46e5', padding: '2px 10px', borderRadius: '4px', fontSize: '0.85em' }}>
            Admin Panel
          </span>
        </div>
        <Link
          to="/store"
          style={{
            color: '#c7d2fe', textDecoration: 'none',
            fontSize: '14px', padding: '4px 10px',
            border: '1px solid #4f46e5', borderRadius: '4px',
          }}
        >
          ← Back to Store
        </Link>
      </nav>

      {/* ── Page content rendered here ─────────────────────────────────── */}
      <Outlet />
    </div>
  );
}

export default AdminLayout;
