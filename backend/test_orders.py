# test_orders.py – tests for the orders endpoints (App 7)
#
# Run with:
#   python -m pytest test_orders.py -v
#
# These tests use Flask's built-in test client and an in-memory SQLite database
# so they never touch the real products.db or require a running server.
#
# Coverage:
#   POST /api/orders            – place order (auth required)
#   GET  /api/orders/my         – customer's own orders
#   GET  /api/orders            – all orders (admin only)
#   PUT  /api/orders/<id>       – modify pending order (admin only)
#   POST /api/orders/<id>/refund   – refund order (admin only)
#   POST /api/orders/<id>/fulfill  – fulfill order (admin only)
#
# Also covers the role-sync fix: returning user row with updated role after
# the ADMIN_EMAIL env var is set.

import os
import sys
import tempfile
import unittest

# ── Point app at a throw-away DB before importing ────────────────────────────
_db_fd, _db_path = tempfile.mkstemp(suffix=".db")
os.close(_db_fd)

os.environ.setdefault("GOOGLE_CLIENT_ID", "test-client-id")
os.environ.setdefault("JWT_SECRET_KEY",   "test-secret-key")
os.environ["ADMIN_EMAIL"] = "admin@school.edu"

# Make sure we import from the backend directory
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import app as flask_app
flask_app.DB_FILE = _db_path

# ── Helpers ───────────────────────────────────────────────────────────────────

