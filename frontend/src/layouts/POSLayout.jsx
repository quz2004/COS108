// Section 7 – App 6
// POSLayout – minimal layout for the POS view.
// Similar to AdminLayout but uses a teal color scheme to visually distinguish POS from Admin.

import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

function POSLayout() {
  const { user, logout } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
      {/* ── POS nav bar ──────────────────────────────────────────────────── */}
      <nav style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 24px',
        background: '#0c4a6e',   // deep cyan/teal – visually distinct from admin (#1e1b4b)
        color: '#fff',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        height: '60px',
        boxSizing: 'border-box',
      }}>
        <div style={{ fontWeight: 'bold', fontSize: '1.1em', letterSpacing: '0.02em' }}>
          🏪 Campus Tech Store &mdash;{' '}
          <span style={{ background: '#0891b2', padding: '2px 10px', borderRadius: '4px', fontSize: '0.85em' }}>
            POS
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {user && (
            <>
              <span style={{ color: '#bae6fd', fontSize: '13px' }}>{user.name}</span>
              <span style={{
                background: user.role === 'admin' ? '#16a34a' : '#d97706',
                color: '#fff',
                padding: '2px 8px', borderRadius: '999px',
                fontSize: '11px', fontWeight: '600',
              }}>
                {user.role}
              </span>
              <button
                onClick={logout}
                style={{
                  background: 'transparent',
                  border: '1px solid #6b7280',
                  color: '#bae6fd',
                  padding: '4px 10px', borderRadius: '4px',
                  fontSize: '13px', cursor: 'pointer',
                }}
              >
                Sign out
              </button>
            </>
          )}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              style={{ color: '#bae6fd', textDecoration: 'none', fontSize: '14px',
                padding: '4px 10px', border: '1px solid #0891b2', borderRadius: '4px' }}
            >
              Admin
            </Link>
          )}
          <Link
            to="/store"
            style={{ color: '#bae6fd', textDecoration: 'none', fontSize: '14px',
              padding: '4px 10px', border: '1px solid #0891b2', borderRadius: '4px' }}
          >
            ← Store
          </Link>
        </div>
      </nav>

      <Outlet />
    </div>
  );
}

export default POSLayout;
