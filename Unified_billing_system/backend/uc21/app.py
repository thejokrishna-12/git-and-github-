from flask import Flask, render_template, request, jsonify
import sqlite3

from datetime import date
from decimal import Decimal, InvalidOperation


app = Flask(__name__, template_folder="../../templates/uc21", static_folder="../../static/uc21", static_url_path="/static")

from db import get_db_connection, initialize_database

initialize_database()

@app.route("/")
def home():

    return render_template("payment.html")

@app.route("/api/invoices", methods=["GET"])
def get_invoices():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()

        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                i.invoice_no,
                i.customer_name,
                i.total_amount,
                COALESCE(SUM(
                    CASE
                        WHEN p.status = 'Successful'
                        THEN p.amount
                        ELSE 0
                    END
                ), 0) AS paid_amount

            FROM invoices i

            LEFT JOIN payments p
            ON i.invoice_no = p.invoice_no

            GROUP BY
                i.invoice_no,
                i.customer_name,
                i.total_amount

            ORDER BY i.invoice_no
        """)

        invoices = [dict(row) for row in cursor.fetchall()]

        for invoice in invoices:

            total = Decimal(invoice["total_amount"]) / 100

            paid = Decimal(invoice["paid_amount"]) / 100

            balance = max(Decimal("0.00"), total - paid)

            invoice["total_amount"] = float(total)

            invoice["paid_amount"] = float(paid)

            invoice["balance"] = float(balance)

        return jsonify(invoices), 200

    except sqlite3.Error:

        app.logger.exception("Invoice retrieval failed")

        return jsonify({
            "message": "Unable to retrieve invoices. Check MySQL connection and invoice table."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

@app.route("/api/payments", methods=["GET"])
def get_payments():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()

        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                payment_id,
                invoice_no,
                customer_name,
                amount,
                payment_date,
                payment_mode,
                transaction_ref,
                notes,
                status

            FROM payments

            ORDER BY payment_id DESC
        """)

        payments = [dict(row) for row in cursor.fetchall()]

        for payment in payments:

            payment["amount"] = payment["amount"] / 100

            payment["payment_date"] = str(
                payment["payment_date"]
            )

        return jsonify(payments), 200

    except sqlite3.Error:

        app.logger.exception("Payment retrieval failed")

        return jsonify({
            "message": "Unable to retrieve payments. Check the MySQL connection and payments table."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

@app.route("/api/payments", methods=["POST"])
def record_payment():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):

        return jsonify({
            "message": "Invalid payment information."
        }), 400

    invoice_no = data.get("invoiceNo")

    payment_mode = data.get("paymentMode")

    payment_date = data.get("paymentDate")

    transaction_ref = data.get("transactionRef", "")

    notes = data.get("notes", "")

    if not isinstance(invoice_no, str) or not invoice_no.strip():

        return jsonify({
            "message": "Please select an invoice."
        }), 400

    if not isinstance(transaction_ref, str):

        return jsonify({
            "message": "Invalid transaction reference."
        }), 400

    if not isinstance(notes, str):

        return jsonify({
            "message": "Invalid payment notes."
        }), 400

    transaction_ref = transaction_ref.strip()

    notes = notes.strip()

    if len(transaction_ref) > 100:

        return jsonify({
            "message": "Transaction reference is too long."
        }), 400

    if len(notes) > 300:

        return jsonify({
            "message": "Notes cannot exceed 300 characters."
        }), 400

    try:

        raw_amount = data.get("amount")

        if isinstance(raw_amount, bool) or raw_amount is None:

            raise ValueError

        amount = Decimal(str(raw_amount))

        if not amount.is_finite() or amount <= 0:

            raise ValueError

        if amount.as_tuple().exponent < -2:

            raise ValueError

        if amount > Decimal("99999999.99"):

            raise ValueError

    except (InvalidOperation, ValueError, TypeError):

        return jsonify({
            "message": "Enter a valid payment amount."
        }), 400
    
    allowed_modes = [
        "UPI",
        "Cash",
        "Card",
        "Bank Transfer"
    ]

    if payment_mode not in allowed_modes:

        return jsonify({
            "message": "Invalid payment mode."
        }), 400

    if payment_mode != "Cash" and not transaction_ref:

        return jsonify({
            "message": "Transaction reference is required."
        }), 400

    try:

        if not isinstance(payment_date, str):

            raise ValueError

        selected_date = date.fromisoformat(payment_date)

        if selected_date > date.today():

            raise ValueError

    except ValueError:

        return jsonify({
            "message": "Enter a valid payment date."
        }), 400

    connection = None
    cursor = None

    try:

        connection = get_db_connection()

        # Lock before reading the balance so two payments cannot both use it.

        cursor = connection.cursor()

        cursor.execute("BEGIN IMMEDIATE")

        cursor.execute("""
            SELECT
                invoice_no,
                customer_name,
                total_amount

            FROM invoices

            WHERE invoice_no = ?
        """, (invoice_no.strip(),))

        invoice = cursor.fetchone()

        if not invoice:

            connection.rollback()

            return jsonify({
                "message": "Invoice not found."
            }), 404

        cursor.execute("""
            SELECT
                COALESCE(SUM(amount), 0) AS paid_amount

            FROM payments

            WHERE invoice_no = ?

            AND status = 'Successful'
        """, (invoice_no.strip(),))

        result = cursor.fetchone()

        paid_amount = Decimal(result["paid_amount"]) / 100

        total_amount = Decimal(invoice["total_amount"]) / 100

        remaining_balance = total_amount - paid_amount

        if amount > remaining_balance:

            connection.rollback()

            return jsonify({
                "message": (
                    "Payment exceeds outstanding balance. "
                    f"Remaining balance: ₹{max(remaining_balance, Decimal('0'))}"
                )
            }), 400

        cursor.execute("""
            INSERT INTO payments
            (
                invoice_no,
                customer_name,
                amount,
                payment_date,
                payment_mode,
                transaction_ref,
                notes,
                status
            )

            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            invoice["invoice_no"],
            invoice["customer_name"],
            int(amount * 100),
            selected_date.isoformat(),
            payment_mode,
            transaction_ref or None,
            notes or None,
            "Successful"
        ))

        payment_id = cursor.lastrowid

        connection.commit()

        return jsonify({

            "message": "Payment recorded successfully!",

            "payment_id": payment_id

        }), 201

    except sqlite3.Error:

        if connection:

            connection.rollback()

        app.logger.exception("Payment recording failed")

        return jsonify({
            "message": "Unable to record payment. Please check the database."
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
