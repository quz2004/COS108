// test_auth_context.mjs – Unit tests for AuthContext login/logout/role logic.
//
// These tests exercise the pure logic of AuthContext without rendering React.
// Run:
//   node test_auth_context.mjs

// ── Minimal localStorage mock ─────────────────────────────────────────────────
const _store = {};
const localStorage = {
  getItem: (k) => _store[k] ?? null,
  setItem: (k, v) => { _store[k] = String(v); },
  removeItem: (k) => { delete _store[k]; },
};

// ── Inline the AuthContext logic we want to test ──────────────────────────────
// (We test the pure functions, not the React hooks, so no JSDOM needed.)

const TOKEN_KEY = 'cos108_token';
const USER_KEY  = 'cos108_user';

function createAuthState() {
  let user  = null;
  let token = null;

  function login(newUser, newToken) {
    user  = newUser;
    token = newToken;
    localStorage.setItem(USER_KEY,  JSON.stringify(newUser));
    localStorage.setItem(TOKEN_KEY, newToken);
  }

  function logout() {
    user  = null;
    token = null;
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }

  const isAdmin   = () => user?.role === 'admin';
  const isCashier = () => user?.role === 'cashier';

  return { getUser: () => user, getToken: () => token, login, logout, isAdmin, isCashier };
}

// ── Test runner ───────────────────────────────────────────────────────────────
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

function assert(condition, msg) {
  if (!condition) throw new Error(msg || 'Assertion failed');
}
function assertEqual(a, b, msg) {
  if (a !== b) throw new Error(msg || `Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}
function assertNull(a, msg) {
  if (a !== null) throw new Error(msg || `Expected null, got ${JSON.stringify(a)}`);
}

// ── Tests ─────────────────────────────────────────────────────────────────────

console.log('\nAuthContext logic tests\n');

test('initial state: user and token are null', () => {
  const auth = createAuthState();
  assertNull(auth.getUser());
  assertNull(auth.getToken());
});

test('login stores user and token in memory', () => {
  const auth = createAuthState();
  const user = { id: 1, email: 'a@b.com', name: 'Alice', role: 'admin' };
  auth.login(user, 'jwt-abc');
  assertEqual(auth.getUser().email, 'a@b.com');
  assertEqual(auth.getToken(), 'jwt-abc');
});

test('login persists user to localStorage', () => {
  const auth = createAuthState();
  const user = { id: 2, email: 'b@b.com', name: 'Bob', role: 'customer' };
  auth.login(user, 'jwt-xyz');
  const stored = JSON.parse(localStorage.getItem(USER_KEY));
  assertEqual(stored.email, 'b@b.com');
});

test('login persists token to localStorage', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'A', email: 'a@a.com', role: 'admin' }, 'tok-123');
  assertEqual(localStorage.getItem(TOKEN_KEY), 'tok-123');
});

test('logout clears user and token from memory', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'A', email: 'a@a.com', role: 'admin' }, 'tok');
  auth.logout();
  assertNull(auth.getUser());
  assertNull(auth.getToken());
});

test('logout removes items from localStorage', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'A', email: 'a@a.com', role: 'admin' }, 'tok');
  auth.logout();
  assertNull(localStorage.getItem(USER_KEY));
  assertNull(localStorage.getItem(TOKEN_KEY));
});

test('isAdmin is true when role is admin', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'A', email: 'a@a.com', role: 'admin' }, 'tok');
  assert(auth.isAdmin(), 'expected isAdmin to be true');
});

test('isAdmin is false when role is customer', () => {
  const auth = createAuthState();
  auth.login({ id: 2, name: 'B', email: 'b@b.com', role: 'customer' }, 'tok');
  assert(!auth.isAdmin(), 'expected isAdmin to be false');
});

test('isAdmin is false when logged out', () => {
  const auth = createAuthState();
  assert(!auth.isAdmin(), 'expected isAdmin to be false when not logged in');
});

test('isCashier is true when role is cashier', () => {
  const auth = createAuthState();
  auth.login({ id: 3, name: 'C', email: 'c@c.com', role: 'cashier' }, 'tok');
  assert(auth.isCashier(), 'expected isCashier to be true');
});

test('isCashier is false for admin role', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'A', email: 'a@a.com', role: 'admin' }, 'tok');
  assert(!auth.isCashier(), 'expected isCashier to be false for admin');
});

test('multiple logins overwrite previous user', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'Alice', email: 'a@a.com', role: 'admin' }, 'tok1');
  auth.login({ id: 2, name: 'Bob',   email: 'b@b.com', role: 'customer' }, 'tok2');
  assertEqual(auth.getUser().name, 'Bob');
  assertEqual(auth.getToken(), 'tok2');
});

test('login then logout then isAdmin is false', () => {
  const auth = createAuthState();
  auth.login({ id: 1, name: 'A', email: 'a@a.com', role: 'admin' }, 'tok');
  auth.logout();
  assert(!auth.isAdmin());
});

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
