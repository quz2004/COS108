// src/utils/api.js
// Central place for API URL construction.
//
// VITE_API_BASE_URL is read from .env.local at build time.
// For local development it is "http://localhost:5001/api".
// To point at a deployed server, update .env.local (or set the env variable in your
// deployment pipeline) without touching any other source file.
//
// Usage:
//   import { getApiUrl } from '../utils/api';
//   fetch(getApiUrl('/products'))           // → http://localhost:5001/api/products
//   fetch(getApiUrl(`/products/${id}`))     // → http://localhost:5001/api/products/3

const envBase = import.meta.env.VITE_API_BASE_URL?.trim();

const BASE =
  envBase ||
  (import.meta.env.DEV ? 'http://localhost:5001/api' : '');

export function getApiUrl(path = '') {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!BASE) return cleanPath;
  return `${BASE.replace(/\/$/, '')}${cleanPath}`;
}