-- AI Study Buddy 2.0 — Supabase Storage Bucket & Policies
-- Run AFTER 001_initial_schema.sql

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'study-materials',
  'study-materials',
  false,
  20971520, -- 20 MB
  ARRAY['application/pdf', 'text/plain', 'text/markdown']
)
ON CONFLICT (id) DO NOTHING;

-- Users can only access files under their own <user_id>/ prefix
CREATE POLICY "Users upload own study materials"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'study-materials'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users read own study materials"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'study-materials'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users delete own study materials"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'study-materials'
  AND auth.uid()::text = (storage.foldername(name))[1]
);

