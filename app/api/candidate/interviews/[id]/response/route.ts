import { NextRequest, NextResponse } from 'next/server';
import { requireCandidate } from '@/lib/mobileApi';
import { sendEmail } from '@/lib/mail';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireCandidate(req);
    if ('error' in auth) return auth.error;
    const { id } = await params;
    const body = await req.json();
    const response = body?.response;
    const note = typeof body?.note === 'string' ? body.note.trim() : '';
    if (!['accepted', 'request_reschedule'].includes(response)) {
      return NextResponse.json({ error: 'Choose accept or request reschedule.' }, { status: 400 });
    }

    const interview = await prisma.interview.findUnique({
      where: { id },
      include: {
        candidateApplication: {
          select: { candidateAccountId: true },
        },
        requirement: {
          select: {
            title: true,
            client: { select: { companyName: true, email: true } },
          },
        },
      },
    });
    if (!interview || interview.candidateApplication?.candidateAccountId !== auth.candidateId) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }
    if (interview.status !== 'scheduled') {
      return NextResponse.json({ error: 'This interview is no longer active.' }, { status: 409 });
    }

    const updated = await prisma.interview.update({
      where: { id },
      data: { candidateResponse: response, candidateResponseNote: note || null },
    });
    if (interview.requirement.client.email) {
      const requestText = response === 'accepted'
        ? 'accepted the interview invitation'
        : `requested a reschedule${note ? `: ${note}` : ''}`;
      const emailResult = await sendEmail({
        to: interview.requirement.client.email,
        subject: `Interview response: ${interview.requirement.title}`,
        html: `<p>A candidate ${requestText} for "${interview.requirement.title}".</p>`,
      });
      if (!emailResult.success) {
        console.error(`[InterviewResponse] Employer email not delivered (${emailResult.code || emailResult.provider}).`);
      }
    }
    return NextResponse.json({ interview: updated });
  } catch (error) {
    console.error('[InterviewResponse] Failed to save candidate response.', error);
    return NextResponse.json({ error: 'Failed to save interview response.' }, { status: 500 });
  }
}
