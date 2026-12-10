# Supabase Production Setup

## 1. Create Project
1. Create a new free-tier project at [supabase.com](https://supabase.com).
2. Save your `Project URL`, `anon` key, `service_role` key (backend-only), and `DATABASE_URL`.

## 2. Apply Migrations (Exact Order)
Open **SQL Editor** in Supabase and run:
1. [001_initial_schema.sql](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/supabase/migrations/001_initial_schema.sql) — enables `uuid-ossp` and `vector`, creates all tables (preserving `user_stats` & `study_logs`), indexes, constraints, and Row Level Security (RLS) policies.
2. [002_storage_bucket.sql](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/supabase/migrations/002_storage_bucket.sql) — creates the private `study-materials` bucket (20 MB limit) and user-scoped storage policies.

## 3. Verify
- Check **Database → Extensions** to confirm `vector` is enabled.
- Check **Storage → Buckets** to confirm `study-materials` exists and is private.

