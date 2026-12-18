import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const resumes = await prisma.candidateAccount.findMany({
      where: {
        resumeUrl: { not: null }
      },
      select: {
        id: true,
        name: true,
        email: true,
        skills: true,
        experience: true,
        location: true,
        resumeUrl: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });
    
    // We can also fetch from Candidate model if needed, but usually candidates who "upload" resumes 
    // are in the CandidateAccount portal. Let's just return these for now.
    
    return NextResponse.json(resumes);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
