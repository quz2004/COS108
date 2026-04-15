# app.py – Section 7 App 7 Backend (Orders System)
#
# HOW TO RUN:
#   pip install flask flask-cors flask-jwt-extended google-auth python-dotenv
#   python init_db.py           (create products table)
#   python migrate_users.py     (create users table – run once)
#   python migrate_orders.py    (create orders + order_items tables – run once)
#   python seed_products.py     (insert sample products)
#   cp backend/.env.example backend/.env   (fill in your values)
#   python app.py               (start the server on port 5001)
#
# ENDPOINTS:
#   GET    /api/health                      → {"status": "ok"}
#   GET    /api/products                    → all products (optional ?category=)
#   GET    /api/products/<id>               → single product or 404
#
#   --- PROTECTED (admin only) ---
#   POST   /api/products                    → create product  [JWT + admin]
#   PUT    /api/products/<id>               → update product  [JWT + admin]
#   DELETE /api/products/<id>               → delete product  [JWT + admin]
#   PUT    /api/products/<id>/stock         → update stock    [JWT + admin]
#
#   --- PROTECTED (admin or cashier) ---
#   POST   /api/pos/sale                    → complete a POS sale, reduce stock
#
#   --- Orders (customer) ---
#   POST   /api/orders                      → place order from cart  [JWT]
#   GET    /api/orders/my                   → customer's own orders  [JWT]
#
#   --- Orders (admin) ---
#   GET    /api/orders                      → all orders             [JWT + admin]
#   PUT    /api/orders/<id>                 → modify order items     [JWT + admin]
#   POST   /api/orders/<id>/refund          → mark order refunded    [JWT + admin]
#   POST   /api/orders/<id>/fulfill         → mark order fulfilled   [JWT + admin]
#
#   --- Auth (public) ---
#   POST   /api/auth/google_login           → verify Google credential, return JWT
#   GET    /api/auth/me                     → return current user (requires JWT)
#
# ─────────────────────────────────────────────────────────────────────────────
# [Antigravity prompt used to add Google auth]
#
#   In my Flask backend:
#   - Add a users table in SQLite with columns:
#       id (INTEGER PRIMARY KEY), google_sub (TEXT UNIQUE),
#       email (TEXT), name (TEXT), role (TEXT)
#   - Implement POST /api/auth/google_login that:
#       - Accepts JSON: { google_credential: "..." }
#       - Verifies this credential with Google using google-auth library
#       - Finds or creates a user row
#       - Decides role (admin if email matches ADMIN_EMAIL env var)
#       - Issues a JWT with user_id and role using flask-jwt-extended
#       - Returns { user: {...}, token: "..." }
#   Use flask-jwt-extended and beginner-friendly code.
#   Explain any environment variables or secrets I need.
#
# [Antigravity prompt used to protect routes]
#
#   Update my Flask app so that:
#   - All write endpoints for products
#     (POST /api/products, PUT /api/products/<id>, DELETE /api/products/<id>,
#      PUT /api/products/<id>/stock)
#     require JWT auth and role == "admin".
#   - POS endpoint POST /api/pos/sale requires JWT auth and role in ["admin", "cashier"].
#   Use flask-jwt-extended decorators and a helper to get the current role.
#   Return JSON 403 errors when forbidden.
#   Show me the updated route functions and any helpers you add.
#
# [Antigravity prompt used to add orders system]
#
#   Add an orders system to my Flask + SQLite backend:
#   - Tables: orders (id, user_id, status, total, created_at)
#             order_items (id, order_id, product_id, name, price, quantity)
#   - POST /api/orders – any logged-in user submits their cart; saves the order,
#     does NOT reduce stock (that's the POS job). Returns the saved order.
#   - GET /api/orders/my – returns the current user's orders (newest first),
#     each with their items nested.
#   - GET /api/orders – admin only; returns all orders with items and user info.
#   - PUT /api/orders/<id> – admin only; replace order items with a new list
#     (for modifying an order), recompute total. Only allowed when status=pending.
#   - POST /api/orders/<id>/refund – admin only; set status to 'refunded'.
#   - POST /api/orders/<id>/fulfill – admin only; set status to 'fulfilled'.
#   Return meaningful JSON errors and use @jwt_required() + require_role() for auth.
# ─────────────────────────────────────────────────────────────────────────────

