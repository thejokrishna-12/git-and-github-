
import os
import secrets
import sqlite3
from decimal import Decimal, InvalidOperation

from flask import Flask, render_template, request, redirect, url_for, flash


app = Flask(__name__, template_folder="../../templates/uc22", static_folder="../../static/uc22", static_url_path="/static")
app.secret_key = secrets.token_hex(32)

# The database is a single file next to app.py: no server or password.
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "payments.db")


def get_connection():
    connection = sqlite3.connect(DB_FILE)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    connection = get_connection()
    try:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                invoice_id TEXT NOT NULL UNIQUE,
                customer_name TEXT NOT NULL,
                amount NUMERIC NOT NULL,
                status TEXT NOT NULL DEFAULT 'unpaid'
                    CHECK (status IN ('paid', 'unpaid')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        if connection.execute("SELECT COUNT(*) FROM invoices").fetchone()[0] == 0:
            connection.executemany(
                "INSERT INTO invoices (invoice_id, customer_name, amount, status) "
                "VALUES (?, ?, ?, ?)",
                [("INV001", "Ravi", 5000, "paid"), ("INV002", "Priya", 3000, "unpaid"),
                 ("INV003", "Ram", 4000, "paid"), ("INV004", "Vishnu", 3000, "unpaid")])
        connection.commit()
    finally:
        connection.close()


initialize_database()


# -----------------------------------------
# GET DASHBOARD DATA
# -----------------------------------------

def get_dashboard_data():

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                COUNT(*) AS invoice_count,

                COALESCE(SUM(amount), 0) AS total_amount,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'paid'
                            THEN amount ELSE 0
                        END
                    ), 0
                ) AS paid_amount,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'unpaid'
                            THEN amount ELSE 0
                        END
                    ), 0
                ) AS unpaid_amount

            FROM invoices
        """)

        summary = cursor.fetchone()

        cursor.execute("""
            SELECT
                id,
                invoice_id,
                customer_name,
                amount,
                status
            FROM invoices
            ORDER BY id DESC
        """)

        invoices = cursor.fetchall()

        return summary, invoices

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# -----------------------------------------
# PAYMENT MANAGEMENT PAGE
# -----------------------------------------

@app.route("/")
def payment_management():

    try:
        summary, invoices = get_dashboard_data()

        return render_template(
            "payment.management.html",
            summary=summary,
            invoices=invoices
        )

    except sqlite3.Error as error:
        app.logger.exception("Dashboard loading failed")

        return (
            "Database connection failed. "
            f"Details: {error}",
            500
        )


# -----------------------------------------
# ADD INVOICE
# -----------------------------------------

@app.route("/add-invoice", methods=["POST"])
def add_invoice():

    invoice_id = request.form.get(
        "invoice_id", ""
    ).strip().upper()

    customer_name = request.form.get(
        "customer_name", ""
    ).strip()

    amount_text = request.form.get(
        "amount", ""
    ).strip()

    status = request.form.get(
        "status", "unpaid"
    ).strip().lower()

    if not invoice_id or not customer_name or not amount_text:
        flash("Please fill in all invoice fields.", "error")
        return redirect(url_for("payment_management"))

    if len(invoice_id) > 30 or len(customer_name) > 120:
        flash("Invoice ID or customer name is too long.", "error")
        return redirect(url_for("payment_management"))

    if status not in ("paid", "unpaid"):
        flash("Invalid payment status.", "error")
        return redirect(url_for("payment_management"))

    try:
        amount = Decimal(amount_text)

        if not amount.is_finite() or amount < Decimal("0.01"):
            raise InvalidOperation

        if amount > Decimal("9999999999.99"):
            raise InvalidOperation

        if amount != amount.quantize(Decimal("0.01")):
            raise InvalidOperation

    except (InvalidOperation, ValueError):
        flash("Enter a valid amount greater than zero.", "error")
        return redirect(url_for("payment_management"))

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("""
            INSERT INTO invoices
            (invoice_id, customer_name, amount, status)
            VALUES (?, ?, ?, ?)
        """, (
            invoice_id,
            customer_name,
            str(amount),
            status
        ))

        connection.commit()

        flash("Invoice added successfully.", "success")

    except sqlite3.IntegrityError:
        flash("Invoice ID already exists.", "error")

    except sqlite3.Error:
        app.logger.exception("Add invoice failed")
        flash("Could not add invoice.", "error")

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()

    return redirect(url_for("payment_management"))


# -----------------------------------------
# UPDATE PAYMENT STATUS
# -----------------------------------------

@app.route("/update-status/<int:invoice_pk>", methods=["POST"])
def update_status(invoice_pk):

    status = request.form.get(
        "status", ""
    ).strip().lower()

    if status not in ("paid", "unpaid"):
        flash("Invalid payment status.", "error")
        return redirect(url_for("payment_management"))

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("""
            UPDATE invoices
            SET status = ?
            WHERE id = ?
        """, (status, invoice_pk))

        connection.commit()

        if cursor.rowcount:
            flash("Payment status updated successfully.", "success")
        else:
            flash("Invoice not found or status unchanged.", "error")

    except sqlite3.Error:
        app.logger.exception("Update status failed")
        flash("Could not update payment status.", "error")

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()

    return redirect(url_for("payment_management"))


# -----------------------------------------
# DELETE INVOICE
# -----------------------------------------

@app.route("/delete-invoice/<int:invoice_pk>", methods=["POST"])
def delete_invoice(invoice_pk):

    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute("""
            DELETE FROM invoices
            WHERE id = ?
        """, (invoice_pk,))

        connection.commit()

        if cursor.rowcount:
            flash("Invoice deleted successfully.", "success")
        else:
            flash("Invoice not found.", "error")

    except sqlite3.Error:
        app.logger.exception("Delete invoice failed")
        flash("Could not delete invoice.", "error")

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()

    return redirect(url_for("payment_management"))


# -----------------------------------------
# RUN FLASK APPLICATION
# -----------------------------------------

if __name__ == "__main__":
    print("Open http://127.0.0.1:5000")
    app.run(debug=False, host="127.0.0.1", port=5000)
