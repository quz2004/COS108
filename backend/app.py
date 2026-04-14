# app.py – Section 7 Part 3 Backend
#
# HOW TO RUN:
#   pip install flask flask-cors flask-jwt-extended google-auth
#   python init_db.py           (create products table)
#   python migrate_users.py     (create users table – run once)
#   python seed_products.py     (insert sample products)
#   python app.py               (start the server on port 5001)
#
# ENDPOINTS:
#   GET    /api/health                      → {"status": "ok"}
#   GET    /api/products                    → all products (optional ?category=)
#   GET    /api/products/<id>               → single product or 404
#   POST   /api/products                    → create product (JSON body)
#   PUT    /api/products/<id>               → update product (full update)
#   DELETE /api/products/<id>               → delete product
#
#   --- Section 7 Part 1 ---
#   PUT    /api/products/<id>/stock         → update stock only
#
#   --- Section 7 Part 3 (new) ---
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

# ── Configuration ─────────────────────────────────────────────────────────────

# Google OAuth client ID – same value you put in the React app.
# Students: set this in a .env file or export it before running.
GOOGLE_CLIENT_ID = os.environ.get(
    "GOOGLE_CLIENT_ID",
    "999787712167-lk2tvu324pjnbedmblto9i0bd15817hj.apps.googleusercontent.com"
)

# Email address that gets the "admin" role.  Every other user gets "customer".
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "")

# Secret key used to sign our JWTs – change this in production!
JWT_SECRET = os.environ.get("JWT_SECRET_KEY", "cos108-dev-secret-change-in-prod")

app = Flask(__name__)
app.config["JWT_SECRET_KEY"] = JWT_SECRET
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = False   # tokens don't expire (fine for class)

CORS(app, origins=["http://localhost:5173"])
jwt = JWTManager(app)

DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.db")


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


# ── Auth helpers ──────────────────────────────────────────────────────────────

def assign_role(email: str) -> str:
    """Return 'admin' if this email matches ADMIN_EMAIL, else 'customer'."""
    if ADMIN_EMAIL and email.lower() == ADMIN_EMAIL.lower():
        return "admin"
    return "customer"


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
        # Update name in case it changed on Google
        cursor.execute(
            "UPDATE users SET name = ? WHERE google_sub = ?", (name, google_sub)
        )
        conn.commit()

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


# ── Routes: products (write – public for now, protected in App 5) ─────────────

@app.route("/api/products", methods=["POST"])
def create_product():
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
def update_product(product_id):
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
def update_stock(product_id):
    """Admin restock: update only the stock for a single product."""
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
def delete_product(product_id):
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


# ── Startup ───────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    ensure_users_table()
    print("Starting Flask server on http://localhost:5001")
    print("Endpoints:")
    print("  GET    /api/health")
    print("  GET    /api/products  (optional ?category=)")
    print("  GET    /api/products/<id>")
    print("  POST   /api/products")
    print("  PUT    /api/products/<id>")
    print("  PUT    /api/products/<id>/stock")
    print("  DELETE /api/products/<id>")
    print("  POST   /api/auth/google_login   ← NEW: Google Sign-In")
    print("  GET    /api/auth/me             ← NEW: current user")
    app.run(debug=True, host="0.0.0.0", port=5001)
