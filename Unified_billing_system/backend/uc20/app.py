from flask import Flask, jsonify, render_template

from db import get_connection, initialize_database

initialize_database()
app = Flask(__name__, template_folder="../../templates/uc20", static_folder="../../static/uc20", static_url_path="/static")


def fetch_all(query):
    db = get_connection()
    try:
        return [dict(row) for row in db.execute(query)]
    finally:
        db.close()


@app.route("/")
def home():
    return render_template("invoice.html")


@app.route("/customers")
def customers():
    return jsonify(fetch_all("SELECT * FROM customers"))


@app.route("/invoices")
def invoices():
    return jsonify(fetch_all("""
        SELECT
            i.invoice_id,
            i.customer_id,
            c.customer_name,
            i.invoice_date,
            i.total,
            i.status
        FROM invoices i
        JOIN customers c
        ON i.customer_id = c.customer_id
        ORDER BY i.invoice_date DESC
    """))


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
