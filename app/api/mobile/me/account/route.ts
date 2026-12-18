import bcrypt from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { logSecurityEvent } from '@/lib/auditLog';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { revokeMobileRefreshSessions } from '@/lib/mobileSession';
import { deletePdfFromSupabaseStorage, deleteStorageObject } from '@/lib/supabaseStorage';

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { action } = await req.json().catch(() => ({}));
  if (action === 'logout_all') {
    await (prisma as any).candidateAccount.update({
      where: { id: who.id },
      data: { lastLogoutAllAt: new Date() },
    });
    await revokeMobileRefreshSessions({ candidateId: who.id });
    await logSecurityEvent({ actorId: who.id, actorRole: 'candidate', action: 'logout_all', req });
    return NextResponse.json({ ok: true, message: 'Signed out from all other sessions.' });
  }
  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { password } = await req.json().catch(() => ({}));
  if (!password) {
    return NextResponse.json({ error: 'Password is required to delete your account.' }, { status: 400 });
  }

  const account = await (prisma as any).candidateAccount.findUnique({
    where: { id: who.id },
    select: {
      id: true,
      password: true,
      resumePath: true,
      photoPath: true,
      resumes: { select: { storageKey: true } },
    },
  });
  if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const valid = await bcrypt.compare(String(password), account.password);
  if (!valid) {
    return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  // Clean up stored files and refresh sessions
  if (account.resumePath) await deletePdfFromSupabaseStorage(account.resumePath).catch(() => {});
  for (const r of account.resumes || []) {
    if (r.storageKey) await deletePdfFromSupabaseStorage(r.storageKey).catch(() => {});
  }
  if (account.photoPath) await deleteStorageObject('avatars', account.photoPath).catch(() => {});
  await revokeMobileRefreshSessions({ candidateId: who.id });
  await (prisma as any).candidateAccount.delete({ where: { id: who.id } });
  await logSecurityEvent({
    actorId: who.id,
    actorRole: 'candidate',
    action: 'account_deleted',
    req,
  });
  return NextResponse.json({ ok: true });
}

