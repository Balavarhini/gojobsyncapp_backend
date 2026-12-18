import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { ensureRagSchema } from '@/lib/ragDb';
import { ingestKnowledgeDocument } from '@/lib/ragService';

const ADMIN_ROLES = ['admin', 'ADMIN', 'superadmin', 'SUPERADMIN'];

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const { id } = await context.params;
  await ensureRagSchema();

  const rows = (await prisma.$queryRawUnsafe(
    `SELECT id, title, category, source_type AS "sourceType", content, is_approved AS "isApproved", created_by AS "createdBy"
     FROM knowledge_documents WHERE id = $1`,
    id
  )) as Array<any>;

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const doc = rows[0];
  const res = await ingestKnowledgeDocument({
    id: doc.id,
    title: doc.title,
    category: doc.category,
    sourceType: doc.sourceType,
    content: doc.content,
    isApproved: doc.isApproved,
    createdBy: doc.createdBy || auth.data?.email,
  });

  return NextResponse.json({ ok: true, ...res });
}

