# Production Deployment Guide (Free-Tier-First)

## Architecture
- **Frontend**: Vercel (`frontend/`, React + Vite + TypeScript)
- **Backend**: Render (`backend/`, FastAPI + Uvicorn)
- **Database, Auth, Storage, Vector**: Supabase (PostgreSQL + pgvector + Auth + Storage)
- **AI Providers**: IBM watsonx.ai (Granite + Granite Guardian) & Groq, with deterministic local fallback

---

## 1. Backend on Render
- **Blueprint**: [render.yaml](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/render.yaml)
- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/health` (Readiness check: `/ready`)
- **Python Version**: `3.12.7` ([.python-version](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/backend/.python-version))

## 2. Frontend on Vercel
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **SPA Routing**: [vercel.json](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/frontend/vercel.json) rewrites all routes to `/index.html`.
- **Required Env Var**: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`

## 3. Local Production Smoke Test
```bash
# Backend
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Frontend production build preview
cd frontend
npm run build && npm run preview
```

## 4. Free-Tier Limitations
- **Render Free**: Spins down after 15 minutes of inactivity (~30–60s cold start); ephemeral local disk (mitigated by Supabase Storage).
- **Supabase Free**: 500 MB database, 1 GB file storage, 50,000 MAUs.
- **Groq / watsonx.ai**: Subject to per-minute token/request rate limits; backend automatically falls back to deterministic local mode if providers fail or are unconfigured.