import sqlite3
import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager, create_access_token,
    jwt_required, get_jwt_identity, get_jwt
)
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

# Load variables from backend/.env (if present) into os.environ.
# python-dotenv is optional: if not installed, variables must be exported manually.
try:
    from dotenv import load_dotenv
    load_dotenv(dotenv_path=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except ImportError:
    pass  # python-dotenv not installed; rely on shell environment

# ── Configuration ─────────────────────────────────────────────────────────────

# Google OAuth client ID – must be set in backend/.env or the shell environment.
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID")
if not GOOGLE_CLIENT_ID:
    raise RuntimeError(
        "GOOGLE_CLIENT_ID is not set. "
        "Add it to backend/.env or export it before running the server."
    )

# Email address that gets the "admin" role.  Every other user gets "customer".
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "")

# Secret key used to sign our JWTs – must be set in backend/.env or the shell.
JWT_SECRET = os.environ.get("JWT_SECRET_KEY")
if not JWT_SECRET:
    raise RuntimeError(
        "JWT_SECRET_KEY is not set. "
        "Add it to backend/.env or export it before running the server."
    )

# Allowed CORS origin – the URL of your frontend.
#   Dev:    http://localhost:5173   (Vite dev server)
#   Deploy: https://your-app.netlify.app  (or wherever you host the frontend)
# Set FRONTEND_ORIGIN in backend/.env (dev) or your hosting dashboard (deploy).
FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")

# Path to the SQLite database file.
# Default: products.db in the same directory as app.py.
# On a hosted server you may want an absolute path outside the repo, e.g.:
#   DB_FILE=/var/data/products.db
DB_FILE = os.environ.get(
    "DB_FILE",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.db"),
)

# Flask debug mode – NEVER enable in production.
# Set FLASK_DEBUG=1 in your local .env; leave it unset (or 0) on the server.
FLASK_DEBUG = os.environ.get("FLASK_DEBUG", "0") == "1"

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = JWT_SECRET
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = False   # tokens don't expire (fine for class)

CORS(app, origins=[FRONTEND_ORIGIN])
jwt = JWTManager(app)


# ── Helpers ───────────────────────────────────────────────────────────────────

def get_db():
    """Open a connection to products.db with Row factory."""
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn


def row_to_dict(row):
    """Convert a sqlite3.Row to a dict with boolean conversion."""
    d = dict(row)
    d["featured"] = bool(d["featured"])
    d["onSale"] = bool(d["onSale"])
    return d


def ensure_users_table():
    """Create the users table if it doesn't exist (called at startup)."""
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            google_sub TEXT    UNIQUE NOT NULL,
            email      TEXT    NOT NULL,
            name       TEXT    NOT NULL DEFAULT '',
            role       TEXT    NOT NULL DEFAULT 'customer'
        )
    """)
    conn.commit()
    conn.close()


# ── Role guard helper ─────────────────────────────────────────────────────────

def require_role(*allowed_roles):
    """Check the JWT role claim against allowed_roles.

    Returns a (response, 403) tuple if denied, or None if allowed.
    Use it as the first line in a protected route function:

        err = require_role('admin')
        if err: return err
    """
    claims = get_jwt()
    role = claims.get("role", "")
    if role not in allowed_roles:
        return jsonify({"error": "forbidden", "required_role": list(allowed_roles)}), 403
    return None


# ── Auth helpers ──────────────────────────────────────────────────────────────

# Parse ADMIN_EMAIL into a set of lowercase emails.
# Supports multiple admins separated by commas:
#   ADMIN_EMAIL=alice@example.com,bob@example.com
_ADMIN_EMAILS: set[str] = {
    e.strip().lower()
    for e in ADMIN_EMAIL.split(",")
    if e.strip()
}


def assign_role(email: str) -> str:
    """Return 'admin' if email is in ADMIN_EMAIL (comma-separated list), else 'customer'.

    Examples:
        ADMIN_EMAIL=alice@school.edu              → only Alice is admin
        ADMIN_EMAIL=alice@school.edu,bob@school.edu → Alice and Bob are admins
    """
    print(f"Assigning role for email: {email}")
    if email.lower() in _ADMIN_EMAILS:
        print("Assigned role: admin")
        return "admin"
    print("Assigned role: customer")
    return "customer"


def ensure_orders_tables():
    """Create the orders and order_items tables if they don't exist (called at startup)."""
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id    INTEGER NOT NULL,
            status     TEXT    NOT NULL DEFAULT 'pending',
            total      REAL    NOT NULL DEFAULT 0.0,
            created_at TEXT    NOT NULL DEFAULT (datetime('now'))
        )
    """)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS order_items (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id   INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            name       TEXT    NOT NULL,
            price      REAL    NOT NULL,
            quantity   INTEGER NOT NULL
        )
    """)
    conn.commit()
    conn.close()


