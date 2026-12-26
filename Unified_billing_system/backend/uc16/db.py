import os
import sqlite3

# One database file in the project folder: no server and no password.
# Money is stored as whole paise so that totals stay exact.
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "invoices.db")


def get_connection():
    connection = sqlite3.connect(DB_FILE, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database():
    connection = get_connection()
    connection.executescript("""
        CREATE TABLE IF NOT EXISTS customers (
            customer_id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Active'
        );
        CREATE TABLE IF NOT EXISTS invoices (
            invoice_id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_number TEXT UNIQUE,
            customer_id TEXT NOT NULL REFERENCES customers(customer_id),
            customer_name TEXT NOT NULL,
            invoice_date TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            total_amount INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS invoice_items (
            item_id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_id INTEGER NOT NULL REFERENCES invoices(invoice_id),
            item_name TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            price INTEGER NOT NULL,
            amount INTEGER NOT NULL
        );
        INSERT OR IGNORE INTO customers VALUES
            ('CUST001', 'Vishnu', 'Active'),
            ('CUST002', 'Varun Kumar', 'Active'),
            ('CUST003', 'Srikar Vamsi', 'Inactive');
    """)
    connection.commit()
    connection.close()
