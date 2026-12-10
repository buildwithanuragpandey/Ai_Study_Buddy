# API Documentation (`/api/v1`)

Interactive OpenAPI/Swagger docs are served at `http://localhost:8000/docs` when the backend is running.

## Endpoints Summary
- **Health**: `GET /health`
- **Auth**: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`
- **AI Tutor**: `POST /api/v1/tutor/chat` (6 modes), `POST /api/v1/tutor/explain`, `POST /api/v1/tutor/roadmap`, `GET /api/v1/tutor/roadmaps`, `POST /api/v1/tutor/mindmap`, `POST /api/v1/tutor/mistake-explainer`
- **Documents & RAG**: `POST /api/v1/documents/upload`, `GET /api/v1/documents`, `DELETE /api/v1/documents/{id}`, `POST /api/v1/documents/chat`, `POST /api/v1/documents/{id}/summarize`, `POST /api/v1/documents/{id}/quiz`
- **Adaptive Learning & Knowledge Graph**: `GET /api/v1/adaptive/subjects`, `GET /api/v1/adaptive/knowledge-graph`, `GET /api/v1/adaptive/recommendations`, `GET /api/v1/adaptive/profile`, `POST /api/v1/adaptive/mastery`, `POST /api/v1/adaptive/diagnostic`
- **Quizzes & Exam Engine**: `POST /api/v1/quizzes/generate`, `POST /api/v1/quizzes/submit`, `GET /api/v1/quizzes/history`
- **Flashcards**: `GET /api/v1/flashcards`, `POST /api/v1/flashcards/generate`, `POST /api/v1/flashcards/{id}/review`
- **Gamification**: `GET /api/v1/gamification/stats`, `POST /api/v1/gamification/xp`, `GET /api/v1/gamification/leaderboard`, `GET /api/v1/gamification/analytics`
- **Teacher & Institutional**: `POST /api/v1/teacher/classes`, `GET /api/v1/teacher/classes`, `POST /api/v1/teacher/classes/join`, `GET /api/v1/teacher/classes/{id}/analytics`, `POST /api/v1/teacher/assignments`, `GET /api/v1/teacher/assignments`
- **Responsible AI**: `GET /api/v1/responsible-ai/status`, `POST /api/v1/responsible-ai/evaluate`, `GET /api/v1/responsible-ai/events`

