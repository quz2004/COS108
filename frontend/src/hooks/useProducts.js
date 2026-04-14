// Section 6 – Part 2, Step 4
// Same as Step 3 but uses getApiUrl() so the base URL is configurable via .env.local.

import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../utils/api';

// Module-level cache: persists between component mounts during the same browser session.
let cachedProducts = null;

function useProducts() {
  const [products,    setProducts]    = useState(cachedProducts ?? []);
  const [isLoading,   setIsLoading]   = useState(cachedProducts === null);
  const [error,       setError]       = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchProducts = useCallback(() => {
    setIsLoading(true);
    setError(null);

    fetch(getApiUrl('/products'))
      .then(res => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then(data => {
        cachedProducts = data;
        setProducts(data);
        setLastUpdated(new Date());
        setIsLoading(false);
      })
      .catch(err => {
        console.error('useProducts fetch failed:', err);
        setError(err.message);
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    if (cachedProducts !== null) {
      setLastUpdated(new Date());
      return;
    }
    fetchProducts();
  }, [fetchProducts]);

  const refresh = () => {
    cachedProducts = null;
    fetchProducts();
  };

  return { products, isLoading, error, lastUpdated, refresh };
}

export default useProducts;
