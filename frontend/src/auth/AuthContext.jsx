// Section 7 – Part 3
// AuthContext.jsx – global auth state for the whole app.
//
// Provides:
//   user   – { id, email, name, role } or null when logged out
//   token  – our JWT string (issued by Flask after Google login) or null
//   login(user, token)  – called after successful Google Sign-In
//   logout(clearCartFn) – clears user + token; optionally calls clearCartFn()
//   isAdmin             – true when user.role === "admin"
//   isCashier           – true when user.role === "cashier"
//
// The token is persisted in localStorage so a page reload keeps the session.
//
// App 7 note: logout() now accepts an optional clearCartFn callback so that
// Navbar can pass CartContext.clearCart – this avoids a circular import since
// AuthContext is above CartContext in the component tree.
//
// ─────────────────────────────────────────────────────────────────────────────
// [Antigravity prompt used to create this file]
//
//   In my existing React frontend repo:
//   - Create src/auth/AuthContext.jsx with:
//     - An AuthContext and AuthProvider component.
//     - State for `user` (null or object) and `token` (null or string).
//     - login(user, token) and logout() functions.
//     - A custom hook useAuth() for easy access.
//     - Persist token in localStorage so the session survives a page reload.
//   - Wrap my top-level App with <AuthProvider> in main.jsx.
//   Use beginner-friendly code and no external auth libraries yet.
// ─────────────────────────────────────────────────────────────────────────────

import { createContext, useContext, useState } from 'react';

// The context object – start empty; AuthProvider fills it in.
const AuthContext = createContext(null);

// Keys used to persist the session in localStorage.
const TOKEN_KEY = 'cos108_token';
const USER_KEY  = 'cos108_user';

// ── AuthProvider ──────────────────────────────────────────────────────────────
// Wrap your app with this so any child component can call useAuth().

export function AuthProvider({ children }) {
  // Initialise from localStorage so a page reload restores the session.
  const [user,  setUser]  = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)) || null; }
    catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);

  // Called when Google Sign-In succeeds and Flask returns our JWT.
  function login(newUser, newToken) {
    setUser(newUser);
    setToken(newToken);
    localStorage.setItem(USER_KEY,  JSON.stringify(newUser));
    localStorage.setItem(TOKEN_KEY, newToken);
  }

  // Called when the user clicks "Sign out".
  // Pass clearCart from CartContext so the cart is also emptied on logout:
  //   const { clearCart } = useCart();
  //   logout(clearCart);
  function logout(clearCartFn) {
    setUser(null);
    setToken(null);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    if (typeof clearCartFn === 'function') clearCartFn();
  }

  const value = {
    user,
    token,
    login,
    logout,
    isAdmin:    user?.role === 'admin',
    isCashier:  user?.role === 'cashier',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── useAuth hook ──────────────────────────────────────────────────────────────
// Usage:  const { user, token, login, logout, isAdmin } = useAuth();

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