# ── Routes: health ────────────────────────────────────────────────────────────

@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


# ── Routes: auth ──────────────────────────────────────────────────────────────

@app.route("/api/auth/google_login", methods=["POST"])
def google_login():
    """Verify a Google ID token, find-or-create a user, and return our JWT.

    Request body (JSON):
        { "google_credential": "<Google ID token string>" }

    Response (JSON):
        {
            "user":  { "id", "email", "name", "role" },
            "token": "<our JWT string>"
        }
    """
    data = request.get_json()
    if not data or "google_credential" not in data:
        return jsonify({"error": "google_credential is required"}), 400

    google_credential = data["google_credential"]

    # ── 1. Verify the Google ID token ────────────────────────────────────────
    try:
        id_info = id_token.verify_oauth2_token(
            google_credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except ValueError as exc:
        return jsonify({"error": "Invalid Google credential", "detail": str(exc)}), 401

    google_sub = id_info["sub"]          # unique Google user ID
    email = id_info.get("email", "")
    name = id_info.get("name", email)

    # ── 2. Find or create the user in our DB ─────────────────────────────────
    role = assign_role(email)

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,))
    user_row = cursor.fetchone()

    if user_row is None:
        # First time this Google account has signed in
        cursor.execute(
            "INSERT INTO users (google_sub, email, name, role) VALUES (?, ?, ?, ?)",
            (google_sub, email, name, role),
        )
        conn.commit()
        cursor.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,))
        user_row = cursor.fetchone()
    else:
        # Always sync name AND role so that adding an email to ADMIN_EMAIL
        # takes effect on the very next login (fixes "admin button gone" bug).
        cursor.execute(
            "UPDATE users SET name = ?, role = ? WHERE google_sub = ?",
            (name, role, google_sub),
        )
        conn.commit()
        cursor.execute("SELECT * FROM users WHERE google_sub = ?", (google_sub,))
        user_row = cursor.fetchone()

    user = dict(user_row)
    conn.close()

    # ── 3. Issue our own JWT ──────────────────────────────────────────────────
    # The JWT identity is the user id (integer → store as string for JWT spec).
    # We embed the role in additional_claims so any endpoint can check it.
    token = create_access_token(
        identity=str(user["id"]),
        additional_claims={"role": user["role"]},
    )

    return jsonify({
        "user":  {"id": user["id"], "email": user["email"],
                  "name": user["name"], "role": user["role"]},
        "token": token,
    })


@app.route("/api/auth/me", methods=["GET"])
@jwt_required()
def get_me():
    """Return the currently authenticated user (used to restore session)."""
    user_id = get_jwt_identity()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, email, name, role FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    if row is None:
        return jsonify({"error": "User not found"}), 404
    return jsonify(dict(row))


# ── Routes: products (public) ─────────────────────────────────────────────────

@app.route("/api/products", methods=["GET"])
def get_products():
    """Return all products, or filter by category."""
    conn = get_db()
    cursor = conn.cursor()
    category = request.args.get("category")
    if category:
        cursor.execute("SELECT * FROM products WHERE category = ?", (category,))
    else:
        cursor.execute("SELECT * FROM products")
    rows = cursor.fetchall()
    conn.close()
    return jsonify([row_to_dict(row) for row in rows])


