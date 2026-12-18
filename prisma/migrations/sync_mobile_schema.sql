-- Safe additive-only migration to sync live Supabase database with prisma/schema.prisma
-- Does NOT drop any existing tables, columns, or indexes.

-- 1. CandidateAccount missing columns
ALTER TABLE "CandidateAccount"
  ADD COLUMN IF NOT EXISTS "city" TEXT,
  ADD COLUMN IF NOT EXISTS "country" TEXT,
  ADD COLUMN IF NOT EXISTS "currentSalaryCurrency" TEXT DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS "currentSalaryPeriod" TEXT DEFAULT 'Annual',
  ADD COLUMN IF NOT EXISTS "emailVerificationExpires" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "emailVerificationToken" TEXT,
  ADD COLUMN IF NOT EXISTS "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "expectedSalaryCurrency" TEXT DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS "expectedSalaryPeriod" TEXT DEFAULT 'Annual',
  ADD COLUMN IF NOT EXISTS "fullAddress" TEXT,
  ADD COLUMN IF NOT EXISTS "lastLogoutAllAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "locality" TEXT,
  ADD COLUMN IF NOT EXISTS "passwordResetExpires" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "passwordResetToken" TEXT,
  ADD COLUMN IF NOT EXISTS "photoPath" TEXT,
  ADD COLUMN IF NOT EXISTS "postalCode" TEXT,
  ADD COLUMN IF NOT EXISTS "preferredDepartments" TEXT,
  ADD COLUMN IF NOT EXISTS "preferredIndustries" TEXT,
  ADD COLUMN IF NOT EXISTS "preferredWorkMode" TEXT,
  ADD COLUMN IF NOT EXISTS "profileViews" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "profileVisible" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "resumeFileName" TEXT,
  ADD COLUMN IF NOT EXISTS "resumePath" TEXT,
  ADD COLUMN IF NOT EXISTS "resumeSize" INTEGER,
  ADD COLUMN IF NOT EXISTS "resumeUploadedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "settingsJson" TEXT DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "state" TEXT,
  ADD COLUMN IF NOT EXISTS "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "twoFactorMethod" TEXT NOT NULL DEFAULT 'email_otp';

-- Sync emailVerified from legacy isVerified column if present
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'CandidateAccount' AND column_name = 'isVerified'
  ) THEN
    UPDATE "CandidateAccount"
    SET "emailVerified" = true,
        "emailVerifiedAt" = COALESCE("emailVerifiedAt", NOW())
    WHERE "isVerified" = true AND "emailVerified" = false;
  END IF;
END $$;

-- 2. CandidateInvoice missing columns
ALTER TABLE "CandidateInvoice"
  ADD COLUMN IF NOT EXISTS "emailError" TEXT,
  ADD COLUMN IF NOT EXISTS "emailSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "emailStatus" TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS "packageId" TEXT,
  ADD COLUMN IF NOT EXISTS "pdfUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "razorpayOrderId" TEXT,
  ADD COLUMN IF NOT EXISTS "razorpayPaymentId" TEXT;

-- 3. CandidateMessage missing columns
ALTER TABLE "CandidateMessage"
  ADD COLUMN IF NOT EXISTS "link" TEXT,
  ADD COLUMN IF NOT EXISTS "type" TEXT NOT NULL DEFAULT 'message';

-- 4. Interview missing columns & nullable updates
ALTER TABLE "Interview"
  ADD COLUMN IF NOT EXISTS "address" TEXT,
  ADD COLUMN IF NOT EXISTS "candidateApplicationId" TEXT,
  ADD COLUMN IF NOT EXISTS "candidateResponse" TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS "candidateResponseNote" TEXT,
  ADD COLUMN IF NOT EXISTS "interviewerName" TEXT,
  ADD COLUMN IF NOT EXISTS "meetingLink" TEXT,
  ADD COLUMN IF NOT EXISTS "mode" TEXT,
  ADD COLUMN IF NOT EXISTS "notes" TEXT,
  ALTER COLUMN "candidateId" DROP NOT NULL,
  ALTER COLUMN "interviewerId" DROP NOT NULL;

