import { NextRequest, NextResponse } from 'next/server';
import { getEmployerId } from '@/lib/auth';
import { employerOwnsRequirement } from '@/lib/employerInterviewAccess';
import { notifyInterviewChange, parseInterviewInput } from '@/lib/interviewFlow';
import { prisma } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    const { id } = await params;
    const current = await prisma.interview.findUnique({
      where: { id },
      include: {
        candidateApplication: {
          select: {
            id: true,
            requirementId: true,
            candidateAccountId: true,
            candidateAccount: { select: { email: true } },
          },
        },
      },
    });
    if (!current?.candidateApplication?.requirementId) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }
    if (!(await employerOwnsRequirement(employerId, current.candidateApplication.requirementId))) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }
    if (current.status !== 'scheduled') {
      return NextResponse.json({ error: 'Only scheduled interviews can be changed.' }, { status: 409 });
    }

    const body = await req.json();
    const action = body?.action;
    if (action !== 'cancel' && action !== 'reschedule') {
      return NextResponse.json({ error: 'Choose cancel or reschedule.' }, { status: 400 });
    }

    let updated;
    if (action === 'cancel') {
      updated = await prisma.$transaction(async (tx) => {
        const cancelled = await tx.interview.update({
          where: { id },
          data: { status: 'cancelled' },
        });
        await tx.candidateApplication.update({
          where: { id: current.candidateApplication!.id },
          data: { status: 'interview_cancelled' },
        });
        return cancelled;
      });
      await prisma.candidate.updateMany({
        where: {
          email: current.candidateApplication.candidateAccount.email,
          appliedFor: current.candidateApplication.requirementId,
        },
        data: { status: 'interview_cancelled' },
      });
    } else {
      const input = parseInterviewInput(body);
      if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });
      updated = await prisma.$transaction(async (tx) => {
        const conflict = await tx.interview.findFirst({
          where: {
            id: { not: id },
            scheduledAt: input.scheduledAt,
            status: 'scheduled',
            candidateApplication: {
              is: {
                candidateAccountId: current.candidateApplication!.candidateAccountId,
                requirementId: current.candidateApplication!.requirementId,
              },
            },
          },
          select: { id: true },
        });
        if (conflict) throw new Error('INTERVIEW_TIME_CONFLICT');
        const rescheduled = await tx.interview.update({
          where: { id },
          data: {
            scheduledAt: input.scheduledAt,
            mode: input.mode,
            type: input.mode,
            meetingLink: input.meetingLink,
            address: input.address,
            interviewerName: input.interviewerName,
            notes: input.notes,
            candidateResponse: 'pending',
            candidateResponseNote: null,
          },
        });
        await tx.candidateApplication.update({
          where: { id: current.candidateApplication!.id },
          data: { status: 'interviewing' },
        });
        return rescheduled;
      }, { isolationLevel: 'Serializable' });
      await prisma.candidate.updateMany({
        where: {
          email: current.candidateApplication.candidateAccount.email,
          appliedFor: current.candidateApplication.requirementId,
        },
        data: { status: 'interviewing' },
      });
    }

    let notificationSent = true;
    try {
      await notifyInterviewChange(id, action === 'cancel' ? 'cancelled' : 'rescheduled');
    } catch (error) {
      notificationSent = false;
      console.error('[Interview] Interview updated, but candidate notification failed.', error);
    }
    return NextResponse.json({ interview: updated, notificationSent });
  } catch (error) {
    if (error instanceof Error && error.message === 'INTERVIEW_TIME_CONFLICT') {
      return NextResponse.json({ error: 'This candidate already has an interview for this job at that time.' }, { status: 409 });
    }
    console.error('[Interview] Failed to update interview.', error);
    return NextResponse.json({ error: 'Failed to update interview.' }, { status: 500 });
  }
}
