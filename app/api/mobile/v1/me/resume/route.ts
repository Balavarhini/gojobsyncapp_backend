import { NextRequest, NextResponse } from 'next/server';
import { POST as webUpload } from '@/app/api/upload/resume/route';
import { requireCandidate } from '@/lib/mobileApi';

export const maxDuration = 30;

// POST multipart { file }  (PDF/DOC/DOCX, max 5 MB) -> { name, extractedData: { skillsArr, email, phone } }
// Re-uses the website's upload + PDF parsing, but the candidate id comes from the token.
export async function POST(req: NextRequest) {
  const auth = await requireCandidate(req);
  if ('error' in auth) return auth.error;

  let form: FormData;
  try { form = await req.formData(); }
  catch { return NextResponse.json({ error: 'Send the file as multipart form data.' }, { status: 400 }); }
  form.set('candidateId', auth.candidateId);

  const headers = new Headers();
  const authz = req.headers.get('authorization');
  if (authz) headers.set('authorization', authz);

  const res = await webUpload(new NextRequest(req.url, { method: 'POST', headers, body: form }));
  if (!res.ok) return res;
  const data = await res.json();
  return NextResponse.json({ name: data.name, extractedData: data.extractedData }); // never echo the data URI back
}