@app.route("/api/products/<int:product_id>", methods=["GET"])
def get_product(product_id):
    """Return one product by id, or 404."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = cursor.fetchone()
    conn.close()
    if row is None:
        return jsonify({"error": "Product not found", "id": product_id}), 404
    return jsonify(row_to_dict(row))


# ── Routes: products (write – admin only) ─────────────────────────────────────

@app.route("/api/products", methods=["POST"])
@jwt_required()
def create_product():
    err = require_role("admin")
    if err:
        return err
    data = request.get_json()
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400
    if "name" not in data or not data["name"]:
        return jsonify({"error": "Field 'name' is required"}), 400
    if "price" not in data:
        return jsonify({"error": "Field 'price' is required"}), 400
    try:
        price = float(data["price"])
    except (ValueError, TypeError):
        return jsonify({"error": "Field 'price' must be a number"}), 400

    name = data["name"]
    image = data.get("image", "")
    category = data.get("category", "")
    stock = data.get("stock", 0)
    description = data.get("description", "")
    featured = 1 if data.get("featured", False) else 0
    on_sale = 1 if data.get("onSale", False) else 0

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO products (name, price, image, category, stock, description, featured, onSale)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (name, price, image, category, stock, description, featured, on_sale))
    conn.commit()
    new_id = cursor.lastrowid
    cursor.execute("SELECT * FROM products WHERE id = ?", (new_id,))
    row = cursor.fetchone()
    conn.close()
    return jsonify(row_to_dict(row)), 201


@app.route("/api/products/<int:product_id>", methods=["PUT"])
@jwt_required()
def update_product(product_id):
    err = require_role("admin")
    if err:
        return err
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    existing = cursor.fetchone()
    if existing is None:
        conn.close()
        return jsonify({"error": "Product not found", "id": product_id}), 404

    data = request.get_json()
    if not data:
        conn.close()
        return jsonify({"error": "Request body must be JSON"}), 400

    existing_dict = dict(existing)
    name = data.get("name", existing_dict["name"])
    price = data.get("price", existing_dict["price"])
    image = data.get("image", existing_dict["image"])
    category = data.get("category", existing_dict["category"])
    stock = data.get("stock", existing_dict["stock"])
    description = data.get("description", existing_dict["description"])
    featured = (1 if data["featured"] else 0) if "featured" in data else existing_dict["featured"]
    on_sale = (1 if data["onSale"] else 0) if "onSale" in data else existing_dict["onSale"]

    cursor.execute("""
        UPDATE products
        SET name=?, price=?, image=?, category=?, stock=?, description=?, featured=?, onSale=?
        WHERE id=?
    """, (name, price, image, category, stock, description, featured, on_sale, product_id))
    conn.commit()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = cursor.fetchone()
    conn.close()
    return jsonify(row_to_dict(row))


@app.route("/api/products/<int:product_id>/stock", methods=["PUT"])
@jwt_required()
def update_stock(product_id):
    """Admin restock: update only the stock for a single product."""
    err = require_role("admin")
    if err:
        return err
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    existing = cursor.fetchone()
    if existing is None:
        conn.close()
        return jsonify({"error": "Product not found", "id": product_id}), 404

    data = request.get_json()
    if not data or "stock" not in data:
        conn.close()
        return jsonify({"error": "Request body must include 'stock'"}), 400

    new_stock = data["stock"]
    if not isinstance(new_stock, (int, float)) or isinstance(new_stock, bool):
        conn.close()
        return jsonify({"error": "Field 'stock' must be an integer"}), 400
    if isinstance(new_stock, float) and not new_stock.is_integer():
        conn.close()
        return jsonify({"error": "Field 'stock' must be a whole number (no decimals)"}), 400
    new_stock = int(new_stock)
    if new_stock < 0:
        conn.close()
        return jsonify({"error": "Field 'stock' must be >= 0"}), 400

    cursor.execute("UPDATE products SET stock = ? WHERE id = ?", (new_stock, product_id))
    conn.commit()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    row = cursor.fetchone()
    conn.close()
    return jsonify(row_to_dict(row)), 200


@app.route("/api/products/<int:product_id>", methods=["DELETE"])
@jwt_required()
def delete_product(product_id):
    err = require_role("admin")
    if err:
        return err
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM products WHERE id = ?", (product_id,))
    if cursor.fetchone() is None:
        conn.close()
        return jsonify({"error": "Product not found", "id": product_id}), 404
    cursor.execute("DELETE FROM products WHERE id = ?", (product_id,))
    conn.commit()
    conn.close()
    return "", 204


# ── Routes: POS (admin or cashier) ────────────────────────────────────────────

@app.route("/api/pos/sale", methods=["POST"])
@jwt_required()
def complete_sale():
    """Complete a POS sale: deduct stock for each item sold.

    Request body (JSON):
        {
            "items": [
                { "product_id": <int>, "quantity": <int> },
                ...
            ]
        }

    Rules:
        - Requires JWT with role 'admin' or 'cashier'.
        - Each item must have product_id (int) and quantity (int >= 1).
        - Returns 404 if any product is not found.
        - Returns 400 if any quantity would put stock below zero.
        - On success: commits all stock reductions and returns a receipt.
    """
    err = require_role("admin", "cashier")
    if err:
        return err

    data = request.get_json()
    if not data or "items" not in data:
        return jsonify({"error": "Request body must include 'items' list"}), 400

    items = data["items"]
    if not isinstance(items, list) or len(items) == 0:
        return jsonify({"error": "'items' must be a non-empty list"}), 400

    conn = get_db()
    cursor = conn.cursor()

    # ── Validate all items before touching the DB ─────────────────────────────
    validated = []
    for item in items:
        pid = item.get("product_id")
        qty = item.get("quantity")

        if not isinstance(pid, int) or isinstance(pid, bool):
            conn.close()
            return jsonify({"error": "Each item must have an integer 'product_id'"}), 400
        if not isinstance(qty, int) or isinstance(qty, bool) or qty < 1:
            conn.close()
            return jsonify({"error": "Each item must have 'quantity' >= 1"}), 400

        cursor.execute("SELECT * FROM products WHERE id = ?", (pid,))
        row = cursor.fetchone()
        if row is None:
            conn.close()
            return jsonify({"error": f"Product {pid} not found"}), 404

        product = row_to_dict(row)
        if product["stock"] < qty:
            conn.close()
            return jsonify({
                "error": f"Not enough stock for '{product['name']}' "
                         f"(available: {product['stock']}, requested: {qty})"
            }), 400

        validated.append({"product": product, "quantity": qty})

    # ── Commit all stock reductions ───────────────────────────────────────────
    sale_items = []
    for v in validated:
        p = v["product"]
        qty = v["quantity"]
        new_stock = p["stock"] - qty
        cursor.execute(
            "UPDATE products SET stock = ? WHERE id = ?",
            (new_stock, p["id"])
        )
        sale_items.append({
            "product_id":   p["id"],
            "name":         p["name"],
            "price":        p["price"],
            "quantity":     qty,
            "line_total":   round(p["price"] * qty, 2),
            "stock_after":  new_stock,
        })

    conn.commit()
    conn.close()

    grand_total = round(sum(i["line_total"] for i in sale_items), 2)
    return jsonify({
        "message":     "Sale completed",
        "items":       sale_items,
        "grand_total": grand_total,
    }), 200


# ── Order helper ──────────────────────────────────────────────────────────────

def _fetch_order(cursor, order_id):
    """Return a dict for one order with its items nested, or None if not found."""
    cursor.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
    row = cursor.fetchone()
    if row is None:
        return None
    order = dict(row)
    cursor.execute(
        "SELECT * FROM order_items WHERE order_id = ?", (order_id,)
    )
    order["items"] = [dict(r) for r in cursor.fetchall()]
    return order


# ── Routes: orders (customer) ─────────────────────────────────────────────────

@app.route("/api/orders", methods=["POST"])
@jwt_required()
def create_order():
    """Place an order from the customer's cart.

    Request body (JSON):
        {
            "items": [
                { "product_id": <int>, "name": <str>, "price": <float>, "quantity": <int> },
                ...
            ]
        }

    Notes:
        - Does NOT reduce product stock (stock is reduced at the POS by staff).
        - Saves a snapshot of name and price so the order history is accurate
          even if the product is later edited or deleted.
        - Returns the saved order with its items.
    """
    user_id = get_jwt_identity()   # string from JWT; store as int in DB
    data = request.get_json()
    if not data or "items" not in data:
        return jsonify({"error": "Request body must include 'items' list"}), 400

    items = data["items"]
    if not isinstance(items, list) or len(items) == 0:
        return jsonify({"error": "'items' must be a non-empty list"}), 400

    # Validate each item
    for item in items:
        if not isinstance(item.get("product_id"), int):
            return jsonify({"error": "Each item must have an integer 'product_id'"}), 400
        if not item.get("name"):
            return jsonify({"error": "Each item must have a 'name'"}), 400
        try:
            price = float(item["price"])
            if price < 0:
                raise ValueError()
        except (KeyError, TypeError, ValueError):
            return jsonify({"error": "Each item must have a non-negative 'price'"}), 400
        qty = item.get("quantity")
        if not isinstance(qty, int) or isinstance(qty, bool) or qty < 1:
            return jsonify({"error": "Each item must have 'quantity' >= 1"}), 400

    total = round(sum(float(i["price"]) * int(i["quantity"]) for i in items), 2)

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute(
        "INSERT INTO orders (user_id, status, total) VALUES (?, 'pending', ?)",
        (int(user_id), total),
    )
    order_id = cursor.lastrowid

    for item in items:
        cursor.execute(
            "INSERT INTO order_items (order_id, product_id, name, price, quantity) "
            "VALUES (?, ?, ?, ?, ?)",
            (order_id, item["product_id"], item["name"],
             float(item["price"]), int(item["quantity"])),
        )

    conn.commit()
    order = _fetch_order(cursor, order_id)
    conn.close()
    return jsonify(order), 201


@app.route("/api/orders/my", methods=["GET"])
@jwt_required()
def get_my_orders():
    """Return the current user's orders (newest first) with items nested."""
    user_id = get_jwt_identity()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT id FROM orders WHERE user_id = ? ORDER BY id DESC",
        (int(user_id),),
    )
    ids = [row["id"] for row in cursor.fetchall()]
    orders = [_fetch_order(cursor, oid) for oid in ids]
    conn.close()
    return jsonify(orders)


