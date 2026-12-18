import { NextRequest, NextResponse } from 'next/server';
import { getEmployerId } from '@/lib/auth';
import { employerOwnsRequirement } from '@/lib/employerInterviewAccess';
import { notifyInterviewChange, parseInterviewInput } from '@/lib/interviewFlow';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const employerId = await getEmployerId(req);
  if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const { id } = await params;
  const application = await prisma.candidateApplication.findUnique({
    where: { id },
    select: { id: true, requirementId: true },
  });
  if (!application) return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  if (!application.requirementId || !(await employerOwnsRequirement(employerId, application.requirementId))) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }
  const interviews = await prisma.interview.findMany({
    where: { candidateApplicationId: id },
    orderBy: { scheduledAt: 'desc' },
  });
  return NextResponse.json(interviews);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

    const { id } = await params;
    const application = await prisma.candidateApplication.findUnique({
      where: { id },
      include: {
        candidateAccount: { select: { email: true } },
        requirement: { select: { id: true } },
      },
    });
    if (!application) return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    if (!application.requirement || !(await employerOwnsRequirement(employerId, application.requirement.id))) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const body = await req.json();
    const input = parseInterviewInput(body);
    if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });

    const interview = await prisma.$transaction(async (tx) => {
      const conflictingInterview = await tx.interview.findFirst({
        where: {
          scheduledAt: input.scheduledAt,
          status: 'scheduled',
          candidateApplication: {
            is: {
              candidateAccountId: application.candidateAccountId,
              requirementId: application.requirementId,
            },
          },
        },
        select: { id: true },
      });
      if (conflictingInterview) throw new Error('INTERVIEW_TIME_CONFLICT');

      const created = await tx.interview.create({
        data: {
          candidateApplicationId: application.id,
          requirementId: application.requirementId!,
          scheduledAt: input.scheduledAt,
          duration: 60,
          type: input.mode,
          mode: input.mode,
          meetingLink: input.meetingLink,
          address: input.address,
          interviewerName: input.interviewerName,
          notes: input.notes,
        },
      });
      await tx.candidateApplication.update({
        where: { id: application.id },
        data: { status: 'interviewing' },
      });
      return created;
    }, { isolationLevel: 'Serializable' });

    await prisma.candidate.updateMany({
      where: { email: application.candidateAccount.email, appliedFor: application.requirementId! },
      data: { status: 'interviewing' },
    });

    let notificationSent = true;
    try {
      await notifyInterviewChange(interview.id, 'scheduled');
    } catch (error) {
      notificationSent = false;
      console.error('[Interview] Interview saved, but candidate notification failed.', error);
    }
    return NextResponse.json({ interview, notificationSent }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === 'INTERVIEW_TIME_CONFLICT') {
      return NextResponse.json({ error: 'This candidate already has an interview for this job at that time.' }, { status: 409 });
    }
    console.error('[Interview] Failed to schedule interview.', error);
    return NextResponse.json({ error: 'Failed to schedule interview.' }, { status: 500 });
  }
}
