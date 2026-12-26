import os
import sqlite3

# The database is one file in the project folder: no server and no password.
# Money is stored as whole paise so that balances stay exact.
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ubs.db")


def get_db_connection():
    connection = sqlite3.connect(DB_FILE, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    connection = get_db_connection()
    connection.executescript("""
        CREATE TABLE IF NOT EXISTS invoices (
            invoice_no TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            total_amount INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS payments (
            payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_no TEXT NOT NULL REFERENCES invoices(invoice_no),
            customer_name TEXT NOT NULL,
            amount INTEGER NOT NULL CHECK (amount > 0),
            payment_date TEXT NOT NULL,
            payment_mode TEXT NOT NULL
                CHECK (payment_mode IN ('Cash', 'UPI', 'Card', 'Bank Transfer')),
            transaction_ref TEXT,
            notes TEXT,
            status TEXT DEFAULT 'Successful',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        INSERT OR IGNORE INTO invoices VALUES
            ('INV-001', 'Vishnu', 500000),
            ('INV-002', 'Varun Kumar', 750000),
            ('INV-003', 'Srikar Vamsi', 300000);
    """)
    connection.commit()
    connection.close()
