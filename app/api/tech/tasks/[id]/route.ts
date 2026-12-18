import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const task = await prisma.projectTask.update({
      where: { id },
      data: body
    });

    return NextResponse.json(task);
  } catch (error) {
    console.error('Error updating project task:', error);
    return NextResponse.json({ error: 'Failed to update project task' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    
    await prisma.projectTask.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting project task:', error);
    return NextResponse.json({ error: 'Failed to delete project task' }, { status: 500 });
  }
}
