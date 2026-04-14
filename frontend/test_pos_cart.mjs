// test_pos_cart.mjs – Unit tests for POS cart logic.
//
// Tests addToCart, updateQuantity, removeFromCart, and completeSale payload building.
// Run:  node test_pos_cart.mjs

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ✓  ${name}`); passed++; }
  catch(e) { console.error(`  ✗  ${name}\n     ${e.message}`); failed++; }
}
function assert(c, m) { if (!c) throw new Error(m || 'Failed'); }
function assertEqual(a, b, m) {
  if (a !== b) throw new Error(m || `Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

// ── POS cart logic (mirrors POSPage state management) ─────────────────────────

function createCart() {
  let cart = [];

  function addToCart(product) {
    const existing = cart.find(i => i.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) return; // respect stock cap
      cart = cart.map(i =>
        i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
      );
    } else {
      if (product.stock === 0) return;
      cart = [...cart, { product, quantity: 1 }];
    }
  }

  function updateQuantity(productId, delta) {
    cart = cart
      .map(i => i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i)
      .filter(i => i.quantity > 0);
  }

  function removeFromCart(productId) {
    cart = cart.filter(i => i.product.id !== productId);
  }

  function clearCart() { cart = []; }

  function getCart() { return cart; }

  function getSalePayload() {
    return { items: cart.map(i => ({ product_id: i.product.id, quantity: i.quantity })) };
  }

  function getTotal() {
    return cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  }

  return { addToCart, updateQuantity, removeFromCart, clearCart, getCart, getSalePayload, getTotal };
}

const p1 = { id: 1, name: 'Widget', price: 10.0, stock: 5 };
const p2 = { id: 2, name: 'Gadget', price: 25.0, stock: 3 };
const p3 = { id: 3, name: 'DoohickeyOOH', price: 5.0, stock: 0 };

console.log('\nPOS cart logic tests\n');

test('add one item to empty cart', () => {
  const c = createCart();
  c.addToCart(p1);
  assertEqual(c.getCart().length, 1);
  assertEqual(c.getCart()[0].quantity, 1);
});

test('add same item twice increments quantity', () => {
  const c = createCart();
  c.addToCart(p1);
  c.addToCart(p1);
  assertEqual(c.getCart()[0].quantity, 2);
  assertEqual(c.getCart().length, 1);
});

test('add two different items creates two entries', () => {
  const c = createCart();
  c.addToCart(p1);
  c.addToCart(p2);
  assertEqual(c.getCart().length, 2);
});

test('cannot add out-of-stock item', () => {
  const c = createCart();
  c.addToCart(p3);
  assertEqual(c.getCart().length, 0);
});

test('cannot exceed available stock', () => {
  const c = createCart();
  for (let i = 0; i < 10; i++) c.addToCart(p1); // p1 has stock 5
  assertEqual(c.getCart()[0].quantity, 5);
});

test('updateQuantity +1 increments', () => {
  const c = createCart();
  c.addToCart(p1);
  c.updateQuantity(p1.id, +1);
  assertEqual(c.getCart()[0].quantity, 2);
});

test('updateQuantity -1 decrements', () => {
  const c = createCart();
  c.addToCart(p1);
  c.addToCart(p1);
  c.updateQuantity(p1.id, -1);
  assertEqual(c.getCart()[0].quantity, 1);
});

test('updateQuantity to 0 removes item from cart', () => {
  const c = createCart();
  c.addToCart(p1);
  c.updateQuantity(p1.id, -1); // quantity goes to 0 → removed
  assertEqual(c.getCart().length, 0);
});

test('removeFromCart removes only that item', () => {
  const c = createCart();
  c.addToCart(p1);
  c.addToCart(p2);
  c.removeFromCart(p1.id);
  assertEqual(c.getCart().length, 1);
  assertEqual(c.getCart()[0].product.id, p2.id);
});

test('clearCart empties everything', () => {
  const c = createCart();
  c.addToCart(p1);
  c.addToCart(p2);
  c.clearCart();
  assertEqual(c.getCart().length, 0);
});

test('getTotal calculates correctly', () => {
  const c = createCart();
  c.addToCart(p1); // 10
  c.addToCart(p1); // 10 + 10 = 20
  c.addToCart(p2); // 20 + 25 = 45
  assertEqual(c.getTotal(), 45);
});

test('getTotal is 0 for empty cart', () => {
  const c = createCart();
  assertEqual(c.getTotal(), 0);
});

test('getSalePayload returns correct format', () => {
  const c = createCart();
  c.addToCart(p1);
  c.addToCart(p1);
  c.addToCart(p2);
  const payload = c.getSalePayload();
  assert(Array.isArray(payload.items), 'items should be array');
  assertEqual(payload.items.length, 2);
  const w = payload.items.find(i => i.product_id === p1.id);
  assertEqual(w.quantity, 2);
  const g = payload.items.find(i => i.product_id === p2.id);
  assertEqual(g.quantity, 1);
});

test('getSalePayload is empty for empty cart', () => {
  const c = createCart();
  assertEqual(c.getSalePayload().items.length, 0);
});

test('add after clear works normally', () => {
  const c = createCart();
  c.addToCart(p1);
  c.clearCart();
  c.addToCart(p2);
  assertEqual(c.getCart().length, 1);
  assertEqual(c.getCart()[0].product.id, p2.id);
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
