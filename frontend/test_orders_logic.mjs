// test_orders_logic.mjs – Unit tests for order display and status logic.
//
// Tests the pure JavaScript logic used by OrderHistoryPage and AdminOrdersPage:
//   - Order status badge colour selection
//   - Order total computation
//   - Sorting orders newest-first
//   - Filtering orders by status
//   - Building the POST /api/orders payload from a cart
//   - Modify-order item quantity editing
//   - Determining which action buttons are shown per status
//
// Run:  node test_orders_logic.mjs

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ✓  ${name}`); passed++; }
  catch (e) { console.error(`  ✗  ${name}\n     ${e.message}`); failed++; }
}
function assert(c, m)       { if (!c) throw new Error(m || 'Assertion failed'); }
function assertEqual(a, b, m) {
  if (a !== b) throw new Error(m || `Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}
function assertAlmostEqual(a, b, decimals = 2, m) {
  const tol = Math.pow(10, -decimals);
  if (Math.abs(a - b) > tol) throw new Error(m || `Expected ~${b}, got ${a}`);
}

// ── Status badge colour lookup (mirrors STATUS_COLORS in page components) ─────

const STATUS_COLORS = {
  pending:   { background: '#fef3c7', color: '#92400e', border: '#fde68a' },
  fulfilled: { background: '#d1fae5', color: '#065f46', border: '#a7f3d0' },
  refunded:  { background: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
};

function getStatusStyle(status) {
  return STATUS_COLORS[status] || STATUS_COLORS.pending;
}

console.log('\nStatus badge colors');
test('pending gets yellow background', () => {
  assertEqual(getStatusStyle('pending').background, '#fef3c7');
});
test('fulfilled gets green background', () => {
  assertEqual(getStatusStyle('fulfilled').background, '#d1fae5');
});
test('refunded gets red background', () => {
  assertEqual(getStatusStyle('refunded').background, '#fee2e2');
});
test('unknown status falls back to pending style', () => {
  assertEqual(getStatusStyle('unknown').background, '#fef3c7');
});

// ── Order total computation ───────────────────────────────────────────────────

function computeOrderTotal(items) {
  return Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;
}

console.log('\nOrder total computation');
test('single item total', () => {
  assertAlmostEqual(computeOrderTotal([{ price: 9.99, quantity: 2 }]), 19.98);
});
test('multi-item total', () => {
  assertAlmostEqual(
    computeOrderTotal([
      { price: 9.99, quantity: 2 },
      { price: 4.99, quantity: 1 },
    ]),
    24.97,
  );
});
test('total of zero for empty items', () => {
  assertAlmostEqual(computeOrderTotal([]), 0);
});
test('floating point rounding to 2 decimals', () => {
  // 0.1 + 0.2 = 0.30000000000000004 without rounding
  assertAlmostEqual(computeOrderTotal([{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }]), 0.30);
});

// ── Sorting orders newest-first (by id descending) ───────────────────────────

function sortOrdersNewestFirst(orders) {
  return [...orders].sort((a, b) => b.id - a.id);
}

console.log('\nOrder sorting');
test('sorts by id descending', () => {
  const sorted = sortOrdersNewestFirst([
    { id: 1, status: 'pending' },
    { id: 3, status: 'pending' },
    { id: 2, status: 'refunded' },
  ]);
  assertEqual(sorted[0].id, 3);
  assertEqual(sorted[1].id, 2);
  assertEqual(sorted[2].id, 1);
});
test('sort does not mutate original array', () => {
  const original = [{ id: 2 }, { id: 1 }];
  sortOrdersNewestFirst(original);
  assertEqual(original[0].id, 2); // unchanged
});
test('sort of empty array returns empty array', () => {
  assertEqual(sortOrdersNewestFirst([]).length, 0);
});

// ── Filtering orders by status ────────────────────────────────────────────────

function filterByStatus(orders, status) {
  if (!status) return orders;
  return orders.filter(o => o.status === status);
}

const SAMPLE_ORDERS = [
  { id: 1, status: 'pending' },
  { id: 2, status: 'fulfilled' },
  { id: 3, status: 'refunded' },
  { id: 4, status: 'pending' },
];

console.log('\nOrder filtering');
test('filter by pending returns 2 orders', () => {
  assertEqual(filterByStatus(SAMPLE_ORDERS, 'pending').length, 2);
});
test('filter by fulfilled returns 1 order', () => {
  assertEqual(filterByStatus(SAMPLE_ORDERS, 'fulfilled').length, 1);
});
test('filter by refunded returns 1 order', () => {
  assertEqual(filterByStatus(SAMPLE_ORDERS, 'refunded').length, 1);
});
test('no filter (null) returns all orders', () => {
  assertEqual(filterByStatus(SAMPLE_ORDERS, null).length, 4);
});
test('filter by nonexistent status returns empty array', () => {
  assertEqual(filterByStatus(SAMPLE_ORDERS, 'shipped').length, 0);
});

// ── Building POST /api/orders payload from cart ───────────────────────────────

function buildOrderPayload(cart) {
  return {
    items: cart.map(item => ({
      product_id: item.productId,
      name:       item.name,
      price:      item.price,
      quantity:   item.quantity,
    })),
  };
}

const SAMPLE_CART = [
  { productId: 1, name: 'Widget', price: 9.99, quantity: 2, stock: 10 },
  { productId: 2, name: 'Gadget', price: 19.99, quantity: 1, stock: 5 },
];

console.log('\nOrder payload building');
test('payload has items array', () => {
  assert(Array.isArray(buildOrderPayload(SAMPLE_CART).items));
});
test('payload items count matches cart', () => {
  assertEqual(buildOrderPayload(SAMPLE_CART).items.length, 2);
});
test('payload item has correct product_id', () => {
  assertEqual(buildOrderPayload(SAMPLE_CART).items[0].product_id, 1);
});
test('payload item has correct name', () => {
  assertEqual(buildOrderPayload(SAMPLE_CART).items[0].name, 'Widget');
});
test('payload item has correct quantity', () => {
  assertEqual(buildOrderPayload(SAMPLE_CART).items[0].quantity, 2);
});
test('payload does not include stock (not sent to backend)', () => {
  assert(!('stock' in buildOrderPayload(SAMPLE_CART).items[0]));
});
test('empty cart produces empty items array', () => {
  assertEqual(buildOrderPayload([]).items.length, 0);
});

// ── Admin modify: updating a line item's quantity ─────────────────────────────

function updateEditItemQty(editItems, index, newQty) {
  const updated = [...editItems];
  updated[index] = { ...updated[index], quantity: Math.max(1, parseInt(newQty, 10) || 1) };
  return updated;
}

const EDIT_ITEMS = [
  { id: 10, product_id: 1, name: 'Widget', price: 9.99, quantity: 2 },
  { id: 11, product_id: 2, name: 'Gadget', price: 19.99, quantity: 1 },
];

console.log('\nAdmin modify: editing item quantities');
test('update quantity of first item', () => {
  assertEqual(updateEditItemQty(EDIT_ITEMS, 0, 5)[0].quantity, 5);
});
test('updating one item does not change the other', () => {
  assertEqual(updateEditItemQty(EDIT_ITEMS, 0, 5)[1].quantity, 1);
});
test('quantity cannot go below 1', () => {
  assertEqual(updateEditItemQty(EDIT_ITEMS, 0, 0)[0].quantity, 1);
});
test('negative quantity clamps to 1', () => {
  assertEqual(updateEditItemQty(EDIT_ITEMS, 0, -3)[0].quantity, 1);
});
test('non-numeric value clamps to 1', () => {
  assertEqual(updateEditItemQty(EDIT_ITEMS, 0, 'abc')[0].quantity, 1);
});
test('edit does not mutate original array', () => {
  updateEditItemQty(EDIT_ITEMS, 0, 99);
  assertEqual(EDIT_ITEMS[0].quantity, 2); // unchanged
});

// ── Determine available action buttons per order status ───────────────────────

function availableActions(status) {
  return {
    canFulfill: status === 'pending',
    canModify:  status === 'pending',
    canRefund:  status !== 'refunded',
  };
}

console.log('\nAdmin action buttons per order status');
test('pending order: can fulfill', () => {
  assert(availableActions('pending').canFulfill);
});
test('pending order: can modify', () => {
  assert(availableActions('pending').canModify);
});
test('pending order: can refund', () => {
  assert(availableActions('pending').canRefund);
});
test('fulfilled order: cannot fulfill again', () => {
  assert(!availableActions('fulfilled').canFulfill);
});
test('fulfilled order: cannot modify', () => {
  assert(!availableActions('fulfilled').canModify);
});
test('fulfilled order: can still be refunded', () => {
  assert(availableActions('fulfilled').canRefund);
});
test('refunded order: no actions available', () => {
  const a = availableActions('refunded');
  assert(!a.canFulfill && !a.canModify && !a.canRefund);
});

// ── Summary ───────────────────────────────────────────────────────────────────

console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
