// Section 7 – App 5
// RequireRole.jsx – route guard that redirects unauthorized users.
//
// Usage in App.jsx:
//   <Route element={<RequireRole roles={["admin"]} />}>
//     <Route path="/admin" element={<AdminLayout />}>
//       ...
//     </Route>
//   </Route>
//
// If the user is not logged in → redirects to /store.
// If the user is logged in but role is not in `roles` → shows 403 message.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt]
//   Protect /admin so only admin can see it.
//   Protect /pos so only admin or cashier can see it.
//   Use my existing routing setup and AuthContext.
// ─────────────────────────────────────────────────────────────────────────────

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

function RequireRole({ roles }) {
  const { user } = useAuth();

  // Not signed in at all → send to store homepage
  if (!user) {
    return <Navigate to="/store" replace />;
  }

  // Signed in but wrong role → show a friendly 403 message
  if (!roles.includes(user.role)) {
    return (
      <div style={{ padding: '60px 24px', textAlign: 'center' }}>
        <h2 style={{ color: '#dc2626' }}>Access denied</h2>
        <p>
          Your account role (<strong>{user.role}</strong>) cannot access this page.
        </p>
        <p>
          You need one of: <strong>{roles.join(', ')}</strong>
        </p>
        <a href="/store" style={{ color: '#4f46e5' }}>← Back to Store</a>
      </div>
    );
  }

  // Authorized → render the nested route
  return <Outlet />;
}

export default RequireRole;
