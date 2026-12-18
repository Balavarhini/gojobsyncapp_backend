import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const auth = await requireRole(req, 'candidate');
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const requestedId = searchParams.get('candidateAccountId');
  if (requestedId && requestedId !== auth.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const candidateId = auth.id;
  const markRead = searchParams.get('markRead') === 'true';

  try {
    if (markRead) {
      await prisma.candidateMessage.updateMany({
        where: { candidateAccountId: candidateId, sender: 'hr', isRead: false },
        data: { isRead: true }
      });
    }

    const messages = await prisma.candidateMessage.findMany({
      where: { candidateAccountId: candidateId },
      orderBy: { sentAt: 'asc' }
    });
    return NextResponse.json(messages);
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(req, 'candidate');
    if ('error' in auth) return auth.error;

    const { message, candidateAccountId: requestedId } = await req.json();
    if (requestedId && requestedId !== auth.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const candidateAccountId = auth.id;
    if (!message) return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });

    const newMsg = await prisma.candidateMessage.create({
      data: {
        candidateAccountId: candidateAccountId,
        message,
        sender: 'candidate'
      },
      include: {
        candidateAccount: { select: { name: true } }
      }
    });
    
    // Notify all super admins about the new message
    const superAdmins = await prisma.user.findMany({
      where: { role: 'super_admin' },
      select: { id: true }
    });

    if (superAdmins.length > 0) {
      await prisma.notification.createMany({
        data: superAdmins.map(admin => ({
          userId: admin.id,
          title: 'New Candidate Message',
          message: `${newMsg.candidateAccount.name} sent a message: "${message.substring(0, 40)}${message.length > 40 ? '...' : ''}"`,
          type: 'info',
          link: '/crm/candidate-messages'
        }))
      });
    }

    return NextResponse.json(newMsg);
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
  }
}
