import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const ticketId = (await params).id;
    const { message, senderId } = await request.json();

    if (!message || !senderId) {
      return NextResponse.json({ error: 'Missing message or senderId' }, { status: 400 });
    }

    const newMessage = await prisma.ticketMessage.create({
      data: {
        ticketId,
        senderId,
        message
      },
      include: {
        sender: { select: { name: true } }
      }
    });

    // Optionally update ticket timestamp or status here
    // await prisma.ticket.update({ where: { id: ticketId }, data: { updatedAt: new Date() } });

    return NextResponse.json(newMessage);
  } catch (error) {
    console.error('Failed to add message to ticket:', error);
    return NextResponse.json({ error: 'Failed to add message' }, { status: 500 });
  }
}
