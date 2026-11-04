"""Database setup and helpers.

Run from the command line:
    python database.py            create the database if needed, drop and recreate all tables, add dummy data
    python database.py --no-data  same, but leave the tables empty
"""
import sys
from contextlib import contextmanager
from datetime import date, timedelta
from urllib.parse import urlparse

import psycopg2
from psycopg2.extras import RealDictCursor

import config


# ---------- helpers used by the whole backend ----------

@contextmanager
def db():
    """Yield a cursor; commit on success, roll back on error."""
    conn = psycopg2.connect(config.DATABASE_URL)
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            yield cur
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def query(sql, params=(), one=False):
    """Run any SQL. Returns a list of dict rows (or one row / None when one=True)."""
    with db() as cur:
        cur.execute(sql, params)
        rows = cur.fetchall() if cur.description else []
    if one:
        return rows[0] if rows else None
    return rows


def get_or_create_skill(cur, name):
    name = name.strip().title()
    cur.execute(
        "INSERT INTO skills (name) VALUES (%s) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
        (name,),
    )
    return cur.fetchone()["id"]


def set_user_skills(cur, user_id, teach, learn):
    """Replace a user's skill lists. teach / learn are lists of skill names."""
    cur.execute("DELETE FROM user_skills WHERE user_id = %s", (user_id,))
    for kind, names in (("teach", teach), ("learn", learn)):
        for name in names:
            if name.strip():
                cur.execute(
                    "INSERT INTO user_skills (user_id, skill_id, kind) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
                    (user_id, get_or_create_skill(cur, name), kind),
                )


def create_user(email, first_name, last_name="", phone="", is_admin=False):
    """Create a user and give them the welcome credits. Returns the new user id."""
    with db() as cur:
        cur.execute(
            "INSERT INTO users (first_name, last_name, email, phone, is_admin, credits) "
            "VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
            (first_name, last_name, email.lower(), phone, is_admin, config.STARTING_CREDITS),
        )
        user_id = cur.fetchone()["id"]
        cur.execute(
            "INSERT INTO credit_transactions (user_id, amount, reason) VALUES (%s, %s, 'Welcome credit')",
            (user_id, config.STARTING_CREDITS),
        )
    return user_id


def complete_session(cur, session_id):
    """Mark a session completed: teacher earns the hours, student spends them."""
    cur.execute(
        "UPDATE sessions SET status = 'completed', teacher_ack = TRUE, student_ack = TRUE WHERE id = %s "
        "RETURNING teacher_id, student_id, hours, (SELECT name FROM skills WHERE id = skill_id) AS skill",
        (session_id,),
    )
    s = cur.fetchone()
    for user_id, amount, reason in (
        (s["teacher_id"], s["hours"], f"Taught {s['skill']}"),
        (s["student_id"], -s["hours"], f"Learned {s['skill']}"),
    ):
        cur.execute(
            "INSERT INTO credit_transactions (user_id, amount, reason, session_id) VALUES (%s, %s, %s, %s)",
            (user_id, amount, reason, session_id),
        )
        cur.execute("UPDATE users SET credits = credits + %s WHERE id = %s", (amount, user_id))


