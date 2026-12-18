import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
  }

  // Attempt fetch with resilient 1-time retry for pooler resilience
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const notifications = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      return NextResponse.json(notifications);
    } catch (error: any) {
      if (attempt === 1) {
        // Short pause before retry to allow pooler reconnect
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      console.warn('Database temporarily unreachable for notifications, returning safe fallback:', error.message || error);
      return NextResponse.json([], { status: 200, headers: { 'x-db-fallback': 'true' } });
    }
  }

  return NextResponse.json([]);
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    const { notificationId, markAllRead, userId } = data;

    if (markAllRead && userId) {
      await prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    if (!notificationId) {
      return NextResponse.json({ error: 'Notification ID required' }, { status: 400 });
    }

    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const userId = searchParams.get('userId');
    const clearAll = searchParams.get('clearAll');

    if (clearAll === 'true' && userId) {
      await prisma.notification.deleteMany({
        where: { userId },
      });
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ error: 'Notification ID required' }, { status: 400 });
    }

    await prisma.notification.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return NextResponse.json({ error: 'Failed to delete notification' }, { status: 500 });
  }
}
