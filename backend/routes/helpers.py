"""Small helpers shared by the route files."""
from functools import wraps

from flask import abort, session

from database import query


def user_json(user_id):
    """The user plus their teach / learn skill names, ready to send to the browser."""
    user = query(
        "SELECT id, first_name, last_name, email, phone, is_admin, credits FROM users WHERE id = %s",
        (user_id,),
        one=True,
    )
    if not user:
        return None
    rows = query(
        "SELECT s.name, us.kind FROM user_skills us JOIN skills s ON s.id = us.skill_id "
        "WHERE us.user_id = %s ORDER BY s.name",
        (user_id,),
    )
    user["teach"] = [r["name"] for r in rows if r["kind"] == "teach"]
    user["learn"] = [r["name"] for r in rows if r["kind"] == "learn"]
    return user


def current_user_id():
    return session.get("user_id")


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not current_user_id():
            abort(401, "Please sign in")
        return view(*args, **kwargs)

    return wrapper


def admin_required(view):
    @wraps(view)
    @login_required
    def wrapper(*args, **kwargs):
        if not query("SELECT is_admin FROM users WHERE id = %s", (current_user_id(),), one=True)["is_admin"]:
            abort(403, "Admins only")
        return view(*args, **kwargs)

    return wrapper
