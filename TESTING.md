# Testing & Quality Assurance

## Backend (pytest)
```bash
cd backend
python3 -m pytest -v
```
Covers:
- Health check & API startup
- Auth registration, login & cross-user document isolation
- Input prompt injection blocking & PII redaction
- Indirect prompt injection sanitization in uploaded documents
- Idempotent XP ledger (`xp_transactions.idempotency_key`)
- Knowledge graph prerequisite gap detection & confidence calibration
- Teacher RBAC & aggregated class analytics
- All 6 AI Tutor modes, written exam rubric grading, and SM-2 flashcard reviews

## Frontend (Vitest)
```bash
cd frontend
npm run build
npm test
```

