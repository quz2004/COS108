# migrate_orders.py – create the orders and order_items tables
#
# Run this once after migrate_users.py:
#   python migrate_orders.py
#
# Tables created:
#   orders      – one row per customer order
#   order_items – one row per line item within an order
#
# orders columns:
#   id         – INTEGER PRIMARY KEY AUTOINCREMENT
#   user_id    – INTEGER  (FK → users.id)
#   status     – TEXT     'pending' | 'fulfilled' | 'refunded'
#   total      – REAL     grand total in dollars
#   created_at – TEXT     ISO-8601 timestamp (UTC), set at INSERT time
#
# order_items columns:
#   id         – INTEGER PRIMARY KEY AUTOINCREMENT
#   order_id   – INTEGER  (FK → orders.id)
#   product_id – INTEGER  (snapshot of product at time of order)
#   name       – TEXT     snapshot of product name
#   price      – REAL     snapshot of unit price
#   quantity   – INTEGER

import sqlite3
import os

DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.db")


def migrate():
    conn = sqlite3.connect(DB_FILE)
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
    print("orders and order_items tables created (or already exist).")


if __name__ == "__main__":
    migrate()
