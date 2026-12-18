CREATE TABLE IF NOT EXISTS "user_entitlements" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'web',
  "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active',
  "transactionId" TEXT,
  "mockInterviewsUsed" INTEGER NOT NULL DEFAULT 0,
  "hrContactsUsed" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "idx_user_entitlements_user" ON "user_entitlements" ("userId", "status", "expiresAt" DESC);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_user_entitlements_tx" ON "user_entitlements" ("transactionId") WHERE "transactionId" IS NOT NULL;
ALTER TABLE "user_entitlements" ENABLE ROW LEVEL SECURITY;

