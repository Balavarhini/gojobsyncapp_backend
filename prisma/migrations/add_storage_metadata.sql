-- Step 1: Add missing Storage metadata columns on CandidateAccount
ALTER TABLE "CandidateAccount"
  ADD COLUMN IF NOT EXISTS "resumePath" TEXT,
  ADD COLUMN IF NOT EXISTS "resumeFileName" TEXT,
  ADD COLUMN IF NOT EXISTS "resumeSize" INTEGER,
  ADD COLUMN IF NOT EXISTS "resumeMimeType" TEXT,
  ADD COLUMN IF NOT EXISTS "resumeUploadedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "photoPath" TEXT,
  ADD COLUMN IF NOT EXISTS "photoUpdatedAt" TIMESTAMP(3);

