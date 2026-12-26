"""Unified Billing System. Run:  python app.py"""
import importlib.util, os, sys
from flask import Flask, redirect, request, send_from_directory
from werkzeug.middleware.dispatcher import DispatcherMiddleware
from werkzeug.serving import run_simple

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ROOT, "backend"))
from menu import add_menu, clean_header

main = Flask(__name__, static_folder=None)

@main.route("/")
def home():
    return redirect("/index.html")

@main.route("/<path:path>")
def page(path):
    folder = "templates" if path.endswith(".html") else "static"
    return send_from_directory(os.path.join(ROOT, folder), path)

@main.after_request
def menu(response):
    if request.path in ("/index.html", "/forgot_password.html", "/logout_success.html"):
        if response.status_code == 200:
            response.direct_passthrough = False
            response.set_data(clean_header(response.get_data(as_text=True)))
        return response
    return add_menu(response)

def load(name):
    """Loads one use case's own backend from backend/<name>/."""
    folder = os.path.join(ROOT, "backend", name)
    sys.modules.pop("db", None)          # each use case has its own db.py
    sys.path.insert(0, folder)
    spec = importlib.util.spec_from_file_location(name + "_app", os.path.join(folder, "app.py"))
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module      # so Flask finds the right templates
    spec.loader.exec_module(module)
    sys.path.remove(folder)
    module.app.after_request(add_menu)
    return module.app

application = DispatcherMiddleware(main, {"/" + n: load(n) for n in ("uc16", "uc17", "uc20", "uc21", "uc22")})

if __name__ == "__main__":
    print("Open http://127.0.0.1:5000")
    run_simple("127.0.0.1", 5000, application, threaded=True)
