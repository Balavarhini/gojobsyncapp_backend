import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const candidateId = req.nextUrl.searchParams.get('candidateId');
    if (!candidateId) {
      return NextResponse.json({ error: 'candidateId required' }, { status: 400 });
    }

    const account = await prisma.candidateAccount.findUnique({
      where: { id: candidateId },
      select: { atsScore: true, atsFeedback: true },
    });

    if (!account) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    return NextResponse.json({ atsScore: account.atsScore, atsFeedback: account.atsFeedback });
  } catch (error: any) {
    console.error('[resume/result]', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

