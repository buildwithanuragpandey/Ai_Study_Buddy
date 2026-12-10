# Security Architecture

- **Authentication**: PBKDF2-SHA256 password hashing + signed JWT Bearer tokens (`HS256`), with optional Supabase Auth synchronization.
- **Authorization (RBAC)**: `student`, `teacher`, and `admin` roles enforced server-side via `require_roles(...)`.
- **Cross-User Isolation**: Every document, chunk, quiz, flashcard, and mastery query filters by `user_id == current_user.id`. PostgreSQL RLS policies in `supabase/migrations/001_initial_schema.sql` enforce the same isolation at the database layer.
- **Rate Limiting**: Sliding-window rate limiter (`RATE_LIMIT_PER_MINUTE`) applied to all `/api/v1/*` routes.
- **Secret Management**: All credentials loaded from environment variables (`.env`), never committed to Git.