# ---------- schema ----------

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    first_name  TEXT NOT NULL,
    last_name   TEXT NOT NULL DEFAULT '',
    email       TEXT NOT NULL UNIQUE,
    phone       TEXT NOT NULL DEFAULT '',
    is_admin    BOOLEAN NOT NULL DEFAULT FALSE,
    credits     INT NOT NULL DEFAULT 0,
    created_at  TIMESTAMP NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS skills (
    id    SERIAL PRIMARY KEY,
    name  TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS user_skills (
    user_id   INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id  INT NOT NULL REFERENCES skills(id),
    kind      TEXT NOT NULL CHECK (kind IN ('teach', 'learn')),
    PRIMARY KEY (user_id, skill_id, kind)
);
CREATE TABLE IF NOT EXISTS sessions (
    id            SERIAL PRIMARY KEY,
    teacher_id    INT NOT NULL REFERENCES users(id),
    student_id    INT NOT NULL REFERENCES users(id),
    skill_id      INT NOT NULL REFERENCES skills(id),
    session_date  DATE NOT NULL,
    hours         INT NOT NULL DEFAULT 1,
    status        TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'issue')),
    teacher_ack   BOOLEAN NOT NULL DEFAULT FALSE,
    student_ack   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS credit_transactions (
    id          SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(id),
    amount      INT NOT NULL,
    reason      TEXT NOT NULL,
    session_id  INT REFERENCES sessions(id),
    payment_ref TEXT UNIQUE,  -- Stripe checkout id, stops one payment being credited twice
    created_at  TIMESTAMP NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS feedback (
    id          SERIAL PRIMARY KEY,
    session_id  INT NOT NULL UNIQUE REFERENCES sessions(id),
    from_user   INT NOT NULL REFERENCES users(id),
    to_user     INT NOT NULL REFERENCES users(id),
    skill_id    INT NOT NULL REFERENCES skills(id),
    rating      INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    tags        TEXT[] NOT NULL DEFAULT '{}',
    created_at  TIMESTAMP NOT NULL DEFAULT now()
);
"""

DROP = "DROP TABLE IF EXISTS feedback, credit_transactions, sessions, user_skills, skills, users CASCADE;"


def create_database():
    """Create the PostgreSQL database named in DATABASE_URL if it does not exist yet."""
    url = urlparse(config.DATABASE_URL)
    name = url.path.lstrip("/")
    admin_url = config.DATABASE_URL.replace(f"/{name}", "/postgres", 1)
    conn = psycopg2.connect(admin_url)
    conn.autocommit = True
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM pg_database WHERE datname = %s", (name,))
        if not cur.fetchone():
            cur.execute(f'CREATE DATABASE "{name}"')
            print(f"Created database {name}")
    conn.close()


def create_tables(reset=False):
    with db() as cur:
        if reset:
            cur.execute(DROP)
        cur.execute(SCHEMA)


# ---------- dummy data ----------

# email, first, last, phone, admin, teaches, learns
USERS = [
    ("pa5302@princeton.edu", "Preksha", "Agarwal", "555-0100", True, ["Knitting", "Drawing"], ["Photography"]),
    ("alex@princeton.edu", "Alex", "Rivera", "555-0101", False, ["Creative Writing", "Guitar"], ["Skating"]),
    ("sam@princeton.edu", "Sam", "Chen", "555-0102", False, ["Public Speaking"], ["Knitting"]),
    ("maya@princeton.edu", "Maya", "Patel", "555-0103", False, ["Photography", "Drawing"], ["Crochet"]),
    ("jordan@princeton.edu", "Jordan", "Lee", "555-0104", False, ["Knitting", "Crochet"], ["Photography"]),
    ("priya@princeton.edu", "Priya", "Nair", "555-0105", False, ["Spanish"], ["Drawing"]),
    ("tom@princeton.edu", "Tom", "Becker", "555-0106", False, ["Skating"], ["Creative Writing"]),
    ("lena@princeton.edu", "Lena", "Wolf", "555-0107", False, ["Painting"], ["Public Speaking"]),
]

# teacher, student, skill, days from today, status, rating, tags
SESSIONS = [
    ("jordan", "pa5302", "Crochet", 5, "scheduled", None, []),          # upcoming for Preksha (learning)
    ("sam", "pa5302", "Public Speaking", -1, "pending", None, []),      # yesterday, waiting for acknowledgement
    ("pa5302", "tom", "Knitting", -3, "completed", None, []),           # Preksha taught, tom still to rate
    ("pa5302", "priya", "Drawing", -9, "completed", 5, ["Patient", "Well prepared"]),
    ("pa5302", "lena", "Knitting", -14, "completed", 4, ["Clear communicator"]),
    ("alex", "maya", "Guitar", -6, "completed", 5, ["Engaging", "On time"]),
    ("maya", "sam", "Photography", -8, "completed", 5, ["Well prepared", "Patient"]),
    ("tom", "alex", "Skating", -12, "completed", 4, ["On time"]),
    ("priya", "jordan", "Spanish", -20, "completed", 5, ["Engaging", "Clear communicator"]),
    ("lena", "maya", "Painting", -4, "issue", None, []),
]


def insert_dummy_data():
    ids = {}
    for email, first, last, phone, admin, teach, learn in USERS:
        uid = create_user(email, first, last, phone, admin)
        ids[email.split("@")[0]] = uid
        with db() as cur:
            set_user_skills(cur, uid, teach, learn)

    today = date.today()
    with db() as cur:
        for teacher, student, skill, offset, status, rating, tags in SESSIONS:
            day = today + timedelta(days=offset)
            skill_id = get_or_create_skill(cur, skill)
            cur.execute(
                "INSERT INTO sessions (teacher_id, student_id, skill_id, session_date, status, teacher_ack, student_ack) "
                "VALUES (%s, %s, %s, %s, %s, %s, FALSE) RETURNING id",
                (ids[teacher], ids[student], skill_id, day, "scheduled" if status == "pending" else status,
                 status == "pending"),
            )
            sid = cur.fetchone()["id"]
            if status == "completed":
                complete_session(cur, sid)
                cur.execute("UPDATE credit_transactions SET created_at = %s WHERE session_id = %s", (day, sid))
            if rating:
                cur.execute(
                    "INSERT INTO feedback (session_id, from_user, to_user, skill_id, rating, tags) "
                    "VALUES (%s, %s, %s, %s, %s, %s)",
                    (sid, ids[student], ids[teacher], skill_id, rating, tags),
                )
    print(f"Inserted {len(USERS)} dummy users and {len(SESSIONS)} sessions")


def setup(with_data=True):
    """Start from scratch: drop all tables, recreate them and (optionally) add dummy data."""
    create_database()
    create_tables(reset=True)
    if with_data:
        insert_dummy_data()
    print("Database ready")


if __name__ == "__main__":
    setup(with_data="--no-data" not in sys.argv)