-- 5. Missing mobile tables
CREATE TABLE IF NOT EXISTS "CandidateResume" (
  "id" TEXT NOT NULL,
  "candidateAccountId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "fileType" TEXT NOT NULL,
  "fileSize" INTEGER NOT NULL,
  "storageKey" TEXT NOT NULL,
  "parsingStatus" TEXT NOT NULL DEFAULT 'pending',
  "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CandidateResume_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CandidateSkill" (
  "id" TEXT NOT NULL,
  "candidateAccountId" TEXT NOT NULL,
  "skillName" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'manual',
  "verifiedByUser" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CandidateSkill_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CandidateEducation" (
  "id" TEXT NOT NULL,
  "candidateAccountId" TEXT NOT NULL,
  "educationLevel" TEXT NOT NULL,
  "degree" TEXT NOT NULL,
  "specialization" TEXT,
  "institutionName" TEXT NOT NULL,
  "gradingType" TEXT NOT NULL DEFAULT 'CGPA',
  "gradeValue" TEXT,
  "yearOfPassing" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CandidateEducation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CandidateExperience" (
  "id" TEXT NOT NULL,
  "candidateAccountId" TEXT NOT NULL,
  "companyName" TEXT NOT NULL,
  "jobTitle" TEXT NOT NULL,
  "employmentType" TEXT,
  "department" TEXT,
  "startDate" TEXT NOT NULL,
  "endDate" TEXT,
  "currentlyWorking" BOOLEAN NOT NULL DEFAULT false,
  "salary" TEXT,
  "jobDescription" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CandidateExperience_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CandidateOtp" (
  "id" TEXT NOT NULL,
  "candidateAccountId" TEXT NOT NULL,
  "purpose" TEXT NOT NULL,
  "targetEmail" TEXT NOT NULL,
  "otpHash" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 5,
  "used" BOOLEAN NOT NULL DEFAULT false,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CandidateOtp_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DeviceToken" (
  "id" TEXT NOT NULL,
  "token" TEXT NOT NULL,
  "platform" TEXT NOT NULL DEFAULT 'android',
  "candidateAccountId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DeviceToken_pkey" PRIMARY KEY ("id")
);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS "CandidateResume_candidateAccountId_uploadedAt_idx" ON "CandidateResume"("candidateAccountId", "uploadedAt");
CREATE INDEX IF NOT EXISTS "CandidateSkill_candidateAccountId_idx" ON "CandidateSkill"("candidateAccountId");
CREATE UNIQUE INDEX IF NOT EXISTS "CandidateSkill_candidateAccountId_skillName_key" ON "CandidateSkill"("candidateAccountId", "skillName");
CREATE INDEX IF NOT EXISTS "CandidateEducation_candidateAccountId_yearOfPassing_idx" ON "CandidateEducation"("candidateAccountId", "yearOfPassing");
CREATE INDEX IF NOT EXISTS "CandidateExperience_candidateAccountId_createdAt_idx" ON "CandidateExperience"("candidateAccountId", "createdAt");
CREATE INDEX IF NOT EXISTS "CandidateOtp_candidateAccountId_purpose_createdAt_idx" ON "CandidateOtp"("candidateAccountId", "purpose", "createdAt");
CREATE UNIQUE INDEX IF NOT EXISTS "DeviceToken_token_key" ON "DeviceToken"("token");
CREATE INDEX IF NOT EXISTS "DeviceToken_candidateAccountId_idx" ON "DeviceToken"("candidateAccountId");
CREATE UNIQUE INDEX IF NOT EXISTS "CandidateInvoice_razorpayPaymentId_key" ON "CandidateInvoice"("razorpayPaymentId");
CREATE INDEX IF NOT EXISTS "Interview_candidateApplicationId_scheduledAt_status_idx" ON "Interview"("candidateApplicationId", "scheduledAt", "status");
CREATE INDEX IF NOT EXISTS "Interview_requirementId_scheduledAt_status_idx" ON "Interview"("requirementId", "scheduledAt", "status");

-- 7. Foreign keys (idempotent)
DO $$ BEGIN
  ALTER TABLE "Interview" ADD CONSTRAINT "Interview_candidateApplicationId_fkey" FOREIGN KEY ("candidateApplicationId") REFERENCES "CandidateApplication"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "CandidateResume" ADD CONSTRAINT "CandidateResume_candidateAccountId_fkey" FOREIGN KEY ("candidateAccountId") REFERENCES "CandidateAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "CandidateSkill" ADD CONSTRAINT "CandidateSkill_candidateAccountId_fkey" FOREIGN KEY ("candidateAccountId") REFERENCES "CandidateAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "CandidateEducation" ADD CONSTRAINT "CandidateEducation_candidateAccountId_fkey" FOREIGN KEY ("candidateAccountId") REFERENCES "CandidateAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "CandidateExperience" ADD CONSTRAINT "CandidateExperience_candidateAccountId_fkey" FOREIGN KEY ("candidateAccountId") REFERENCES "CandidateAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "CandidateOtp" ADD CONSTRAINT "CandidateOtp_candidateAccountId_fkey" FOREIGN KEY ("candidateAccountId") REFERENCES "CandidateAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  ALTER TABLE "DeviceToken" ADD CONSTRAINT "DeviceToken_candidateAccountId_fkey" FOREIGN KEY ("candidateAccountId") REFERENCES "CandidateAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN null; END $$;

