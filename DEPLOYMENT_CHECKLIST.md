# Production Deployment Checklist

- [ ] **Git**: Clean commit history, `.env` and `.env.*` excluded in `.gitignore`, no secrets in `git grep`.
- [ ] **Supabase**: `001_initial_schema.sql` and `002_storage_bucket.sql` executed in order; `vector` extension & `study-materials` bucket verified.
- [ ] **Render**: Backend deployed from `backend/` using `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; `/health` and `/ready` return `200 OK`.
- [ ] **Vercel**: Frontend deployed from `frontend/` with `VITE_API_BASE_URL` pointing to Render `/api/v1`; SPA routing works on refresh.
- [ ] **CORS**: `CORS_ORIGINS` on Render matches exact Vercel production URL.
- [ ] **Smoke Test**: Register/login, upload a PDF, run RAG chat with citations, test AI Tutor, and verify `/responsible-ai/status`.

