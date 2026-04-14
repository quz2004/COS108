#!/usr/bin/env python3
"""test_auth.py – Tests for POST /api/auth/google_login and GET /api/auth/me.

These tests use Flask's built-in test client so no server needs to be running.
They mock the Google token verification so no real internet call is made.

Run:
    python test_auth.py
"""
import sys
import json
import os
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

# ── Set up a temporary DB so tests don't touch products.db ────────────────────

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["GOOGLE_CLIENT_ID"] = "test-client-id"
os.environ["ADMIN_EMAIL"] = "admin@example.com"

import app as server_module
server_module.DB_FILE = _tmp_db.name
app = server_module.app


def _init_test_db():
    conn = sqlite3.connect(_tmp_db.name)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT, price REAL, image TEXT,
            category TEXT, stock INTEGER, description TEXT,
            featured INTEGER, onSale INTEGER
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            google_sub TEXT UNIQUE NOT NULL,
            email TEXT NOT NULL,
            name TEXT NOT NULL DEFAULT '',
            role TEXT NOT NULL DEFAULT 'customer'
        )
    """)
    conn.commit()
    conn.close()


# ── Fake Google id_info returned by verify_oauth2_token ───────────────────────

def _fake_verify(credential, request, client_id):
    """Return a fake id_info dict based on which credential string is passed."""
    if credential == "admin-token":
        return {"sub": "google-admin-001", "email": "admin@example.com", "name": "Admin User"}
    if credential == "customer-token":
        return {"sub": "google-customer-002", "email": "customer@example.com", "name": "Jane Customer"}
    raise ValueError("Invalid token")


# ── Tests ─────────────────────────────────────────────────────────────────────

class TestAuthEndpoint(unittest.TestCase):

    def setUp(self):
        _init_test_db()
        self.client = app.test_client()
        # Clear users table before each test
        conn = sqlite3.connect(_tmp_db.name)
        conn.execute("DELETE FROM users")
        conn.commit()
        conn.close()

    # ── /api/auth/google_login ─────────────────────────────────────────────

    @patch("app.id_token.verify_oauth2_token", side_effect=_fake_verify)
    def test_admin_login_returns_jwt_and_user(self, _mock):
        """Admin email → role='admin', JWT returned."""
        res = self.client.post("/api/auth/google_login",
                               json={"google_credential": "admin-token"})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("token", data)
        self.assertIn("user", data)
        self.assertEqual(data["user"]["role"], "admin")
        self.assertEqual(data["user"]["email"], "admin@example.com")

    @patch("app.id_token.verify_oauth2_token", side_effect=_fake_verify)
    def test_customer_login_returns_jwt_and_user(self, _mock):
        """Non-admin email → role='customer'."""
        res = self.client.post("/api/auth/google_login",
                               json={"google_credential": "customer-token"})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["user"]["role"], "customer")

    @patch("app.id_token.verify_oauth2_token", side_effect=_fake_verify)
    def test_login_creates_user_in_db(self, _mock):
        """First login creates a user row."""
        self.client.post("/api/auth/google_login",
                         json={"google_credential": "customer-token"})
        conn = sqlite3.connect(_tmp_db.name)
        row = conn.execute("SELECT * FROM users WHERE email='customer@example.com'").fetchone()
        conn.close()
        self.assertIsNotNone(row)

    @patch("app.id_token.verify_oauth2_token", side_effect=_fake_verify)
    def test_login_idempotent_same_user_second_login(self, _mock):
        """Logging in twice with same Google sub does not duplicate rows."""
        self.client.post("/api/auth/google_login",
                         json={"google_credential": "customer-token"})
        self.client.post("/api/auth/google_login",
                         json={"google_credential": "customer-token"})
        conn = sqlite3.connect(_tmp_db.name)
        count = conn.execute("SELECT COUNT(*) FROM users WHERE email='customer@example.com'").fetchone()[0]
        conn.close()
        self.assertEqual(count, 1)

    def test_missing_credential_returns_400(self):
        res = self.client.post("/api/auth/google_login", json={})
        self.assertEqual(res.status_code, 400)

    def test_no_body_returns_400(self):
        res = self.client.post("/api/auth/google_login",
                               data="not json",
                               content_type="application/json")
        self.assertEqual(res.status_code, 400)

    @patch("app.id_token.verify_oauth2_token", side_effect=_fake_verify)
    def test_invalid_credential_returns_401(self, _mock):
        res = self.client.post("/api/auth/google_login",
                               json={"google_credential": "bad-token"})
        self.assertEqual(res.status_code, 401)

    # ── /api/auth/me ──────────────────────────────────────────────────────────

    @patch("app.id_token.verify_oauth2_token", side_effect=_fake_verify)
    def test_me_with_valid_token(self, _mock):
        """/api/auth/me returns user when JWT is valid."""
        login_res = self.client.post("/api/auth/google_login",
                                     json={"google_credential": "admin-token"})
        token = login_res.get_json()["token"]
        res = self.client.get("/api/auth/me",
                              headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data["email"], "admin@example.com")

    def test_me_without_token_returns_401(self):
        res = self.client.get("/api/auth/me")
        self.assertEqual(res.status_code, 401)

    def test_me_with_bad_token_returns_422(self):
        res = self.client.get("/api/auth/me",
                              headers={"Authorization": "Bearer not-a-real-jwt"})
        self.assertIn(res.status_code, (401, 422))

    # ── Role assignment ───────────────────────────────────────────────────────

    def test_assign_role_admin(self):
        self.assertEqual(server_module.assign_role("admin@example.com"), "admin")

    def test_assign_role_customer(self):
        self.assertEqual(server_module.assign_role("other@example.com"), "customer")

    def test_assign_role_case_insensitive(self):
        self.assertEqual(server_module.assign_role("ADMIN@EXAMPLE.COM"), "admin")


class TestMultiAdminEmail(unittest.TestCase):
    """Test comma-separated ADMIN_EMAIL support."""

    def _with_admins(self, *emails):
        """Context: temporarily replace _ADMIN_EMAILS with the given set."""
        import contextlib
        @contextlib.contextmanager
        def ctx():
            original = server_module._ADMIN_EMAILS
            server_module._ADMIN_EMAILS = {e.lower() for e in emails}
            try:
                yield
            finally:
                server_module._ADMIN_EMAILS = original
        return ctx()

    def test_single_admin_email_matches(self):
        with self._with_admins("alice@school.edu"):
            self.assertEqual(server_module.assign_role("alice@school.edu"), "admin")

    def test_single_admin_email_no_match(self):
        with self._with_admins("alice@school.edu"):
            self.assertEqual(server_module.assign_role("bob@school.edu"), "customer")

    def test_multiple_admin_emails_first_matches(self):
        with self._with_admins("alice@school.edu", "bob@school.edu"):
            self.assertEqual(server_module.assign_role("alice@school.edu"), "admin")

    def test_multiple_admin_emails_second_matches(self):
        with self._with_admins("alice@school.edu", "bob@school.edu"):
            self.assertEqual(server_module.assign_role("bob@school.edu"), "admin")

    def test_multiple_admin_emails_no_match(self):
        with self._with_admins("alice@school.edu", "bob@school.edu"):
            self.assertEqual(server_module.assign_role("charlie@school.edu"), "customer")

    def test_case_insensitive_multi(self):
        with self._with_admins("alice@school.edu", "bob@school.edu"):
            self.assertEqual(server_module.assign_role("ALICE@SCHOOL.EDU"), "admin")
            self.assertEqual(server_module.assign_role("BOB@SCHOOL.EDU"), "admin")

    def test_empty_admin_list_all_customers(self):
        with self._with_admins():
            self.assertEqual(server_module.assign_role("admin@example.com"), "customer")


class TestPublicProductsStillWork(unittest.TestCase):
    """Ensure existing product endpoints are still accessible (no auth required yet)."""

    def setUp(self):
        _init_test_db()
        self.client = app.test_client()
        conn = sqlite3.connect(_tmp_db.name)
        conn.execute("DELETE FROM products")
        conn.execute(
            "INSERT INTO products VALUES (1,'Widget',9.99,'','Electronics',10,'A widget',0,0)"
        )
        conn.commit()
        conn.close()

    def test_get_products_public(self):
        res = self.client.get("/api/products")
        self.assertEqual(res.status_code, 200)
        self.assertIsInstance(res.get_json(), list)

    def test_get_product_by_id_public(self):
        res = self.client.get("/api/products/1")
        self.assertEqual(res.status_code, 200)


if __name__ == "__main__":
    suite = unittest.TestLoader().loadTestsFromModule(
        __import__(__name__))
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    # Clean up temp DB
    try:
        os.unlink(_tmp_db.name)
    except Exception:
        pass
    sys.exit(0 if result.wasSuccessful() else 1)
