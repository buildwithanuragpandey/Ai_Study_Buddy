# Deployment Guide

## Local Development
1. **Backend**:
   ```bash
   cd backend
   uvicorn app.main:app --reload --port 8000
   ```
2. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. **Original Streamlit App (Preserved)**:
   ```bash
   streamlit run app.py
   ```

## Docker Compose
```bash
cp .env.example .env
docker compose up --build
```
- Backend: `http://localhost:8000` (API docs at `/docs`)
- Frontend: `http://localhost:5173`

## Production Hosting
- **Frontend**: Deploy `frontend/` to Vercel (`npm run build`, output `dist/`), setting `VITE_API_BASE_URL` to your FastAPI URL.
- **Backend**: Deploy `backend/` to Render, Railway, Cloud Run, or Fly.io using `backend/Dockerfile`.
- **Database**: Apply `supabase/migrations/001_initial_schema.sql` in Supabase SQL Editor and set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `DATABASE_URL`.

