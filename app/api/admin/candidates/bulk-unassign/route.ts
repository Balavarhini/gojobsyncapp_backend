import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { ids } = await req.json();

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Candidate IDs are required' }, { status: 400 });
    }

    const result = await prisma.candidate.updateMany({
      where: { id: { in: ids } },
      data: {
        assignedSupportId: null,
        assignedById: null
      } as any
    });

    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    console.error('Error bulk unassigning candidates:', error);
    return NextResponse.json({ error: 'Failed to unassign candidates' }, { status: 500 });
  }
}
