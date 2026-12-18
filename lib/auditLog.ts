import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';

export function getClientIp(req?: NextRequest | null): string | null {
  if (!req) return null;
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.headers.get('x-real-ip') || null;
}

export async function logSecurityEvent(params: {
  actorId?: string | null;
  actorRole: 'candidate' | 'company' | 'system';
  action: string;
  details?: string;
  req?: NextRequest | null;
}): Promise<void> {
  try {
    const id = crypto.randomUUID();
    const ipAddress = getClientIp(params.req);
    await prisma.$executeRaw`
      INSERT INTO "SecurityAuditLog" ("id", "actorId", "actorRole", "action", "details", "ipAddress")
      VALUES (${id}, ${params.actorId || null}, ${params.actorRole}, ${params.action}, ${params.details || null}, ${ipAddress})
    `;
  } catch (err) {
    console.error('SecurityAuditLog write failed:', err);
  }
}

