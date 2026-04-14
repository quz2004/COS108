# app.py – Section 6 Backend (Full CRUD Flask API + SQLite)
#
# HOW TO RUN:
#   pip install flask flask-cors
#   python init_db.py           (create the database)
#   python seed_products.py     (insert sample products)
#   python app.py               (start the server on port 5000)
#
# ENDPOINTS:
#   GET    /api/health          → {"status": "ok"}
#   GET    /api/products        → all products (with optional ?category= filter)
#   GET    /api/products/<id>   → single product or 404
#   POST   /api/products        → create a new product (JSON body)
#   PUT    /api/products/<id>   → update an existing product
#   DELETE /api/products/<id>   → delete a product

import sqlite3
import os
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173"])

DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.db")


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


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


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


if __name__ == "__main__":
    print("Starting Flask server on http://localhost:5001")
    print("Endpoints:")
    print("  GET  /api/health")
    print("  GET  /api/products  (optional ?category=)")
    print("  GET  /api/products/<id>")
    print("  POST /api/products")
    print("  PUT  /api/products/<id>")
    print("  DELETE /api/products/<id>")
    app.run(debug=True, host="0.0.0.0", port=5001)
