"""Credit history and buying extra credits."""
from flask import Blueprint, abort, jsonify, request

from database import db, query
from routes.helpers import current_user_id, login_required

bp = Blueprint("credits", __name__)


@bp.get("/api/credits")
@login_required
def history():
    return jsonify(
        query(
            """SELECT t.id, t.amount, t.reason, t.created_at::date::text AS date, s.status
               FROM credit_transactions t LEFT JOIN sessions s ON s.id = t.session_id
               WHERE t.user_id = %s ORDER BY t.created_at DESC, t.id DESC""",
            (current_user_id(),),
        )
    )


@bp.post("/api/credits/buy")
@login_required
def buy():
    """Demo purchase: no payment provider is connected, credits are simply added."""
    hours = int(request.json.get("hours", 0))
    if not 1 <= hours <= 20:
        abort(400, "Choose between 1 and 20 hours")
    with db() as cur:
        cur.execute(
            "INSERT INTO credit_transactions (user_id, amount, reason) VALUES (%s, %s, 'Purchased credits')",
            (current_user_id(), hours),
        )
        cur.execute("UPDATE users SET credits = credits + %s WHERE id = %s", (hours, current_user_id()))
    return jsonify(ok=True)
