from datetime import date
from decimal import Decimal, InvalidOperation
from contextlib import contextmanager

from flask import Flask, jsonify, render_template, request
import sqlite3

from db import get_connection, initialize_database

initialize_database()
app = Flask(__name__, template_folder="../../templates/uc16", static_folder="../../static/uc16", static_url_path="/static")
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024


@contextmanager
def database():
    """Close connection and cursor even when an error occurs."""
    connection = get_connection()
    try:
        cursor = connection.cursor()
        try:
            yield connection, cursor
        finally:
            cursor.close()
    finally:
        connection.close()


@app.errorhandler(sqlite3.Error)
def database_error(error):
    print("ACTUAL DATABASE ERROR:", error, flush=True)
    app.logger.exception("Database operation failed")
    return jsonify(message="Database operation failed. Check the terminal."), 500


@app.route("/")
def home():
    return render_template("invoice.html")


@app.get("/api/customers")
def get_customers():
    with database() as (_, cursor):
        cursor.execute("""
            SELECT customer_id AS id, customer_name AS name, status
            FROM customers ORDER BY customer_id
        """)
        return jsonify([dict(row) for row in cursor.fetchall()])


def validate_invoice(data):
    """Validate the request and calculate money on the server, not the browser."""
    if not isinstance(data, dict):
        raise ValueError("Invalid invoice data.")
    customer_id = data.get("customerId")
    if not isinstance(customer_id, str) or not 1 <= len(customer_id) <= 10:
        raise ValueError("Select a valid customer.")
    try:
        invoice_date = date.fromisoformat(data["invoiceDate"])
        start = date.fromisoformat(data["startDate"])
        end = date.fromisoformat(data["endDate"])
    except (KeyError, TypeError, ValueError):
        raise ValueError("Enter valid invoice and billing dates.")
    if start > end:
        raise ValueError("Billing start date must not exceed end date.")

    items = data.get("items")
    if not isinstance(items, list) or not 1 <= len(items) <= 100:
        raise ValueError("Add between 1 and 100 line items.")
    validated = []
    total = Decimal("0.00")
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Invalid line item.")
        name = item.get("itemName")
        quantity = item.get("quantity")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 150:
            raise ValueError("Enter an item name (1–150 characters).")
        if type(quantity) is not int or not 1 <= quantity <= 1000000:
            raise ValueError("Quantity must be a whole number from 1 to 1,000,000.")
        try:
            price = Decimal(str(item.get("price")))
            if (not price.is_finite() or price <= 0 or price > Decimal("99999999.99")
                    or price != price.quantize(Decimal("0.01"))):
                raise ValueError("Price must be positive with at most two decimal places.")
            price = price.quantize(Decimal("0.01"))
        except InvalidOperation:
            raise ValueError("Enter a valid unit price.")
        amount = price * quantity
        total += amount
        if total > Decimal("9999999999.99"):
            raise ValueError("Invoice total exceeds supported limit.")
        validated.append((name.strip(), quantity, price, amount))
    return customer_id, invoice_date, start, end, validated, total


@app.post("/api/invoices")
def create_invoice():
    try:
        customer_id, invoice_date, start, end, items, total = validate_invoice(
            request.get_json(silent=True)
        )
    except ValueError as error:
        return jsonify(message=str(error)), 400

    with database() as (connection, cursor):
        try:
            cursor.execute("BEGIN IMMEDIATE")  # one invoice save at a time
            cursor.execute("""
                SELECT customer_name, status FROM customers
                WHERE customer_id = ?
            """, (customer_id,))
            customer = cursor.fetchone()
            if not customer or customer["status"] != "Active":
                connection.rollback()
                return jsonify(message="Please select an active customer."), 400

            cursor.execute("""
                INSERT INTO invoices
                    (customer_id, customer_name, invoice_date, start_date, end_date, total_amount)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (customer_id, customer["customer_name"], invoice_date.isoformat(),
                  start.isoformat(), end.isoformat(), int(total * 100)))
            invoice_id = cursor.lastrowid
           
            invoice_number = f"INV{invoice_id:03d}"
            cursor.execute("""
                UPDATE invoices SET invoice_number = ? WHERE invoice_id = ?
            """, (invoice_number, invoice_id))

            cursor.executemany("""
                INSERT INTO invoice_items (invoice_id, item_name, quantity, price, amount)
                VALUES (?, ?, ?, ?, ?)
            """, [(invoice_id, name, quantity, int(price * 100), int(amount * 100))
                  for name, quantity, price, amount in items])
            
            connection.commit()
        except Exception:
            connection.rollback()
            raise
    return jsonify(invoiceNumber=invoice_number,
                   message=f"{invoice_number} generated and saved successfully!"), 201


def invoice_json(row):
    return {
        "invoiceNumber": row["invoice_number"],
        "invoiceDate": row["invoice_date"],
        "customerId": row["customer_id"],
        "customerName": row["customer_name"],
        "startDate": row["start_date"],
        "endDate": row["end_date"],
        "totalAmount": row["total_amount"] / 100
    }


@app.get("/api/invoices")
def get_invoices():
    with database() as (_, cursor):
        cursor.execute("SELECT * FROM invoices ORDER BY invoice_id DESC")
        return jsonify([invoice_json(row) for row in cursor.fetchall()])


@app.get("/api/invoices/<invoice_number>")
def get_invoice(invoice_number):
    with database() as (_, cursor):
        cursor.execute("SELECT * FROM invoices WHERE invoice_number = ?", (invoice_number,))
        row = cursor.fetchone()
        if row is None:
            return jsonify(message="Invoice not found."), 404
        invoice = invoice_json(row)
        cursor.execute("""
            SELECT item_name, quantity, price, amount FROM invoice_items
            WHERE invoice_id = ? ORDER BY item_id
        """, (row["invoice_id"],))
        invoice["items"] = [
            {"itemName": item["item_name"], "quantity": item["quantity"],
             "price": item["price"] / 100, "amount": item["amount"] / 100}
            for item in cursor.fetchall()
        ]
        return jsonify(invoice)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
