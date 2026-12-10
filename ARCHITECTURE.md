# AI Study Buddy 2.0 — Technical Audit & Target Architecture

## 1. Technical Audit of v1.0 (`app.py`)

The baseline application (`app.py`, 968 lines) is a single-file Streamlit prototype using Supabase (Auth + 2 tables: `user_stats`, `study_logs`), Groq (`openai/gpt-oss-20b`), `PyPDF2`, and `graphviz`.

### Preserved v1.0 Capabilities
- Email/password authentication via Supabase Auth
- Gamification: XP, daily streaks, rank tiers, achievement badges, global leaderboard, daily challenge, weekly progress chart
- Learning tools: Explain Topic (3 levels), Quiz Generator, PDF/Text Summarizer, Flashcards, Mind Map (DOT/SVG/PNG), Chat with PDF, Exam Mode (short-answer grader), Study Roadmap, Pomodoro Focus Timer, Mistake Explainer, Career Connection, Learning Outcomes, Revision Mode, Self Assessment

### Critical Gaps Identified in v1.0
1. **No True RAG**: `render_chat` stuffs up to 15,000 raw characters of a single PDF directly into the system prompt — no chunking, no embeddings, no pgvector, no citations, and vulnerable to indirect prompt injection.
2. **Non-Idempotent Gamification**: Clicking "Check Answer" repeatedly in `render_quiz` awards +10 XP on every click.
3. **No Adaptive Intelligence**: Self-Assessment results are never saved; no topic mastery, spaced repetition, prerequisite tracking, or confidence-vs-mastery calibration exists.
4. **No Responsible AI Layer**: No prompt injection detection, PII minimization, hallucination/groundedness checks, or safety event logging.
5. **No Role-Based Access**: No Teacher or Admin roles, no class/course management, and no documented Row Level Security (RLS) policies.
6. **Monolithic Coupling**: UI, business logic, database queries, and LLM calls are tightly coupled in `app.py`.

---

## 2. Target Architecture (v2.0)

AI Study Buddy 2.0 uses a clean, modular **two-tier client-server architecture** (avoiding unnecessary microservices) backed by **Supabase** (PostgreSQL + pgvector + Auth + Storage) and a **multi-provider AI abstraction** (IBM watsonx.ai + IBM Granite Guardian + Groq + Local Deterministic Fallback).

```
┌──────────────────────────────────────────────────────────────────────┐
│                        React + Vite + TypeScript                     │
│  Tailwind CSS · shadcn/ui · Framer Motion · Recharts · TanStack Query │
│  12 Primary Sections · Light/Dark Mode · Role-Aware (Student/Teacher)│
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ HTTPS / REST (JWT Bearer)
┌─────────────────────────────────▼────────────────────────────────────┐
│                       FastAPI Modular Backend                        │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────┐ ┌─────────────┐ │
│  │ Auth & RBAC │ │ Responsible  │ │ AI Provider   │ │ Background  │ │
│  │ Middleware  │ │ AI Guardrails│ │ Abstraction   │ │ Ingestion   │ │
│  └─────────────┘ └──────────────┘ └───────────────┘ └─────────────┘ │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────┐ ┌─────────────┐ │
│  │ AI Tutor    │ │ Advanced RAG │ │ Adaptive      │ │ Exam &      │ │
│  │ (6 Modes)   │ │ & Citations  │ │ Learning & KG │ │ Gamification│ │
│  └─────────────┘ └──────────────┘ └───────────────┘ └─────────────┘ │
└────────┬────────────────────────┬──────────────────────────┬─────────┘
         │                        │                          │
┌────────▼────────┐    ┌──────────▼──────────┐    ┌──────────▼─────────┐
│    Supabase     │    │   IBM watsonx.ai    │    │     Groq Cloud     │
│ PostgreSQL +    │    │ Granite LLM &       │    │ Llama / OSS Models │
│ pgvector + Auth │    │ Granite Guardian    │    │ (Fast Inference)   │
└─────────────────┘    └─────────────────────┘    └────────────────────┘
```

### Key Architectural Decisions
1. **Local / In-Memory + SQLite/PostgreSQL Dual-Mode Repository Layer**: The backend uses clean repository/service interfaces that connect to Supabase PostgreSQL + pgvector when configured, and seamlessly run against a local SQLite/in-memory store with deterministic local embeddings & heuristic/rule-based AI fallback when external credentials are not present. This ensures 100% testability, zero fabricated data, and immediate local runnability.
2. **Idempotent XP Ledger**: Every XP reward uses an `idempotency_key` in `xp_transactions` so duplicate clicks or retries cannot mint duplicate XP.
3. **Untrusted Document Isolation**: Uploaded PDFs are validated (magic bytes, size, MIME), scanned for prompt injection patterns, chunked with page/section metadata, and wrapped in XML/delimiter-isolated `<retrieved_context>` blocks with explicit grounding instructions.
4. **Explainable Adaptive Engine**: Mastery is computed transparently from quiz accuracy, exam rubric scores, flashcard recall quality, and recency — no opaque black-box claims.

---

## 3. Migration Plan (v1.0 → v2.0)

- **Preserve `app.py`**: Original Streamlit app remains intact in the repo root and runnable via `streamlit run app.py`.
- **Database Compatibility**: `supabase/migrations/001_initial_schema.sql` preserves `user_stats` and `study_logs` while adding normalized v2.0 tables (`profiles`, `user_roles`, `subjects`, `topics`, `topic_prerequisites`, `topic_mastery`, `uploaded_documents`, `document_chunks`, `quizzes`, `quiz_attempts`, `flashcards`, `flashcard_reviews`, `study_roadmaps`, `xp_transactions`, `safety_events`, `classes`, `class_members`, `assignments`, etc.) with strict RLS policies.
- **Data Migration**: Existing `user_stats` and `study_logs` rows are automatically read and surfaced in v2.0 Analytics and Gamification.

