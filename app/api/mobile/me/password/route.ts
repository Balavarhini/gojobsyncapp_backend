import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { logSecurityEvent } from '@/lib/auditLog';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { revokeMobileRefreshSessions } from '@/lib/mobileSession';
import { firstZodError, mobileChangePasswordSchema } from '@/lib/mobileValidation';

async function verifyStoredPassword(plain: string, stored: string | null | undefined): Promise<boolean> {
  if (!stored) return false;
  if (stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')) {
    const normalized = stored.startsWith('$2y$') ? `$2b$${stored.slice(4)}` : stored;
    return bcrypt.compare(plain, normalized);
  }
  return stored === plain;
}

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const rawBody = await req.json().catch(() => ({}));
  const parsed = mobileChangePasswordSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: firstZodError(parsed.error) }, { status: 400 });
  }
  const { currentPassword, newPassword } = parsed.data;

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: { id: true, password: true },
  });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const valid = await verifyStoredPassword(String(currentPassword), account.password);
  if (!valid) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
  }

  const hashed = await bcrypt.hash(String(newPassword), 12);
  await (prisma as any).candidateAccount.update({
    where: { id: who.id },
    data: { password: hashed },
  });
  await revokeMobileRefreshSessions({ candidateId: who.id });
  await logSecurityEvent({
    actorId: who.id,
    actorRole: 'candidate',
    action: 'password_changed',
    req,
  });

  return NextResponse.json({ ok: true, message: 'Password updated successfully.' });
}
