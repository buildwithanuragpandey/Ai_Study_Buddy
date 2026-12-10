# Database Schema & Migration Guide

## Migration File
- [001_initial_schema.sql](file:///Users/anuragpandey/Downloads/ai-study-buddy-main/supabase/migrations/001_initial_schema.sql)

## Preserved v1.0 Tables
- `user_stats`: XP, streak, rank level, `last_study_date`
- `study_logs`: Daily study minutes, `activity_type`, `date`

## Normalized v2.0 Tables
- **Identity & RBAC**: `profiles`, `user_roles` (`student`, `teacher`, `admin`)
- **Knowledge Graph & Adaptive Engine**: `subjects`, `topics`, `topic_prerequisites`, `student_knowledge_profiles`, `topic_mastery`, `learning_sessions`
- **RAG & Document Intelligence**: `uploaded_documents`, `document_chunks` (`vector(384)` for pgvector)
- **Assessments & Revision**: `quizzes`, `quiz_questions`, `quiz_attempts`, `flashcards`, `flashcard_reviews`, `study_roadmaps`
- **Gamification & Safety**: `achievements`, `xp_transactions` (`idempotency_key` unique constraint), `safety_events`
- **Teacher & Institutional**: `classes`, `class_members`, `assignments`

All user-owned tables enforce **Row Level Security (RLS)** in PostgreSQL and `user_id` scoping in FastAPI dependencies.

