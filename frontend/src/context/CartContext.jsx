// Section 6 – Part 2, Step 1 (App 3)
// CartContext updated so that:
//   - Each cart item stores productId, name, price, image, stock, quantity.
//   - addToCart never lets quantity exceed the product's stock.
//   - total is computed from price * quantity.
//
// App 7 addition:
//   - clearCart() empties the cart (called after checkout and on logout).

import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  // Add a product to the cart, respecting its stock limit.
  // The product object must include: id, name, price, image, stock.
  const addToCart = (product) => {
    const existing = cart.find(item => item.productId === product.id);

    if (existing) {
      // Already in cart: increment quantity, but never exceed stock
      if (existing.quantity >= existing.stock) return; // stock limit reached
      setCart(cart.map(item =>
        item.productId === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      // New item: add with quantity 1 and store stock for future limit checks
      if (product.stock < 1) return; // out of stock, do not add
      setCart([...cart, {
        productId: product.id,
        name:      product.name,
        price:     product.price,
        image:     product.image,
        stock:     product.stock,  // stored so CartPage can show stock info
        quantity:  1,
      }]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.productId !== productId));
  };

  // Clamps new quantity to [1, stock]; removes item if newQuantity < 1.
  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(productId);
    } else {
      setCart(cart.map(item => {
        if (item.productId !== productId) return item;
        // Clamp to available stock
        const clamped = Math.min(newQuantity, item.stock);
        return { ...item, quantity: clamped };
      }));
    }
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Clear the entire cart (called after checkout completes or on logout).
  const clearCart = () => setCart([]);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
