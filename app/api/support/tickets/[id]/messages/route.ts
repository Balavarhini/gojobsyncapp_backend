import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const data = await request.json();

    if (!data.senderId || !data.message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const message = await prisma.ticketMessage.create({
      data: {
        ticketId: id,
        senderId: data.senderId,
        message: data.message,
      },
      include: {
        sender: { select: { name: true, role: true, avatar: true } }
      }
    });

    // Optionally update ticket status if someone replies
    await prisma.ticket.update({
      where: { id },
      data: { updatedAt: new Date() }
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error('Error adding ticket message:', error);
    return NextResponse.json({ error: 'Failed to add message' }, { status: 500 });
  }
}
