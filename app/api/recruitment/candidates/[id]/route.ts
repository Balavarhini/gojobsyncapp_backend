import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Next.js 15 requires awaiting params
    const resolvedParams = await params;
    const { id } = resolvedParams;
    
    const body = await req.json();
    const { appliedFor, status } = body;

    if (appliedFor === undefined || !status) {
      return NextResponse.json({ error: 'Missing appliedFor or status' }, { status: 400 });
    }

    const updatedCandidate = await prisma.candidate.update({
      where: { id },
      data: {
        appliedFor,
        status,
      },
      include: {
        requirement: { select: { title: true } }
      }
    });

    return NextResponse.json(updatedCandidate);
  } catch (error: any) {
    console.error('Failed to update candidate:', error);
    return NextResponse.json({ error: 'Failed to update candidate', details: error.message }, { status: 500 });
  }
}
