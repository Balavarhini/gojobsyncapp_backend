import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { ingestKnowledgeDocument } from '@/lib/ragService';
import { extractTextFromFile } from '@/lib/resumeParser';

const ADMIN_ROLES = ['admin', 'ADMIN', 'superadmin', 'SUPERADMIN'];

export async function POST(req: NextRequest) {
  const auth = await verifyUserAuth(req, ADMIN_ROLES);
  if (!auth.success) return auth.response!;

  const contentType = req.headers.get('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json({ error: 'Invalid multipart form data.' }, { status: 400 });
    }
    const file = form.get('file') as File | null;
    const title = String(form.get('title') || file?.name || '').trim();
    const category = String(form.get('category') || 'general').trim();
    const isApproved = String(form.get('isApproved') ?? 'true') !== 'false';

    if (!file || !title) {
      return NextResponse.json({ error: 'File and title are required.' }, { status: 400 });
    }

    const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'docx', 'doc'].includes(ext)) {
      return NextResponse.json({ error: 'Only PDF, DOC, and DOCX files are supported.' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const { text, scanned } = await extractTextFromFile(buf, ext === 'pdf' ? 'pdf' : ext === 'docx' ? 'docx' : 'doc');
    if (scanned || !text.trim()) {
      return NextResponse.json(
        { error: 'Could not extract selectable text from this document.' },
        { status: 400 }
      );
    }

    const res = await ingestKnowledgeDocument({
      title,
      category,
      sourceType: `file_${ext}`,
      content: text,
      isApproved,
      createdBy: auth.data?.email || auth.data?.userId,
    });

    return NextResponse.json({ ok: true, ...res }, { status: 201 });
  }

  const body = await req.json().catch(() => ({}));
  const title = String(body?.title || '').trim();
  const category = String(body?.category || 'general').trim();
  const content = String(body?.content || '').trim();
  const isApproved = body?.isApproved !== false;

  if (!title || !content) {
    return NextResponse.json(
      { error: 'Document title and content are required.' },
      { status: 400 }
    );
  }

  const res = await ingestKnowledgeDocument({
    id: body?.id ? String(body.id) : undefined,
    title,
    category,
    sourceType: String(body?.sourceType || 'admin_upload'),
    content,
    isApproved,
    createdBy: auth.data?.email || auth.data?.userId,
  });

  return NextResponse.json({ ok: true, ...res }, { status: 201 });
}
