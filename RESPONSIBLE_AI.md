# Responsible AI & Guardrails

## Implemented Controls
1. **Input Guardrails** (`backend/app/services/guardrails.py`):
   - Prompt injection & jailbreak pattern detection
   - Harmful content filtering
   - PII detection & minimization (`[REDACTED_EMAIL]`, `[REDACTED_SSN]`, `[REDACTED_PHONE]`, `[REDACTED_SECRET]`)
   - Input length bounds (max 16,000 chars)
2. **Untrusted Document Isolation** (`backend/app/services/rag_service.py`):
   - File extension, size, and PDF `%PDF-` magic-byte validation
   - Indirect prompt injection scanning & neutralization during ingestion
   - `<retrieved_context>` delimiter isolation in RAG prompts
3. **Output Guardrails**:
   - Output PII redaction & harmful content fallback
   - Lexical groundedness score check against retrieved RAG excerpts
   - Explicit "not found in documents" threshold guard
4. **IBM Granite Guardian Integration**:
   - Configurable via `WATSONX_API_KEY`, `WATSONX_PROJECT_ID`, and `WATSONX_GUARDIAN_MODEL_ID` (`ibm/granite-guardian-3-8b`).
   - Application-level deterministic guardrails always run independently regardless of external provider availability.
5. **Auditability**:
   - Safety events are logged in `safety_events` without storing raw sensitive PII.
   - Authorized Teachers/Admins can inspect events in `/responsible-ai`.

## Known Limitations
- Zero hallucinations or 100% safety cannot be guaranteed by any LLM guardrail system.
- Borderline written exam answers (`35%–75%` rubric score) are flagged with `needs_human_review=True` for instructor oversight.