# ── Routes: orders (admin) ────────────────────────────────────────────────────

@app.route("/api/orders", methods=["GET"])
@jwt_required()
def get_all_orders():
    """Return all orders (newest first) with items and user email. Admin only."""
    err = require_role("admin")
    if err:
        return err

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM orders ORDER BY id DESC")
    ids = [row["id"] for row in cursor.fetchall()]

    orders = []
    for oid in ids:
        order = _fetch_order(cursor, oid)
        # Attach the user's email for the admin table
        cursor.execute(
            "SELECT email, name FROM users WHERE id = ?", (order["user_id"],)
        )
        user_row = cursor.fetchone()
        order["user_email"] = user_row["email"] if user_row else "unknown"
        order["user_name"]  = user_row["name"]  if user_row else "unknown"
        orders.append(order)

    conn.close()
    return jsonify(orders)


@app.route("/api/orders/<int:order_id>", methods=["PUT"])
@jwt_required()
def update_order(order_id):
    """Admin: replace the items of a pending order and recompute its total.

    Request body (JSON):
        {
            "items": [
                { "product_id": <int>, "name": <str>, "price": <float>, "quantity": <int> },
                ...
            ]
        }

    Rules:
        - Order must exist and have status == 'pending'.
        - Replaces all existing order_items rows for this order.
        - Recomputes and updates the total.
    """
    err = require_role("admin")
    if err:
        return err

    conn = get_db()
    cursor = conn.cursor()
    order = _fetch_order(cursor, order_id)
    if order is None:
        conn.close()
        return jsonify({"error": f"Order {order_id} not found"}), 404
    if order["status"] != "pending":
        conn.close()
        return jsonify({"error": "Only pending orders can be modified"}), 400

    data = request.get_json()
    if not data or "items" not in data:
        conn.close()
        return jsonify({"error": "Request body must include 'items' list"}), 400

    items = data["items"]
    if not isinstance(items, list) or len(items) == 0:
        conn.close()
        return jsonify({"error": "'items' must be a non-empty list"}), 400

    for item in items:
        if not isinstance(item.get("product_id"), int):
            conn.close()
            return jsonify({"error": "Each item must have an integer 'product_id'"}), 400
        if not item.get("name"):
            conn.close()
            return jsonify({"error": "Each item must have a 'name'"}), 400
        try:
            price = float(item["price"])
            if price < 0:
                raise ValueError()
        except (KeyError, TypeError, ValueError):
            conn.close()
            return jsonify({"error": "Each item must have a non-negative 'price'"}), 400
        qty = item.get("quantity")
        if not isinstance(qty, int) or isinstance(qty, bool) or qty < 1:
            conn.close()
            return jsonify({"error": "Each item must have 'quantity' >= 1"}), 400

    new_total = round(sum(float(i["price"]) * int(i["quantity"]) for i in items), 2)

    cursor.execute("DELETE FROM order_items WHERE order_id = ?", (order_id,))
    for item in items:
        cursor.execute(
            "INSERT INTO order_items (order_id, product_id, name, price, quantity) "
            "VALUES (?, ?, ?, ?, ?)",
            (order_id, item["product_id"], item["name"],
             float(item["price"]), int(item["quantity"])),
        )
    cursor.execute(
        "UPDATE orders SET total = ? WHERE id = ?", (new_total, order_id)
    )
    conn.commit()
    updated = _fetch_order(cursor, order_id)
    conn.close()
    return jsonify(updated)


