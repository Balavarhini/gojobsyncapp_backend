import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const pipelines = await prisma.jobRequirement.findMany({
      where: { status: 'open' },
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { companyName: true } },
        candidateApplications: {
          include: {
            candidateAccount: { select: { name: true, email: true, phone: true } }
          }
        }
      }
    });

    return NextResponse.json(pipelines);
  } catch (error) {
    console.error('Pipeline API error:', error);
    return NextResponse.json({ error: 'Failed to fetch pipelines' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { applicationId, newStatus } = body;

    if (!applicationId || !newStatus) {
      return NextResponse.json({ error: 'Missing applicationId or newStatus' }, { status: 400 });
    }

    const updatedApp = await prisma.candidateApplication.update({
      where: { id: applicationId },
      data: { status: newStatus },
      include: { candidateAccount: true }
    });

    // Sync with ERP Candidate table so HR Dashboard updates correctly
    if (updatedApp.candidateAccount?.email) {
      let erpStatus = newStatus; // default mapping
      if (newStatus === 'applied') erpStatus = 'new';
      if (newStatus === 'interviewing') erpStatus = 'interview_scheduled';
      if (newStatus === 'selected') erpStatus = 'selected';

      await prisma.candidate.updateMany({
        where: { email: updatedApp.candidateAccount.email },
        data: { status: erpStatus }
      });
    }

    return NextResponse.json(updatedApp);
  } catch (error) {
    console.error('Pipeline update error:', error);
    return NextResponse.json({ error: 'Failed to update application status' }, { status: 500 });
  }
}
