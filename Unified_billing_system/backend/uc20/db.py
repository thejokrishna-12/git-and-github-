import os
import sqlite3

# One database file in the project folder: no server and no password.
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "invoices.db")


def get_connection():
    connection = sqlite3.connect(DB_FILE)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    connection = get_connection()
    connection.executescript("""
        CREATE TABLE IF NOT EXISTS customers (
            customer_id TEXT PRIMARY KEY,
            customer_name TEXT NOT NULL,
            phone TEXT,
            email TEXT,
            address TEXT
        );
        CREATE TABLE IF NOT EXISTS invoices (
            invoice_id TEXT PRIMARY KEY,
            customer_id TEXT REFERENCES customers(customer_id),
            invoice_date TEXT,
            total NUMERIC,
            status TEXT
        );
        INSERT OR IGNORE INTO customers VALUES
            ('C001', 'Vishnu', '9876543210', 'vishnu@gmail.com', 'Hyderabad'),
            ('C002', 'Kavya', '9876501234', 'kavya@gmail.com', 'Bangalore'),
            ('C003', 'Rahul', '9876512345', 'rahul@gmail.com', 'Chennai');
        INSERT OR IGNORE INTO invoices VALUES
            ('INV004', 'C001', '2026-12-12', 2500, 'Cancelled'),
            ('INV005', 'C002', '2026-12-15', 3500, 'Paid'),
            ('INV006', 'C003', '2026-12-18', 1800, 'Pending');
    """)
    connection.commit()
    connection.close()
