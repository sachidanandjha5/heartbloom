# HeartBloom – A Little Care for Your Heart.

Heart disease risk screening and personal health dashboard built with **FastAPI**, **SQLAlchemy**, **React + Vite + Tailwind CSS + Recharts**, and pre-trained K-Nearest Neighbors artifacts (`KNN_heart.pkl`, `scaler.pkl`, `columns.pkl`).

## Folder Structure

- `KNN_heart.pkl`, `scaler.pkl`, `columns.pkl` — Trained KNN classifier, `StandardScaler`, and expected feature schema.
- `api/index.py` & `vercel.json` — Vercel serverless entry point and routing configuration.
- `backend/` — FastAPI application (`main.py`, `auth.py`, `prediction.py`, `models.py`, `schemas.py`, `database.py`, `config.py`).
- `frontend/` — React SPA with Tailwind CSS, React Router, Axios, and Recharts.
- `tests/` — Integration tests covering authentication, multi-user isolation, inference, and routing.

## Run Locally (PowerShell)

1. Copy environment template:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

2. Install Python dependencies and start the backend:
   ```powershell
   pip install -r backend\requirements.txt
   uvicorn backend.main:app --reload
   ```

3. Build or run the React frontend:
   ```powershell
   cd frontend
   npm install
   npm run build
   ```

4. Run tests:
   ```powershell
   python -m unittest discover -s tests -v
   ```

## Deploying to Vercel

1. Push the repository to GitHub (`git push -u origin main`).
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Add Vercel **Environment Variables** before deploying:
   - `SECRET_KEY` — Strong random string for signing session cookies.
   - `DATABASE_URL` — Hosted PostgreSQL connection string (e.g. Neon or Vercel Postgres) so user accounts and prediction history persist across serverless invocations.
