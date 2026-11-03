"""Find other students by name or skill."""
from flask import Blueprint, jsonify, request

from database import query
from routes.helpers import current_user_id, login_required

bp = Blueprint("explore", __name__)


@bp.get("/api/profiles")
@login_required
def profiles():
    like = "%" + request.args.get("q", "").strip() + "%"
    users = query(
        """SELECT u.id, u.first_name, u.last_name, u.email, u.phone FROM users u
           WHERE u.id <> %s AND (
                u.first_name || ' ' || u.last_name ILIKE %s
                OR EXISTS (SELECT 1 FROM user_skills us JOIN skills s ON s.id = us.skill_id
                           WHERE us.user_id = u.id AND s.name ILIKE %s))
           ORDER BY u.first_name""",
        (current_user_id(), like, like),
    )
    # Each skill with its consolidated rating (average of all feedback for that skill)
    skills = query(
        """SELECT us.user_id, s.name, us.kind,
                  ROUND(AVG(f.rating)::numeric, 1)::float AS rating, COUNT(f.id) AS reviews
           FROM user_skills us
           JOIN skills s ON s.id = us.skill_id
           LEFT JOIN feedback f ON f.to_user = us.user_id AND f.skill_id = us.skill_id AND us.kind = 'teach'
           GROUP BY us.user_id, s.name, us.kind ORDER BY s.name"""
    )
    for user in users:
        mine = [s for s in skills if s["user_id"] == user["id"]]
        user["teach"] = [s for s in mine if s["kind"] == "teach"]
        user["learn"] = [s for s in mine if s["kind"] == "learn"]

    popular = query(
        """SELECT s.name FROM user_skills us JOIN skills s ON s.id = us.skill_id
           WHERE us.kind = 'teach' GROUP BY s.name ORDER BY COUNT(*) DESC, s.name LIMIT 5"""
    )
    return jsonify(profiles=users, popular=[p["name"] for p in popular])