@app.route("/api/orders/<int:order_id>/refund", methods=["POST"])
@jwt_required()
def refund_order(order_id):
    """Admin: mark an order as 'refunded'."""
    err = require_role("admin")
    if err:
        return err

    conn = get_db()
    cursor = conn.cursor()
    order = _fetch_order(cursor, order_id)
    if order is None:
        conn.close()
        return jsonify({"error": f"Order {order_id} not found"}), 404
    if order["status"] == "refunded":
        conn.close()
        return jsonify({"error": "Order is already refunded"}), 400

    cursor.execute("UPDATE orders SET status = 'refunded' WHERE id = ?", (order_id,))
    conn.commit()
    updated = _fetch_order(cursor, order_id)
    conn.close()
    return jsonify(updated)


@app.route("/api/orders/<int:order_id>/fulfill", methods=["POST"])
@jwt_required()
def fulfill_order(order_id):
    """Admin: mark an order as 'fulfilled'."""
    err = require_role("admin")
    if err:
        return err

    conn = get_db()
    cursor = conn.cursor()
    order = _fetch_order(cursor, order_id)
    if order is None:
        conn.close()
        return jsonify({"error": f"Order {order_id} not found"}), 404
    if order["status"] == "fulfilled":
        conn.close()
        return jsonify({"error": "Order is already fulfilled"}), 400
    if order["status"] == "refunded":
        conn.close()
        return jsonify({"error": "Refunded orders cannot be fulfilled"}), 400

    cursor.execute("UPDATE orders SET status = 'fulfilled' WHERE id = ?", (order_id,))
    conn.commit()
    updated = _fetch_order(cursor, order_id)
    conn.close()
    return jsonify(updated)


