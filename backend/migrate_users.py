#!/usr/bin/env python3
"""migrate_users.py – create the users table in products.db.

Run once before starting the app4-auth backend:
    python migrate_users.py

The users table stores Google accounts that have signed in:
    id         – auto-increment primary key
    google_sub – unique Google user ID (the "sub" claim in the ID token)
    email      – Google account email
    name       – display name from Google
    role       – 'admin', 'cashier', or 'customer'
"""
import sqlite3
import os

DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "products.db")


def migrate():
    conn = sqlite3.connect(DB_FILE)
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
    print("users table ready in", DB_FILE)


if __name__ == "__main__":
    migrate()
