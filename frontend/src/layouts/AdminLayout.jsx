// Section 7 – Part 3
// AdminLayout – minimal layout for the admin area.
// Shows logged-in user info in the header; redirects to store if not signed in.
// (Full route protection with roles is added in App 5.)

import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

function AdminLayout() {
  const { user, logout } = useAuth();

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

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {user && (
            <>
              <span style={{ color: '#c7d2fe', fontSize: '13px' }}>
                {user.name}
              </span>
              <span style={{
                background: user.role === 'admin' ? '#16a34a' : '#6b7280',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: '600',
              }}>
                {user.role}
              </span>
              <button
                onClick={logout}
                style={{
                  background: 'transparent',
                  border: '1px solid #6b7280',
                  color: '#c7d2fe',
                  padding: '4px 10px',
                  borderRadius: '4px',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Sign out
              </button>
            </>
          )}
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
        </div>
      </nav>

      {/* ── Page content rendered here ─────────────────────────────────── */}
      <Outlet />
    </div>
  );
}

export default AdminLayout;
