import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireRole } from '@/lib/auth';
import { employerOwnsRequirement } from '@/lib/employerInterviewAccess';
import { sendApplicationStatusEmail } from '@/lib/applicationEmails';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(req, 'company');
    if ('error' in auth) return auth.error;
    const employerId = auth.id;

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      select: { id: true, companyName: true, email: true }
    });

    const { id } = await params;
    const body = await req.json();
    const { status } = body;

    const rawStatus = (status || '').toLowerCase().trim();
    const statusMap: Record<string, string> = {
      'applied': 'applied',
      'under_review': 'under_review',
      'under review': 'under_review',
      'shortlisted': 'shortlisted',
      'interviewing': 'interviewing',
      'interview_scheduled': 'interviewing',
      'interview scheduled': 'interviewing',
      'selected': 'selected',
      'rejected': 'rejected'
    };

    const targetStatus = statusMap[rawStatus];
    if (!targetStatus) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const application = await prisma.candidateApplication.findUnique({
      where: { id },
      include: {
        candidateAccount: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        requirement: {
          select: {
            id: true,
            title: true,
            location: true,
            clientId: true,
            client: {
              select: {
                companyName: true,
                contactPerson: true
              }
            }
          }
        }
      }
    });

    if (!application) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }
    if (!application.requirement?.id || !(await employerOwnsRequirement(employerId, application.requirement.id))) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const updated = await prisma.candidateApplication.update({
      where: { id },
      data: { status: targetStatus }
    });

    // Also sync to CRM candidate record if candidate email exists
    if (application.candidateAccount?.email) {
      await prisma.candidate.updateMany({
        where: {
          email: application.candidateAccount.email,
          appliedFor: application.requirementId || undefined
        },
        data: {
          status: targetStatus === 'under_review' ? 'new' : targetStatus
        }
      });
    }

    const candidateEmail = application.candidateAccount?.email;
    const candidateName = application.candidateAccount?.name || 'Applicant';
    const jobTitle = application.requirement?.title || 'Job Opening';
    const companyName = employer?.companyName || application.requirement?.client?.companyName || 'GoJobSync Employer Partner';
    const replyTo = employer?.email || undefined;

    // Automatically send professional status update email to candidate
    if (candidateEmail && ['shortlisted', 'interviewing', 'selected', 'rejected'].includes(targetStatus)) {
      setImmediate(async () => {
        try {
          await sendApplicationStatusEmail({
            status: targetStatus,
            candidateEmail,
            candidateName,
            jobTitle,
            companyName,
            replyTo,
          });

          // Also record in candidate's in-app portal messages
          if (application.candidateAccountId) {
            let portalMsg = '';
            if (targetStatus === 'shortlisted' || targetStatus === 'interviewing') {
              portalMsg = `Great news! Your application for "${jobTitle}" at ${companyName} has been Shortlisted. Our recruitment team will be in touch with you shortly.`;
            } else if (targetStatus === 'selected') {
              portalMsg = `Congratulations! You have been Selected for the position of "${jobTitle}" at ${companyName}. Our HR team will reach out regarding your formal offer letter and onboarding.`;
            } else if (targetStatus === 'rejected') {
              portalMsg = `Thank you for your interest in "${jobTitle}" at ${companyName}. While this role has been filled, your profile remains active in our verified talent network for matching opportunities.`;
            }

            if (portalMsg) {
              await prisma.candidateMessage.create({
                data: {
                  candidateAccountId: application.candidateAccountId,
                  sender: 'hr',
                  message: portalMsg,
                }
              }).catch((msgErr) => console.error('[StatusMsg] Error creating candidate message:', msgErr));
            }
          }
        } catch (emailErr) {
          console.error('[StatusEmail] Background email send error:', emailErr);
        }
      });
    }

    return NextResponse.json({
      success: true,
      application: updated,
      emailSent: Boolean(candidateEmail && ['shortlisted', 'interviewing', 'selected', 'rejected'].includes(targetStatus)),
      candidateEmail
    });
  } catch (error: any) {
    console.error('Update application status error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
