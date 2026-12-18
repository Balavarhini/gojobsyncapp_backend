import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const bug = await prisma.bug.update({
      where: { id },
      data: body
    });

    return NextResponse.json(bug);
  } catch (error) {
    console.error('Error updating bug:', error);
    return NextResponse.json({ error: 'Failed to update bug' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    
    await prisma.bug.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting bug:', error);
    return NextResponse.json({ error: 'Failed to delete bug' }, { status: 500 });
  }
}
