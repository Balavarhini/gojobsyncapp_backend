import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const interviews = await prisma.interview.findMany({
      orderBy: { scheduledAt: 'asc' },
      include: {
        candidate: { select: { name: true, phone: true } },
        requirement: { 
          select: { title: true, client: { select: { companyName: true } } } 
        }
      }
    });

    // Also need to get users who can be interviewers
    const interviewers = await prisma.user.findMany({
      where: { role: { in: ['interviewer', 'tech', 'super_admin'] } },
      select: { id: true, name: true, email: true }
    });

    return NextResponse.json({ interviews, interviewers });
  } catch (error) {
    console.error('Interviews API error:', error);
    return NextResponse.json({ error: 'Failed to fetch interviews' }, { status: 500 });
  }
}
