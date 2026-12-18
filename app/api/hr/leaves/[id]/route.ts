import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { status } = await request.json();

    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const leave = await prisma.leaveRequest.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: { name: true }
        }
      }
    });

    // Notify the user about their leave status
    await prisma.notification.create({
      data: {
        userId: leave.userId,
        title: 'Leave Request Update',
        message: `Your leave request for ${leave.startDate} to ${leave.endDate} has been ${status}.`,
        type: status === 'approved' ? 'success' : 'error',
      }
    });

    return NextResponse.json(leave);
  } catch (error) {
    console.error('Error updating leave:', error);
    return NextResponse.json({ error: 'Failed to update leave request' }, { status: 500 });
  }
}
