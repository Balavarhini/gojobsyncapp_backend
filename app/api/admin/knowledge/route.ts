import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { ensureRagSchema } from '@/lib/ragDb';
import { ensureDefaultKnowledgeSeeded } from '@/lib/ragService';

const ADMIN_ROLES = ['admin', 'ADMIN', 'superadmin', 'SUPERADMIN'];

export async function GET(req: NextRequest) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  await ensureRagSchema();
  await ensureDefaultKnowledgeSeeded();

  const docs = (await prisma.$queryRawUnsafe(`
    SELECT d.id, d.title, d.category, d.source_type AS "sourceType",
           d.is_approved AS "isApproved", d.created_by AS "createdBy",
           d.created_at AS "createdAt", d.updated_at AS "updatedAt",
           COUNT(c.id)::int AS "chunkCount"
    FROM knowledge_documents d
    LEFT JOIN knowledge_chunks c ON c.document_id = d.id
    GROUP BY d.id
    ORDER BY d.updated_at DESC
  `)) as Array<any>;

  return NextResponse.json({ documents: docs });
}

