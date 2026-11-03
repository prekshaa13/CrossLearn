# CrossLearn

Peer-to-peer skill exchange for a campus. Teach an hour, earn a credit; spend a credit to learn.
One server: Flask (Python) serves the API **and** the React app built by webpack. PostgreSQL stores the data.

## Run it
1. Install PostgreSQL, Python 3.10+, Node 18+.
2. Backend (from `backend/`):
   - `copy .env.sample .env` and edit `DATABASE_URL` if your Postgres login differs.
   - `pip install -r requirements.txt`
   - `python database.py` drops and recreates the tables with dummy data every time, so running it again resets all data.
3. Frontend (from `frontend/`):
   - `npm install`
   - `npm run build` builds into `backend/dist/` (use `npm run watch` while editing).
4. Back in `backend/`: `python app.py`, then open http://localhost:5000 (a single server; webpack only compiles files).