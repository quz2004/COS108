// test_route_guards.mjs – Tests for RequireRole navigation logic.
//
// Tests the guard logic: given a user with a certain role,
// does the guard allow or redirect access to /admin and /pos?
//
// Run:  node test_route_guards.mjs

let passed = 0, failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓  ${name}`);
    passed++;
  } catch (e) {
    console.error(`  ✗  ${name}`);
    console.error(`     ${e.message}`);
    failed++;
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || 'Failed'); }
function assertEqual(a, b, msg) {
  if (a !== b) throw new Error(msg || `Expected ${b}, got ${a}`);
}

// ── Guard logic (mirrors RequireRole.jsx) ─────────────────────────────────────

function checkAccess(user, allowedRoles) {
  if (!user) return 'redirect:/store';
  if (!allowedRoles.includes(user.role)) return 'forbidden';
  return 'allowed';
}

// ── Tests ─────────────────────────────────────────────────────────────────────
console.log('\nRequireRole guard logic tests\n');

// --- /admin (requires 'admin') ---
test('unauthenticated user → redirect to /store for /admin', () => {
  assertEqual(checkAccess(null, ['admin']), 'redirect:/store');
});

test('customer → forbidden for /admin', () => {
  assertEqual(checkAccess({ role: 'customer' }, ['admin']), 'forbidden');
});

test('cashier → forbidden for /admin', () => {
  assertEqual(checkAccess({ role: 'cashier' }, ['admin']), 'forbidden');
});

test('admin → allowed for /admin', () => {
  assertEqual(checkAccess({ role: 'admin' }, ['admin']), 'allowed');
});

// --- /pos (requires 'admin' or 'cashier') ---
test('unauthenticated → redirect to /store for /pos', () => {
  assertEqual(checkAccess(null, ['admin', 'cashier']), 'redirect:/store');
});

test('customer → forbidden for /pos', () => {
  assertEqual(checkAccess({ role: 'customer' }, ['admin', 'cashier']), 'forbidden');
});

test('cashier → allowed for /pos', () => {
  assertEqual(checkAccess({ role: 'cashier' }, ['admin', 'cashier']), 'allowed');
});

test('admin → allowed for /pos', () => {
  assertEqual(checkAccess({ role: 'admin' }, ['admin', 'cashier']), 'allowed');
});

// --- Navbar link visibility ---
function navLinks(user) {
  if (!user) return ['login'];
  const links = ['products'];
  if (user.role === 'customer' || user.role === 'admin') links.push('cart');
  if (user.role === 'admin') links.push('admin', 'pos');
  if (user.role === 'cashier') links.push('pos');
  return links;
}

test('no user → only login link shown', () => {
  const links = navLinks(null);
  assert(links.includes('login'));
  assert(!links.includes('admin'));
  assert(!links.includes('pos'));
});

test('customer → no admin or POS link', () => {
  const links = navLinks({ role: 'customer' });
  assert(!links.includes('admin'));
  assert(!links.includes('pos'));
  assert(links.includes('cart'));
});

test('admin → admin and POS links both shown', () => {
  const links = navLinks({ role: 'admin' });
  assert(links.includes('admin'), 'admin link missing');
  assert(links.includes('pos'), 'pos link missing');
  assert(links.includes('cart'), 'cart link missing');
});

test('cashier → POS link shown but not admin', () => {
  const links = navLinks({ role: 'cashier' });
  assert(links.includes('pos'));
  assert(!links.includes('admin'));
  assert(!links.includes('cart'));
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
