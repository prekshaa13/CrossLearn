"""All settings in one place. Override any of them with environment variables or a .env file."""
import os
import secrets

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/crosslearn")
SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
PORT = int(os.environ.get("PORT", "5000"))

STARTING_CREDITS = 2  # hours given to every new user

# Direct login (no Microsoft) for testing. Set DEV_LOGIN=false in production.
DEV_LOGIN = os.environ.get("DEV_LOGIN", "true").lower() == "true"

# Microsoft Entra (Azure AD) settings
AZURE_CLIENT_ID = os.environ.get("AZURE_CLIENT_ID", "")
AZURE_CLIENT_SECRET = os.environ.get("AZURE_CLIENT_SECRET", "")
AZURE_TENANT_ID = os.environ.get("AZURE_TENANT_ID", "")
REDIRECT_URI = os.environ.get("REDIRECT_URI", f"http://localhost:{PORT}/auth/callback")
ALLOWED_EMAIL_DOMAIN = os.environ.get("ALLOWED_EMAIL_DOMAIN", "princeton.edu")

# Stripe payments for "Buy credits" (use test keys from dashboard.stripe.com while developing)
STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "")
CREDIT_PRICE_CENTS = int(os.environ.get("CREDIT_PRICE_CENTS", "200"))  # price of 1 credit hour
CURRENCY = os.environ.get("CURRENCY", "usd")
PUBLIC_URL = os.environ.get("PUBLIC_URL", f"http://localhost:{PORT}")  # where Stripe sends people back to
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")