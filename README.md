# CrossLearn

Peer-to-peer skill exchange for a campus. Teach an hour, earn a credit; spend a credit to learn.

One server: Flask (Python) serves the API **and** the React (TypeScript) app built by webpack. PostgreSQL stores the data.

## Features
- **Sign in** with a university Microsoft account (Entra), or a direct login for testing.
- **Profile:** contact details, skills you can teach and skills you want to learn.
- **Explore skills:** search students by name or skill, see ratings and request a session.
- **Dashboard:** upcoming session, sessions to confirm or report, teacher ratings and recent activity.
- **Credits:** new users get 2. Credits move once both teacher and student confirm a session. More can be bought through Stripe.
- **User metrics** (admins only): profiles, hours exchanged, completion rate, feedback and transactions.
- **FAQ:** a pop-up available on every page after signing in.

## Run it locally
1. Install PostgreSQL, Python 3.10+ and Node 18+.
2. Set up the backend. Starting in the project folder:
   - `cd backend`
   - `pip install -r requirements.txt`
   - `copy .env.sample .env`
   - In `.env`, change `DATABASE_URL` if your Postgres login is different
   - `python database.py` creates the database and tables and adds dummy data.

     **Warning:** this drops all tables first, so running it again erases all data. Use `python database.py --no-data` for empty tables.
3. Build the frontend:
   - `cd ../frontend`
   - `npm install`
   - `npm run build` builds into `backend/dist/` (use `npm run watch` while editing).
4. Start the app:
   - `cd ../backend`
   - `python app.py`, then open http://localhost:5000.

To try it out, use **Direct login** with `pa5302@princeton.edu` (an admin in the dummy data). A new email creates a new account.

## Settings
Set these in `backend/.env` or as environment variables. Defaults are in `backend/config.py`.

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/crosslearn` | PostgreSQL connection |
| `PORT` | `5000` | Port for `python app.py` |
| `SECRET_KEY` | random on each start | Signs login cookies. Set it in production |
| `DEV_LOGIN` | `true` | Direct login without a password. **Set to `false` in production** |
| `AZURE_CLIENT_ID` | empty | Microsoft Entra app ID |
| `AZURE_CLIENT_SECRET` | empty | Microsoft Entra client secret |
| `AZURE_TENANT_ID` | empty | Microsoft Entra tenant ID |
| `REDIRECT_URI` | `http://localhost:<PORT>/auth/callback` | Where Microsoft returns after sign-in |
| `ALLOWED_EMAIL_DOMAIN` | `princeton.edu` | Only these emails can sign in with Microsoft |
| `STRIPE_SECRET_KEY` | empty | Enables buying credits |
| `CREDIT_PRICE_CENTS` | `500` | Price of one credit hour, in cents |
| `CURRENCY` | `usd` | Payment currency |
| `PUBLIC_URL` | `http://localhost:<PORT>` | Where Stripe returns after payment |
| `STRIPE_WEBHOOK_SECRET` | empty | Enables the Stripe webhook |

## Microsoft sign-in (already set-up)
1. In the Azure portal, open **App registrations** and register an app.
2. Add a **Web** redirect URI: `http://localhost:5000/auth/callback`.
3. Create a client secret.
4. Set `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` and `AZURE_TENANT_ID`.

## Stripe payments (already set-up)
1. Set `STRIPE_SECRET_KEY` to a test key from the Stripe dashboard.
2. Recommended in production: add a webhook for the `checkout.session.completed` event, pointing to `<PUBLIC_URL>/api/stripe-webhook`, and set `STRIPE_WEBHOOK_SECRET` to its signing secret. This adds the credits even if the buyer closes the tab before returning.

## Deploy on Render
- Build command: `pip install -r backend/requirements.txt && cd frontend && npm install && npm run build`
- Start command: `cd backend && gunicorn app:app`
- Set `DATABASE_URL`, `SECRET_KEY`, `DEV_LOGIN=false`, `PUBLIC_URL`, `REDIRECT_URI` and the Microsoft and Stripe values. Add the production redirect URI in Azure too.
- Create the tables once, before first use: `cd backend && python database.py --no-data`. Running it again erases all data.
- To make someone an admin, have them sign in once, then run this SQL:
  `UPDATE users SET is_admin = TRUE WHERE email = 'name@princeton.edu';`

## Project layout
```
backend/
  app.py           server entry point
  config.py        settings
  database.py      tables, dummy data, database helpers
  routes/          API: auth, profile, explore, sessions, credits, metrics
frontend/src/
  App.tsx          navigation and page switching
  api.ts           calls to the backend
  screens/         one file per page
  components/      shared UI, feedback form, FAQ (edit questions in Faq.tsx)
  styles.css       styles; theme colors are at the top
```
