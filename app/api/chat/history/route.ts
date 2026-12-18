import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { ensureRagSchema } from '@/lib/ragDb';

export async function GET(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  await ensureRagSchema();

  const convs = (await prisma.$queryRawUnsafe(
    `SELECT id, title, created_at AS "createdAt", updated_at AS "updatedAt"
     FROM chatbot_conversations
     WHERE candidate_account_id = $1
     ORDER BY updated_at DESC
     LIMIT 1`,
    who.id
  )) as Array<{ id: string; title: string; createdAt: string; updatedAt: string }>;

  if (convs.length === 0) {
    return NextResponse.json({ conversationId: null, messages: [] });
  }

  const conv = convs[0];
  const messages = (await prisma.$queryRawUnsafe(
    `SELECT id, role, content, category, sources, created_at AS "createdAt"
     FROM chatbot_messages
     WHERE conversation_id = $1 AND candidate_account_id = $2
     ORDER BY created_at ASC
     LIMIT 100`,
    conv.id,
    who.id
  )) as Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    category: string | null;
    sources: any;
    createdAt: string;
  }>;

  return NextResponse.json({
    conversationId: conv.id,
    messages,
  });
}

export async function DELETE(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  await ensureRagSchema();
  await prisma.$executeRawUnsafe(
    `DELETE FROM chatbot_conversations WHERE candidate_account_id = $1`,
    who.id
  );

  return NextResponse.json({ ok: true });
}

