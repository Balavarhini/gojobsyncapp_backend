import crypto from 'crypto';
import { SignJWT } from 'jose';
import { getCandidateJwtSecret, invalidateCandidateSessions } from '@/lib/auth';
import { prisma } from '@/lib/db';

const ACCESS_TTL = '15m';
const REFRESH_TTL_DAYS = 30;

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export async function signCandidateAccessToken(candidate: {
  id: string;
  email: string;
  name?: string | null;
}) {
  return new SignJWT({
    candidateId: candidate.id,
    email: candidate.email,
    name: candidate.name || undefined,
    role: 'candidate',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TTL)
    .sign(getCandidateJwtSecret());
}

export async function issueMobileSessionTokens(candidate: {
  id: string;
  email: string;
  name?: string | null;
}): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
  const accessToken = await signCandidateAccessToken(candidate);
  const refreshToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(refreshToken);
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.$executeRaw`
    INSERT INTO "MobileRefreshSession" ("id", "candidateAccountId", "tokenHash", "expiresAt")
    VALUES (${id}, ${candidate.id}, ${tokenHash}, ${expiresAt})
  `;

  return { accessToken, refreshToken, expiresIn: 15 * 60 };
}

export async function rotateMobileRefreshToken(
  rawRefreshToken: string
): Promise<{ accessToken: string; refreshToken: string; expiresIn: number; candidateId: string } | null> {
  const tokenHash = hashToken(rawRefreshToken);
  const rows = await prisma.$queryRaw<
    Array<{ id: string; candidateAccountId: string; expiresAt: Date; revokedAt: Date | null }>
  >`
    SELECT "id", "candidateAccountId", "expiresAt", "revokedAt"
    FROM "MobileRefreshSession"
    WHERE "tokenHash" = ${tokenHash}
    LIMIT 1
  `;

  const row = rows[0];
  if (!row || row.revokedAt || new Date(row.expiresAt).getTime() <= Date.now()) {
    return null;
  }

  // Revoke used refresh token immediately (rotation)
  await prisma.$executeRaw`
    UPDATE "MobileRefreshSession"
    SET "revokedAt" = ${new Date()}
    WHERE "id" = ${row.id}
  `;

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: row.candidateAccountId },
    select: { id: true, email: true, name: true },
  });
  if (!account) return null;

  const next = await issueMobileSessionTokens(account);
  return { ...next, candidateId: account.id };
}

export async function revokeMobileRefreshSessions(params: {
  refreshToken?: string | null;
  candidateId?: string | null;
}): Promise<void> {
  if (params.refreshToken) {
    const tokenHash = hashToken(params.refreshToken);
    await prisma.$executeRaw`
      UPDATE "MobileRefreshSession"
      SET "revokedAt" = ${new Date()}
      WHERE "tokenHash" = ${tokenHash} AND "revokedAt" IS NULL
    `;
  }
  if (params.candidateId) {
    await prisma.$executeRaw`
      UPDATE "MobileRefreshSession"
      SET "revokedAt" = ${new Date()}
      WHERE "candidateAccountId" = ${params.candidateId} AND "revokedAt" IS NULL
    `;
    await invalidateCandidateSessions(params.candidateId);
  }
}

