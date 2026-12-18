import { NextRequest, NextResponse } from 'next/server';
import { POST as webRegister } from '@/app/api/candidate-auth/register/route';

// POST /api/mobile/v1/auth/register  { name, email, phone, password } -> { requiresEmailVerification, email, message }
export async function POST(req: NextRequest) {
  const res = await webRegister(req);
  if (!res.ok) return res;
  const payload = await res.json();
  if (payload?.requiresEmailVerification) {
    return NextResponse.json(payload, { status: 201 });
  }
  const token = res.cookies.get('candidate_token')?.value;
  if (!token) return NextResponse.json({ error: 'Registration failed' }, { status: 500 });
  const { resumeUrl, ...rest } = payload;
  return NextResponse.json({ token, candidate: { ...rest, hasResume: !!resumeUrl } }, { status: 201 });
}
