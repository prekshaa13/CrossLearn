"""All settings in one place. Override any of them with environment variables or a .env file."""
import os
import secrets

from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/crosslearn")
SECRET_KEY = secrets.token_hex(32)  # signs the login cookie; new on every restart, so restarts log everyone out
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
