"""Admin-only usage metrics."""
from flask import Blueprint, jsonify

from database import query
from routes.helpers import admin_required

bp = Blueprint("metrics", __name__)


@bp.get("/api/metrics")
@admin_required
def metrics():
    totals = query(
        """SELECT (SELECT COUNT(*) FROM users) AS profiles,
                  (SELECT COALESCE(SUM(hours), 0) FROM sessions WHERE status = 'completed') AS hours,
                  (SELECT COUNT(*) FROM sessions) AS sessions,
                  (SELECT COUNT(*) FROM sessions WHERE status = 'completed') AS completed,
                  (SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0)::float FROM feedback) AS rating""",
        one=True,
    )
    return jsonify(
        totals=totals,
        skills=query(
            """SELECT s.name, COUNT(*) AS count FROM user_skills us JOIN skills s ON s.id = us.skill_id
               WHERE us.kind = 'teach' GROUP BY s.name ORDER BY count DESC, s.name LIMIT 8"""
        ),
        tags=query("SELECT tag AS name, COUNT(*) AS count FROM feedback, unnest(tags) tag GROUP BY tag ORDER BY count DESC"),
        transactions=query(
            """SELECT t.id, u.first_name || ' ' || u.last_name AS user_name, t.amount, t.reason, t.created_at::date::text AS date
               FROM credit_transactions t JOIN users u ON u.id = t.user_id ORDER BY t.created_at DESC, t.id DESC LIMIT 15"""
        ),
        profiles=query(
            """SELECT id, first_name || ' ' || last_name AS name, email, credits, is_admin, created_at::date::text AS joined
               FROM users ORDER BY id"""
        ),
    )
