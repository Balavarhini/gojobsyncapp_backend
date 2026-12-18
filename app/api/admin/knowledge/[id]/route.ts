import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { ensureRagSchema } from '@/lib/ragDb';
import { ingestKnowledgeDocument } from '@/lib/ragService';

const ADMIN_ROLES = ['admin', 'ADMIN', 'superadmin', 'SUPERADMIN'];

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const title = String(body?.title || '').trim();
  const category = String(body?.category || 'general').trim();
  const content = String(body?.content || '').trim();
  const isApproved = body?.isApproved !== false;

  if (!title || !content) {
    return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
  }

  const res = await ingestKnowledgeDocument({
    id,
    title,
    category,
    sourceType: String(body?.sourceType || 'admin_update'),
    content,
    isApproved,
    createdBy: auth.data?.email || auth.data?.userId,
  });

  return NextResponse.json({ ok: true, ...res });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const { id } = await context.params;
  await ensureRagSchema();

  const deleted = await prisma.$executeRawUnsafe(
    `DELETE FROM knowledge_documents WHERE id = $1`,
    id
  );
  if (!deleted) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

