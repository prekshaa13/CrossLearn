"""Profile creation / settings."""
from flask import Blueprint, abort, jsonify, request

from database import db, set_user_skills
from routes.helpers import current_user_id, login_required, user_json

bp = Blueprint("profile", __name__)


def clean_list(values):
    """Trim, drop empties and duplicates (case-insensitive)."""
    seen, result = set(), []
    for value in values or []:
        value = value.strip().title()
        if value and value.lower() not in seen:
            seen.add(value.lower())
            result.append(value)
    return result


@bp.put("/api/profile")
@login_required
def save_profile():
    data = request.json
    first = (data.get("first_name") or "").strip()
    if not first:
        abort(400, "First name is required")
    user_id = current_user_id()
    with db() as cur:
        cur.execute(
            "UPDATE users SET first_name = %s, last_name = %s, phone = %s WHERE id = %s",
            (first, (data.get("last_name") or "").strip(), (data.get("phone") or "").strip(), user_id),
        )
        set_user_skills(cur, user_id, clean_list(data.get("teach")), clean_list(data.get("learn")))
    return jsonify(user_json(user_id))
