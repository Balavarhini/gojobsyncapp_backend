CREATE TABLE IF NOT EXISTS "JobReport" (
  "id" TEXT PRIMARY KEY,
  "jobRequirementId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "candidateAccountId" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "details" TEXT,
  "status" TEXT NOT NULL DEFAULT 'open',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "idx_job_report_job" ON "JobReport" ("jobRequirementId");
ALTER TABLE "JobReport" ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS "CandidateBlockedCompany" (
  "id" TEXT PRIMARY KEY,
  "candidateAccountId" TEXT NOT NULL,
  "companyName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("candidateAccountId", "companyName")
);
ALTER TABLE "CandidateBlockedCompany" ENABLE ROW LEVEL SECURITY;