# ── Startup ───────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    ensure_users_table()
    ensure_orders_tables()
    # PORT: default 5001 locally; hosting platforms (Railway, Render) set PORT automatically.
    # FLASK_DEBUG: set to 1 in your local .env only – NEVER enable debug in production.
    PORT = int(os.environ.get("PORT", 5001))
    print(f"Starting Flask server on http://localhost:{PORT}  (debug={FLASK_DEBUG})")
    print("Endpoints:")
    print("  GET    /api/health")
    print("  GET    /api/products  (optional ?category=)")
    print("  GET    /api/products/<id>")
    print("  POST   /api/products            [admin JWT]")
    print("  PUT    /api/products/<id>       [admin JWT]")
    print("  PUT    /api/products/<id>/stock [admin JWT]")
    print("  DELETE /api/products/<id>       [admin JWT]")
    print("  POST   /api/pos/sale            [admin/cashier JWT]")
    print("  POST   /api/orders              [JWT]")
    print("  GET    /api/orders/my           [JWT]")
    print("  GET    /api/orders              [admin JWT]")
    print("  PUT    /api/orders/<id>         [admin JWT]")
    print("  POST   /api/orders/<id>/refund  [admin JWT]")
    print("  POST   /api/orders/<id>/fulfill [admin JWT]")
    print("  POST   /api/auth/google_login")
    print("  GET    /api/auth/me             [JWT]")
    # NOTE: app.run() is for local development only.
    # In production, use gunicorn instead:  gunicorn app:app
    app.run(debug=FLASK_DEBUG, host="0.0.0.0", port=PORT)
