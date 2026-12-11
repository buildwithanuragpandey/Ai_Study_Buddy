# STUDY BUDDY AI (2.0)

> **An Adaptive, Responsible, and Personalized AI Learning Ecosystem** — combining a 6-mode AI Tutor, grounded multi-document RAG, an explainable adaptive mastery engine, an interactive prerequisite knowledge graph, and Responsible AI guardrails.

*(The original Streamlit v1.0 application is preserved in [app.py](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/app.py).)*

---

## Key Capabilities

### 1. 6-Mode Specialized AI Tutor
- **Concept Tutor**: Multi-level explanations (`beginner`, `intermediate`, `university`) with analogies and step-by-step breakdowns.
- **Socratic Tutor**: Guides learners with targeted questions and hints rather than revealing final answers immediately.
- **Exam Preparation**: Generates syllabus-aligned questions with explicit mark allocations and rubric guidance.
- **Coding Mentor**: Explains code, debugs errors, and suggests follow-up practice problems.
- **Research Assistant**: Summarizes technical concepts and papers with methodology, findings, and limitations.
- **Revision Coach**: Pulls weak topics from the student's `TopicMastery` profile and generates active-recall questions.

### 2. Grounded Multi-Document RAG
- Secure `.pdf`, `.txt`, and `.md` upload (file-type, size, and `%PDF-` signature validation).
- Indirect prompt injection scanning & sanitization during ingestion.
- Semantic + lexical chunk retrieval with **page-level citations** (`[filename, p.X]`), source excerpts, and lexical **groundedness scoring**.
- Document summarization and quiz generation directly from uploaded materials.
- Persistent storage via **Supabase Storage** (`study-materials` bucket) in production, with local disk fallback for development.

### 3. Adaptive Learning Engine & Knowledge Graph
- **Explainable Mastery Estimation**: Weighted moving average of assessment accuracy and practice history.
- **SM-2 Spaced Repetition**: Automatic review scheduling (`interval_days`, `easiness_factor`, `next_review_at`).
- **Confidence vs. Mastery Calibration**: Flags `overconfident`, `underconfident`, and `calibrated` topics.
- **Prerequisite Knowledge Graph**: Detects prerequisite gaps when a student struggles with an advanced topic and recommends foundational revision.

### 4. Responsible AI & Guardrails
- **Input Guardrails**: Prompt injection & jailbreak detection, harmful content filtering, length limits, and PII redaction (`[REDACTED_EMAIL]`, `[REDACTED_SSN]`, `[REDACTED_PHONE]`, `[REDACTED_SECRET]`).
- **Output Guardrails**: PII leakage checks, harmful output fallback, and RAG groundedness validation.
- **IBM Granite Guardian**: Configurable integration via `WATSONX_API_KEY` and `WATSONX_GUARDIAN_MODEL_ID` (`ibm/granite-guardian-3-8b`), paired with independent deterministic application-level checks.
- **Safety Audit Log**: Records `safety_events` without storing raw sensitive PII, visible to authorized Teachers/Admins in **Responsible AI**.

### 5. Exam Evaluation, Gamification & Teacher Hub
- **Rubric-Based Written Grading**: Identifies matched/missing concepts and flags borderline answers (`35%–75%`) with `needs_human_review`.
- **Idempotent Gamification**: `xp_transactions.idempotency_key` prevents duplicate XP rewards; tracks daily goals, streaks, ranks, badges, Pomodoro focus sessions, and global leaderboards.
- **Teacher & Institutional Hub**: Role-based access (`student`, `teacher`, `admin`), class join codes, assignments, and aggregated class topic mastery without exposing private student records.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Recharts, React Router, TanStack Query, React Hook Form + Zod, Lucide Icons |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, `pypdf`, `httpx`, `python-jose` |
| **Database & Storage** | Supabase (PostgreSQL, `pgvector`, Auth, Storage, Row Level Security) / SQLite (local dev) |
| **AI Providers** | IBM watsonx.ai (`ibm/granite-3-8b-instruct`, `ibm/granite-guardian-3-8b`, `ibm/slate-125m-english-rtrvr`), Groq (`openai/gpt-oss-20b` / `llama-3.3-70b-versatile`), Deterministic Local Fallback |
| **Deployment** | Vercel (Frontend), Render (Backend), Docker & Docker Compose, GitHub Actions CI |

---

## Project Structure

```text
ai-study-buddy-main/
├── app.py                        # Preserved v1.0 Streamlit application
├── backend/
│   ├── app/
│   │   ├── api/                  # FastAPI routers (auth, tutor, documents, adaptive, quizzes, flashcards, gamification, teacher, responsible_ai)
│   │   ├── core/                 # Config, JWT security, sliding-window rate limiter, JSON logging
│   │   ├── db/                   # SQLAlchemy models, session/seeding, Supabase client
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   └── services/             # AI provider, guardrails, RAG, tutor, adaptive engine, knowledge graph, exam, gamification
│   ├── tests/                    # Pytest suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/           # Layout (100vh collapsible sidebar), Card, Button, Markdown, Illustrations
│   │   ├── context/              # AuthContext, ThemeContext (Light/Dark)
│   │   ├── pages/                # 12 primary sections + AuthPage, TeacherHubPage, ResponsibleAIPage
│   │   └── test/                 # Vitest suite
│   ├── Dockerfile
│   └── vercel.json
├── supabase/migrations/
│   ├── 001_initial_schema.sql    # Tables, pgvector, indexes, RLS policies
│   └── 002_storage_bucket.sql    # Private 'study-materials' bucket & storage RLS
├── render.yaml                   # Render blueprint
├── docker-compose.yml
└── .env.example
```

---

## Quick Start (Local Development)

### 1. Environment Setup
```bash
cp .env.example .env
# Optionally add GROQ_API_KEY, WATSONX_API_KEY + WATSONX_PROJECT_ID, and SUPABASE_* keys.
# Without external keys, the backend runs cleanly using SQLite + deterministic local mode.
```

### 2. Run Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API Docs: `http://localhost:8000/docs`
- Health / Readiness: `http://localhost:8000/health` and `http://localhost:8000/ready`

### 3. Run Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173`

### 4. Run with Docker Compose
```bash
docker compose up --build
```

### 5. Run Original v1.0 Streamlit App (Optional)
```bash
streamlit run app.py
```

---

## Testing

```bash
# Backend unit & integration tests
cd backend && python3 -m pytest -v

# Frontend TypeScript check, production build & Vitest
cd frontend && npm run build && npm test
```

---

## Documentation
- [ARCHITECTURE.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/ARCHITECTURE.md) — System audit, target architecture & migration plan
- [DATABASE_SCHEMA.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/DATABASE_SCHEMA.md) — PostgreSQL + pgvector + RLS schema
- [API_DOCUMENTATION.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/API_DOCUMENTATION.md) — REST API endpoints (`/api/v1`)
- [RESPONSIBLE_AI.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/RESPONSIBLE_AI.md) — Guardrails, IBM Granite Guardian & limitations
- [SECURITY.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/SECURITY.md) — Auth, RBAC, rate limiting & data isolation
- [DEPLOYMENT.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/DEPLOYMENT.md) — Render, Vercel & Supabase deployment guide
- [PRODUCTION_ENVIRONMENT.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/PRODUCTION_ENVIRONMENT.md) — Required production environment variables
- [SUPABASE_SETUP.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/SUPABASE_SETUP.md) — Step-by-step Supabase migration order
- [DEPLOYMENT_CHECKLIST.md](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/DEPLOYMENT_CHECKLIST.md) — Pre-flight verification checklist
