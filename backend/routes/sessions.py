"""Sessions: request, acknowledge (credits move when both sides confirm), report issue, feedback."""
from flask import Blueprint, abort, jsonify, request

from database import complete_session, db, get_or_create_skill, query
from routes.helpers import current_user_id, login_required

bp = Blueprint("sessions", __name__)


def my_session(cur, session_id):
    """Fetch a session, making sure the logged-in user is part of it."""
    cur.execute("SELECT * FROM sessions WHERE id = %s FOR UPDATE", (session_id,))
    s = cur.fetchone()
    if not s or current_user_id() not in (s["teacher_id"], s["student_id"]):
        abort(404, "Session not found")
    return s


@bp.get("/api/sessions")
@login_required
def list_sessions():
    me = current_user_id()
    rows = query(
        """SELECT s.id, sk.name AS skill, s.session_date::text AS date, s.hours, s.status,
                  s.teacher_id, s.student_id, s.teacher_ack, s.student_ack,
                  t.first_name || ' ' || t.last_name AS teacher_name, t.email AS teacher_email, t.phone AS teacher_phone,
                  st.first_name || ' ' || st.last_name AS student_name, st.email AS student_email, st.phone AS student_phone,
                  EXISTS (SELECT 1 FROM feedback f WHERE f.session_id = s.id) AS rated
           FROM sessions s
           JOIN skills sk ON sk.id = s.skill_id
           JOIN users t ON t.id = s.teacher_id
           JOIN users st ON st.id = s.student_id
           WHERE s.teacher_id = %s OR s.student_id = %s
           ORDER BY s.session_date DESC, s.id DESC""",
        (me, me),
    )
    for s in rows:
        role = "teacher" if s["teacher_id"] == me else "student"
        other = "student" if role == "teacher" else "teacher"
        s["role"] = role
        s["my_ack"] = s[role + "_ack"]
        s["other_name"] = s[other + "_name"]
        s["other_email"] = s[other + "_email"]
        s["other_phone"] = s[other + "_phone"]
    return jsonify(rows)


@bp.post("/api/sessions")
@login_required
def request_session():
    data = request.json
    me = current_user_id()
    if data["teacher_id"] == me:
        abort(400, "You cannot book yourself")
    if query("SELECT credits FROM users WHERE id = %s", (me,), one=True)["credits"] < 1:
        abort(400, "You need at least 1 credit. Teach a session or buy credits first.")
    with db() as cur:
        cur.execute(
            "INSERT INTO sessions (teacher_id, student_id, skill_id, session_date) VALUES (%s, %s, %s, %s) RETURNING id",
            (data["teacher_id"], me, get_or_create_skill(cur, data["skill"]), data["date"]),
        )
        return jsonify(id=cur.fetchone()["id"])


@bp.post("/api/sessions/<int:session_id>/ack")
@login_required
def acknowledge(session_id):
    with db() as cur:
        s = my_session(cur, session_id)
        if s["status"] != "scheduled":
            abort(400, "This session is already closed")
        column = "teacher_ack" if s["teacher_id"] == current_user_id() else "student_ack"
        cur.execute(f"UPDATE sessions SET {column} = TRUE WHERE id = %s RETURNING teacher_ack, student_ack", (session_id,))
        acks = cur.fetchone()
        if acks["teacher_ack"] and acks["student_ack"]:
            complete_session(cur, session_id)
    return jsonify(ok=True)


@bp.post("/api/sessions/<int:session_id>/issue")
@login_required
def report_issue(session_id):
    with db() as cur:
        my_session(cur, session_id)
        cur.execute("UPDATE sessions SET status = 'issue' WHERE id = %s AND status = 'scheduled'", (session_id,))
    return jsonify(ok=True)


@bp.post("/api/sessions/<int:session_id>/feedback")
@login_required
def give_feedback(session_id):
    data = request.json
    rating = int(data.get("rating", 0))
    if not 1 <= rating <= 5:
        abort(400, "Rating must be between 1 and 5")
    with db() as cur:
        s = my_session(cur, session_id)
        if s["status"] != "completed" or s["student_id"] != current_user_id():
            abort(400, "Only the student can rate a completed session")
        cur.execute(
            "INSERT INTO feedback (session_id, from_user, to_user, skill_id, rating, tags) "
            "VALUES (%s, %s, %s, %s, %s, %s) ON CONFLICT (session_id) DO NOTHING",
            (session_id, s["student_id"], s["teacher_id"], s["skill_id"], rating, data.get("tags", [])),
        )
    return jsonify(ok=True)
