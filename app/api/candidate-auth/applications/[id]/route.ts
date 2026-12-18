import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await props.params;

    // Get the application to find its requirementId and candidateAccountId
    const application = await (prisma as any).candidateApplication.findUnique({
      where: { id },
      include: { candidateAccount: true }
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // Only allow withdrawing if the status is still new/applied
    // Find the corresponding CRM candidate
    const crmCandidate = await prisma.candidate.findFirst({
      where: { 
        email: application.candidateAccount.email, 
        appliedFor: application.requirementId 
      }
    });

    // If it has progressed past 'new', we shouldn't hard delete it. 
    // We should either mark it as withdrawn or reject.
    if (crmCandidate && crmCandidate.status !== 'new' && crmCandidate.status !== 'applied') {
      return NextResponse.json({ error: 'Cannot withdraw an application that is already being processed.' }, { status: 400 });
    }

    // Delete the application from CandidateAccount
    await (prisma as any).candidateApplication.delete({
      where: { id }
    });

    // Delete the corresponding Candidate record in CRM if it's still new
    if (crmCandidate) {
      await prisma.candidate.delete({
        where: { id: crmCandidate.id }
      });
    }

    return NextResponse.json({ success: true, message: 'Application withdrawn successfully.' });
  } catch (error) {
    console.error('Failed to withdraw application:', error);
    return NextResponse.json({ error: 'Failed to withdraw application' }, { status: 500 });
  }
}
