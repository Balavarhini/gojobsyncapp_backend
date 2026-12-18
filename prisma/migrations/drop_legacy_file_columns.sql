-- SEPARATE MIGRATION: Run ONLY AFTER scripts/migrate-files-to-storage.ts succeeds!
-- Drops legacy inline/URL columns once all files are in Supabase Storage.
ALTER TABLE "CandidateAccount"
  DROP COLUMN IF EXISTS "photoUrl",
  DROP COLUMN IF EXISTS "resumeUrl";

