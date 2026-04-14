# seed_products.py – Seed the database from productData.js

import sqlite3
import json
import re
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(SCRIPT_DIR, "products.db")
JS_FILE = os.path.join(SCRIPT_DIR, "productData.js")


def parse_product_data_js(filepath):
    with open(filepath, "r") as f:
        content = f.read()
    start = content.index("[")
    end = content.rindex("]") + 1
    array_text = content[start:end]
    # Quote unquoted JS property names (keys after { or , only, not inside strings)
    array_text = re.sub(
        r'(?<=[\{\,\[])\s*(\w+)\s*:',
        lambda m: ' "%s":' % m.group(1),
        array_text,
    )
    # Remove trailing commas before } or ]
    array_text = re.sub(r",\s*([}\]])", r"\1", array_text)
    return json.loads(array_text)


def seed_products():
    if not os.path.exists(JS_FILE):
        print(f"ERROR: {JS_FILE} not found.")
        return
    if not os.path.exists(DB_FILE):
        print(f"ERROR: {DB_FILE} not found. Run 'python init_db.py' first.")
        return

    products = parse_product_data_js(JS_FILE)
    print(f"Parsed {len(products)} products from {JS_FILE}")

    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM products")

    inserted = 0
    for p in products:
        cursor.execute("""
            INSERT INTO products (id, name, price, image, category, stock, description, featured, onSale)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            p["id"], p["name"], p["price"], p.get("image", ""),
            p.get("category", ""), p.get("stock", 0), p.get("description", ""),
            1 if p.get("featured", False) else 0,
            1 if p.get("onSale", False) else 0,
        ))
        inserted += 1

    conn.commit()
    conn.close()
    print(f"Inserted {inserted} products into {DB_FILE}")


if __name__ == "__main__":
    seed_products()
