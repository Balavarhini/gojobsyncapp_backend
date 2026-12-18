import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { ensureRagSchema } from '@/lib/ragDb';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { id } = await context.params;
  await ensureRagSchema();

  const convs = (await prisma.$queryRawUnsafe(
    `SELECT id, title, created_at AS "createdAt", updated_at AS "updatedAt"
     FROM chatbot_conversations
     WHERE id = $1 AND candidate_account_id = $2`,
    id,
    who.id
  )) as Array<{ id: string; title: string; createdAt: string; updatedAt: string }>;

  if (convs.length === 0) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  }

  const messages = (await prisma.$queryRawUnsafe(
    `SELECT id, role, content, category, sources, created_at AS "createdAt"
     FROM chatbot_messages
     WHERE conversation_id = $1 AND candidate_account_id = $2
     ORDER BY created_at ASC`,
    id,
    who.id
  )) as Array<any>;

  return NextResponse.json({ conversation: convs[0], messages });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  const { id } = await context.params;
  await ensureRagSchema();

  const deleted = await prisma.$executeRawUnsafe(
    `DELETE FROM chatbot_conversations WHERE id = $1 AND candidate_account_id = $2`,
    id,
    who.id
  );

  if (!deleted) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

