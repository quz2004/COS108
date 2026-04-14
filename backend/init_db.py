# init_db.py – Create the products database and table

import sqlite3
import os

DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.db")


def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL,
            price       REAL    NOT NULL,
            image       TEXT,
            category    TEXT,
            stock       INTEGER NOT NULL DEFAULT 0,
            description TEXT,
            featured    INTEGER NOT NULL DEFAULT 0,
            onSale      INTEGER NOT NULL DEFAULT 0
        )
    """)
    conn.commit()
    conn.close()
    print(f"Database created: {DB_FILE}")


if __name__ == "__main__":
    init_db()
