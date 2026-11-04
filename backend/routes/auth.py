"""Login: Microsoft Entra (/auth/login) and a direct login for testing (/api/dev-login)."""
import msal
from flask import Blueprint, abort, jsonify, redirect, request, session

import config
from database import create_user, query
from routes.helpers import current_user_id, user_json

bp = Blueprint("auth", __name__)


def msal_app():
    return msal.ConfidentialClientApplication(
        config.AZURE_CLIENT_ID,
        authority=f"https://login.microsoftonline.com/{config.AZURE_TENANT_ID}",
        client_credential=config.AZURE_CLIENT_SECRET,
    )


def sign_in(email, first_name, last_name=""):
    """Log in the user with this email, creating the account on first visit."""
    user = query("SELECT id FROM users WHERE lower(email) = %s", (email.lower(),), one=True)
    user_id = user["id"] if user else create_user(email, first_name, last_name)
    session["user_id"] = user_id
    return user_id


@bp.get("/api/config")
def get_config():
    return jsonify(
        devLogin=config.DEV_LOGIN,
        microsoftLogin=bool(config.AZURE_CLIENT_ID),
        paymentsEnabled=bool(config.STRIPE_SECRET_KEY),
        creditPriceCents=config.CREDIT_PRICE_CENTS,
        currency=config.CURRENCY,
    )


@bp.get("/api/me")
def me():
    user = user_json(current_user_id()) if current_user_id() else None
    if not user:
        abort(401, "Not signed in")
    return jsonify(user)


@bp.post("/api/dev-login")
def dev_login():
    if not config.DEV_LOGIN:
        abort(403, "Direct login is disabled")
    email = (request.json.get("email") or "").strip()
    if not email:
        abort(400, "Email is required")
    sign_in(email, email.split("@")[0].title())
    return jsonify(user_json(current_user_id()))


@bp.post("/api/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@bp.get("/auth/login")
def microsoft_login():
    if not config.AZURE_CLIENT_ID:
        abort(500, "Microsoft login is not configured. Set the AZURE_* values in .env")
    # prompt="login" makes Microsoft ask for credentials every time, even if the browser is already signed in
    flow = msal_app().initiate_auth_code_flow(["User.Read"], redirect_uri=config.REDIRECT_URI, prompt="login")
    session["flow"] = flow
    return redirect(flow["auth_uri"])


@bp.get("/auth/callback")
def microsoft_callback():
    result = msal_app().acquire_token_by_auth_code_flow(session.pop("flow", {}), request.args)
    claims = result.get("id_token_claims")
    if not claims:
        abort(401, result.get("error_description", "Microsoft sign-in failed"))
    email = claims.get("preferred_username") or claims.get("email") or ""
    if not email.lower().endswith("@" + config.ALLOWED_EMAIL_DOMAIN):
        abort(403, f"Please use your @{config.ALLOWED_EMAIL_DOMAIN} account")
    first, _, last = claims.get("name", email.split("@")[0]).partition(" ")
    sign_in(email, first, last)
    return redirect("/")
