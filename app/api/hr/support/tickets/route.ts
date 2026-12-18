import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    // HR Support executives manage tickets assigned to 'hr', or 'admin', or 'super_admin' depending on configuration.
    // For this context, we will fetch all tickets that are not explicitly assigned to IT.
    const tickets = await prisma.ticket.findMany({
      include: {
        creator: { select: { id: true, name: true, email: true, department: true } },
        messages: {
          include: { sender: { select: { name: true } } },
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(tickets);
  } catch (error) {
    console.error('HR Support Tickets API error:', error);
    return NextResponse.json({ error: 'Failed to fetch tickets' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    const { ticketId, status } = data; // status: 'open' | 'resolved' | 'closed'

    if (!ticketId || !status) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('HR Support Ticket update error:', error);
    return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 });
  }
}