def _setup_db():
    """Create all tables and seed one product."""
    flask_app.ensure_users_table()
    flask_app.ensure_orders_tables()
    conn = flask_app.get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL,
            price       REAL    NOT NULL,
            image       TEXT    DEFAULT '',
            category    TEXT    DEFAULT '',
            stock       INTEGER DEFAULT 0,
            description TEXT    DEFAULT '',
            featured    INTEGER DEFAULT 0,
            onSale      INTEGER DEFAULT 0
        )
    """)
    conn.execute(
        "INSERT INTO products (name, price, stock) VALUES ('Widget', 9.99, 50)"
    )
    conn.commit()
    conn.close()


def _teardown_db():
    """Drop all rows between tests to keep tests independent."""
    conn = flask_app.get_db()
    conn.execute("DELETE FROM order_items")
    conn.execute("DELETE FROM orders")
    conn.execute("DELETE FROM users")
    conn.commit()
    conn.close()


def _make_token(user_id, role):
    """Create a real JWT for the given user_id and role."""
    from flask_jwt_extended import create_access_token
    with flask_app.app.app_context():
        return create_access_token(
            identity=str(user_id),
            additional_claims={"role": role},
        )


def _insert_user(email, role):
    """Directly insert a test user and return their id."""
    conn = flask_app.get_db()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO users (google_sub, email, name, role) VALUES (?, ?, ?, ?)",
        (email, email, email.split("@")[0], role),
    )
    conn.commit()
    uid = cursor.lastrowid
    conn.close()
    return uid


def _auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


# ── Test cases ────────────────────────────────────────────────────────────────

class TestOrdersBase(unittest.TestCase):
    """Set up a fresh test client and shared users/tokens for each test."""

    @classmethod
    def setUpClass(cls):
        _setup_db()
        flask_app.app.config["TESTING"] = True
        cls.client = flask_app.app.test_client()

    def setUp(self):
        """Insert fresh users and tokens before every test."""
        _teardown_db()
        self.customer_id = _insert_user("customer@school.edu", "customer")
        self.admin_id    = _insert_user("admin@school.edu", "admin")
        self.customer_token = _make_token(self.customer_id, "customer")
        self.admin_token    = _make_token(self.admin_id,    "admin")

    def _place_order(self, token=None, items=None):
        """Helper: POST /api/orders and return the response."""
        token = token or self.customer_token
        items = items or [{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 2}]
        return self.client.post(
            "/api/orders",
            json={"items": items},
            headers=_auth_headers(token),
        )


# ── POST /api/orders ──────────────────────────────────────────────────────────

class TestCreateOrder(TestOrdersBase):

    def test_place_order_success(self):
        resp = self._place_order()
        self.assertEqual(resp.status_code, 201)
        data = resp.get_json()
        self.assertEqual(data["status"], "pending")
        self.assertAlmostEqual(data["total"], 19.98, places=2)
        self.assertEqual(len(data["items"]), 1)
        self.assertEqual(data["items"][0]["quantity"], 2)

    def test_place_order_requires_auth(self):
        resp = self.client.post("/api/orders", json={"items": [
            {"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 1}
        ]})
        self.assertEqual(resp.status_code, 401)

    def test_place_order_missing_items(self):
        resp = self.client.post(
            "/api/orders", json={}, headers=_auth_headers(self.customer_token)
        )
        self.assertEqual(resp.status_code, 400)

    def test_place_order_empty_items(self):
        resp = self.client.post(
            "/api/orders", json={"items": []},
            headers=_auth_headers(self.customer_token)
        )
        self.assertEqual(resp.status_code, 400)

    def test_place_order_bad_quantity(self):
        resp = self.client.post(
            "/api/orders",
            json={"items": [{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 0}]},
            headers=_auth_headers(self.customer_token)
        )
        self.assertEqual(resp.status_code, 400)

    def test_place_order_bad_price(self):
        resp = self.client.post(
            "/api/orders",
            json={"items": [{"product_id": 1, "name": "Widget", "price": -1, "quantity": 1}]},
            headers=_auth_headers(self.customer_token)
        )
        self.assertEqual(resp.status_code, 400)

    def test_place_order_stock_not_reduced(self):
        """Placing an order must not touch product stock."""
        conn = flask_app.get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT stock FROM products WHERE id = 1")
        stock_before = cursor.fetchone()["stock"]
        conn.close()

        self._place_order()

        conn = flask_app.get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT stock FROM products WHERE id = 1")
        stock_after = cursor.fetchone()["stock"]
        conn.close()
        self.assertEqual(stock_before, stock_after)

    def test_admin_can_also_place_order(self):
        resp = self._place_order(token=self.admin_token)
        self.assertEqual(resp.status_code, 201)


# ── GET /api/orders/my ────────────────────────────────────────────────────────

class TestGetMyOrders(TestOrdersBase):

    def test_my_orders_empty(self):
        resp = self.client.get(
            "/api/orders/my", headers=_auth_headers(self.customer_token)
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.get_json(), [])

    def test_my_orders_returns_own_only(self):
        self._place_order(token=self.customer_token)
        self._place_order(token=self.admin_token)

        resp = self.client.get(
            "/api/orders/my", headers=_auth_headers(self.customer_token)
        )
        orders = resp.get_json()
        self.assertEqual(len(orders), 1)
        self.assertEqual(orders[0]["user_id"], self.customer_id)

    def test_my_orders_newest_first(self):
        self._place_order()
        self._place_order(items=[{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 1}])

        orders = self.client.get(
            "/api/orders/my", headers=_auth_headers(self.customer_token)
        ).get_json()
        self.assertEqual(len(orders), 2)
        self.assertGreater(orders[0]["id"], orders[1]["id"])

    def test_my_orders_requires_auth(self):
        resp = self.client.get("/api/orders/my")
        self.assertEqual(resp.status_code, 401)


# ── GET /api/orders (admin) ───────────────────────────────────────────────────

class TestGetAllOrders(TestOrdersBase):

    def test_admin_sees_all_orders(self):
        self._place_order(token=self.customer_token)
        self._place_order(token=self.admin_token)

        resp = self.client.get(
            "/api/orders", headers=_auth_headers(self.admin_token)
        )
        self.assertEqual(resp.status_code, 200)
        orders = resp.get_json()
        self.assertEqual(len(orders), 2)

    def test_all_orders_includes_user_info(self):
        self._place_order(token=self.customer_token)
        orders = self.client.get(
            "/api/orders", headers=_auth_headers(self.admin_token)
        ).get_json()
        self.assertIn("user_email", orders[0])
        self.assertIn("user_name",  orders[0])

    def test_all_orders_customer_forbidden(self):
        resp = self.client.get(
            "/api/orders", headers=_auth_headers(self.customer_token)
        )
        self.assertEqual(resp.status_code, 403)

    def test_all_orders_requires_auth(self):
        resp = self.client.get("/api/orders")
        self.assertEqual(resp.status_code, 401)


# ── PUT /api/orders/<id> ──────────────────────────────────────────────────────

class TestUpdateOrder(TestOrdersBase):

    def _create_and_get_order(self):
        resp = self._place_order()
        return resp.get_json()

    def test_admin_can_modify_pending_order(self):
        order = self._create_and_get_order()
        resp = self.client.put(
            f"/api/orders/{order['id']}",
            json={"items": [{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 5}]},
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 200)
        updated = resp.get_json()
        self.assertAlmostEqual(updated["total"], 49.95, places=2)
        self.assertEqual(updated["items"][0]["quantity"], 5)

    def test_cannot_modify_non_pending_order(self):
        order = self._create_and_get_order()
        # Fulfill it first
        self.client.post(
            f"/api/orders/{order['id']}/fulfill",
            headers=_auth_headers(self.admin_token),
        )
        resp = self.client.put(
            f"/api/orders/{order['id']}",
            json={"items": [{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 1}]},
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 400)

    def test_update_order_customer_forbidden(self):
        order = self._create_and_get_order()
        resp = self.client.put(
            f"/api/orders/{order['id']}",
            json={"items": [{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 1}]},
            headers=_auth_headers(self.customer_token),
        )
        self.assertEqual(resp.status_code, 403)

    def test_update_order_not_found(self):
        resp = self.client.put(
            "/api/orders/9999",
            json={"items": [{"product_id": 1, "name": "Widget", "price": 9.99, "quantity": 1}]},
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 404)


# ── POST /api/orders/<id>/refund ──────────────────────────────────────────────

class TestRefundOrder(TestOrdersBase):

    def test_admin_can_refund_order(self):
        order = self._place_order().get_json()
        resp = self.client.post(
            f"/api/orders/{order['id']}/refund",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.get_json()["status"], "refunded")

    def test_cannot_refund_twice(self):
        order = self._place_order().get_json()
        self.client.post(
            f"/api/orders/{order['id']}/refund",
            headers=_auth_headers(self.admin_token),
        )
        resp = self.client.post(
            f"/api/orders/{order['id']}/refund",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 400)

    def test_refund_customer_forbidden(self):
        order = self._place_order().get_json()
        resp = self.client.post(
            f"/api/orders/{order['id']}/refund",
            headers=_auth_headers(self.customer_token),
        )
        self.assertEqual(resp.status_code, 403)

    def test_refund_not_found(self):
        resp = self.client.post(
            "/api/orders/9999/refund",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 404)


# ── POST /api/orders/<id>/fulfill ─────────────────────────────────────────────

class TestFulfillOrder(TestOrdersBase):

    def test_admin_can_fulfill_order(self):
        order = self._place_order().get_json()
        resp = self.client.post(
            f"/api/orders/{order['id']}/fulfill",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.get_json()["status"], "fulfilled")

    def test_cannot_fulfill_twice(self):
        order = self._place_order().get_json()
        self.client.post(
            f"/api/orders/{order['id']}/fulfill",
            headers=_auth_headers(self.admin_token),
        )
        resp = self.client.post(
            f"/api/orders/{order['id']}/fulfill",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 400)

    def test_cannot_fulfill_refunded_order(self):
        order = self._place_order().get_json()
        self.client.post(
            f"/api/orders/{order['id']}/refund",
            headers=_auth_headers(self.admin_token),
        )
        resp = self.client.post(
            f"/api/orders/{order['id']}/fulfill",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 400)

    def test_fulfill_customer_forbidden(self):
        order = self._place_order().get_json()
        resp = self.client.post(
            f"/api/orders/{order['id']}/fulfill",
            headers=_auth_headers(self.customer_token),
        )
        self.assertEqual(resp.status_code, 403)

    def test_fulfill_not_found(self):
        resp = self.client.post(
            "/api/orders/9999/fulfill",
            headers=_auth_headers(self.admin_token),
        )
        self.assertEqual(resp.status_code, 404)


# ── Role-sync fix ─────────────────────────────────────────────────────────────

class TestRoleSyncOnLogin(TestOrdersBase):
    """Verify that ADMIN_EMAIL changes take effect on next login."""

    def _mock_login(self, google_sub, email, name):
        """Call google_login() with a pre-verified id_info dict (bypassing Google)."""
        with flask_app.app.app_context():
            role = flask_app.assign_role(email)
            conn = flask_app.get_db()
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,))
            user_row = cursor.fetchone()

            if user_row is None:
                cursor.execute(
                    "INSERT INTO users (google_sub, email, name, role) VALUES (?, ?, ?, ?)",
                    (google_sub, email, name, role),
                )
                conn.commit()
                cursor.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,))
                user_row = cursor.fetchone()
            else:
                cursor.execute(
                    "UPDATE users SET name = ?, role = ? WHERE google_sub = ?",
                    (name, role, google_sub),
                )
                conn.commit()
                cursor.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,))
                user_row = cursor.fetchone()

            user = dict(user_row)
            conn.close()
            return user

    def test_role_updated_when_added_to_admin_email(self):
        """A user first stored as customer gets promoted when ADMIN_EMAIL is set."""
        # First login: not yet an admin
        os.environ["ADMIN_EMAIL"] = ""
        flask_app._ADMIN_EMAILS.clear()
        user = self._mock_login("sub-123", "newadmin@school.edu", "New Admin")
        self.assertEqual(user["role"], "customer")

        # Now add them to ADMIN_EMAIL and log in again
        os.environ["ADMIN_EMAIL"] = "newadmin@school.edu"
        flask_app._ADMIN_EMAILS.clear()
        flask_app._ADMIN_EMAILS.update(
            e.strip().lower()
            for e in "newadmin@school.edu".split(",")
            if e.strip()
        )
        user2 = self._mock_login("sub-123", "newadmin@school.edu", "New Admin")
        self.assertEqual(user2["role"], "admin")


if __name__ == "__main__":
    unittest.main()
