"""One server: serves the JSON API (/api/...) and the built React app (dist/).

    python app.py
"""
import os

from flask import Flask, jsonify, send_from_directory

import config
from routes.auth import bp as auth_bp
from routes.credits import bp as credits_bp
from routes.explore import bp as explore_bp
from routes.metrics import bp as metrics_bp
from routes.profile import bp as profile_bp
from routes.sessions import bp as sessions_bp

DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")

app = Flask(__name__, static_folder=DIST, static_url_path="")
app.secret_key = config.SECRET_KEY

for blueprint in (auth_bp, profile_bp, explore_bp, sessions_bp, credits_bp, metrics_bp):
    app.register_blueprint(blueprint)


@app.errorhandler(Exception)
def handle_error(error):
    """Send API errors back as JSON so the frontend can show the message."""
    code = getattr(error, "code", 500)
    if code == 500:
        app.logger.exception(error)
    return jsonify(error=getattr(error, "description", "Server error")), code


@app.get("/")
def index():
    return send_from_directory(DIST, "index.html")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=config.PORT, debug=True)
