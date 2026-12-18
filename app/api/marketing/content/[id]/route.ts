import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { status } = await request.json();

    if (!['draft', 'review', 'published'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const task = await prisma.contentTask.update({
      where: { id },
      data: { status }
    });

    return NextResponse.json(task);
  } catch (error) {
    console.error('Error updating content task:', error);
    return NextResponse.json({ error: 'Failed to update content task' }, { status: 500 });
  }
}
