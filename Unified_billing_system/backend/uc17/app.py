from flask import Flask, render_template

app = Flask(__name__, template_folder="../../templates/uc17", static_folder="../../static/uc17", static_url_path="/static")


# Home page
@app.route("/")
def home():

    return render_template("invoice_generation.html")


if __name__ == "__main__":

    app.run()