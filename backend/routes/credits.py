"""Credit history and buying extra credits with Stripe Checkout."""
import stripe
from flask import Blueprint, abort, jsonify, request

import config
from database import db, query
from routes.helpers import current_user_id, login_required

bp = Blueprint("credits", __name__)
stripe.api_key = config.STRIPE_SECRET_KEY


def fulfill(checkout):
    """Add the purchased credits once a Checkout is paid. Safe to call many times for the same payment."""
    if checkout.payment_status != "paid":
        return False
    user_id, hours = int(checkout.metadata["user_id"]), int(checkout.metadata["hours"])
    with db() as cur:
        cur.execute(
            "INSERT INTO credit_transactions (user_id, amount, reason, payment_ref) "
            "VALUES (%s, %s, 'Purchased credits', %s) ON CONFLICT (payment_ref) DO NOTHING",
            (user_id, hours, checkout.id),
        )
        if cur.rowcount:  # only credit the first time we see this payment
            cur.execute("UPDATE users SET credits = credits + %s WHERE id = %s", (hours, user_id))
    return True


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
    """Start a Stripe Checkout and return its URL; the browser goes there to pay."""
    if not config.STRIPE_SECRET_KEY:
        abort(503, "Payments are not set up yet (missing STRIPE_SECRET_KEY)")
    hours = int(request.json.get("hours", 0))
    if not 1 <= hours <= 20:
        abort(400, "Choose between 1 and 20 hours")
    checkout = stripe.checkout.Session.create(
        mode="payment",
        line_items=[{
            "quantity": hours,
            "price_data": {
                "currency": config.CURRENCY,
                "unit_amount": config.CREDIT_PRICE_CENTS,
                "product_data": {"name": "CrossLearn credit hour"},
            },
        }],
        metadata={"user_id": current_user_id(), "hours": hours},
        success_url=f"{config.PUBLIC_URL}/?payment=success&session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=f"{config.PUBLIC_URL}/?payment=cancelled",
    )
    return jsonify(url=checkout.url)


@bp.post("/api/credits/confirm")
@login_required
def confirm():
    """Called when Stripe sends the user back. Checks with Stripe that the payment really happened."""
    checkout = stripe.checkout.Session.retrieve(request.json["session_id"])
    if int(checkout.metadata["user_id"]) != current_user_id():
        abort(403, "This payment belongs to another user")
    return jsonify(paid=fulfill(checkout))


@bp.post("/api/stripe-webhook")
def webhook():
    """Backup in case the user closes the tab before coming back. Needs STRIPE_WEBHOOK_SECRET."""
    if not config.STRIPE_WEBHOOK_SECRET:
        abort(404)
    try:
        event = stripe.Webhook.construct_event(
            request.data, request.headers.get("Stripe-Signature", ""), config.STRIPE_WEBHOOK_SECRET
        )
    except Exception:
        abort(400, "Invalid signature")
    if event["type"] == "checkout.session.completed":
        fulfill(event["data"]["object"])
    return jsonify(ok=True)
