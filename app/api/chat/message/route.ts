import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireCandidate } from '@/lib/mobileBridge';
import { ensureRagSchema } from '@/lib/ragDb';
import { generateGroundedRagResponse } from '@/lib/ragService';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const who = await requireCandidate(req);
  if ('error' in who) return who.error;

  if (!checkRateLimit(`chat_msg:${who.id}`, 30, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many chat requests. Please wait a few minutes.' },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const message = String(body?.message || '').trim();
  if (!message) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
  }
  if (message.length > 2000) {
    return NextResponse.json({ error: 'Message is too long (max 2000 characters).' }, { status: 400 });
  }

  await ensureRagSchema();

  // Get or create the candidate's active conversation
  let convId = String(body?.conversationId || '').trim();
  if (convId) {
    const owned = (await prisma.$queryRawUnsafe(
      `SELECT id FROM chatbot_conversations WHERE id = $1 AND candidate_account_id = $2`,
      convId,
      who.id
    )) as Array<{ id: string }>;
    if (owned.length === 0) convId = '';
  }

  if (!convId) {
    const existing = (await prisma.$queryRawUnsafe(
      `SELECT id FROM chatbot_conversations WHERE candidate_account_id = $1 ORDER BY updated_at DESC LIMIT 1`,
      who.id
    )) as Array<{ id: string }>;
    if (existing.length > 0) {
      convId = existing[0].id;
    } else {
      convId = `conv_${crypto.randomUUID()}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO chatbot_conversations (id, candidate_account_id, title) VALUES ($1, $2, $3)`,
        convId,
        who.id,
        'GoJobSync AI Career Assistant'
      );
    }
  }

  const recentHistory = (await prisma.$queryRawUnsafe(
    `SELECT role, content FROM chatbot_messages
     WHERE conversation_id = $1 AND candidate_account_id = $2
     ORDER BY created_at DESC LIMIT 6`,
    convId,
    who.id
  )) as Array<{ role: string; content: string }>;

  const userMsgId = `msg_${crypto.randomUUID()}`;
  await prisma.$executeRawUnsafe(
    `INSERT INTO chatbot_messages (id, conversation_id, candidate_account_id, role, content) VALUES ($1, $2, $3, 'user', $4)`,
    userMsgId,
    convId,
    who.id,
    message
  );

  const rag = await generateGroundedRagResponse({
    candidateId: who.id,
    question: message,
    history: [...recentHistory].reverse(),
  });

  const aiMsgId = `msg_${crypto.randomUUID()}`;
  await prisma.$executeRawUnsafe(
    `INSERT INTO chatbot_messages (id, conversation_id, candidate_account_id, role, content, category, sources)
     VALUES ($1, $2, $3, 'assistant', $4, $5, $6::jsonb)`,
    aiMsgId,
    convId,
    who.id,
    rag.reply,
    rag.category,
    JSON.stringify(rag.sources)
  );

  await prisma.$executeRawUnsafe(
    `UPDATE chatbot_conversations SET updated_at = NOW() WHERE id = $1`,
    convId
  );

  return NextResponse.json({
    conversationId: convId,
    userMessage: {
      id: userMsgId,
      role: 'user',
      content: message,
      createdAt: new Date().toISOString(),
    },
    assistantMessage: {
      id: aiMsgId,
      role: 'assistant',
      content: rag.reply,
      category: rag.category,
      sources: rag.sources,
      jobMatches: rag.jobMatches || [],
      createdAt: new Date().toISOString(),
    },
  });
}

