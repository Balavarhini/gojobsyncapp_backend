import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyCandidateAuth, verifyUserAuth } from '@/lib/auth';
import { resolveCandidateEntitlements } from '@/lib/candidatePackages';

// GET /api/candidate-auth/profile?id=xxx
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

  // Authorization Check: Candidate owner or CRM staff
  const candidateAuth = await verifyCandidateAuth(request);
  const userAuth = candidateAuth.success ? null : await verifyUserAuth(request);

  if (!candidateAuth.success && (!userAuth || !userAuth.success)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  } else if (candidateAuth.success && candidateAuth.data?.candidateId !== id) {
    // IDOR protection: candidate can only access their own profile
    return NextResponse.json({ error: 'Forbidden: Access denied to this profile' }, { status: 403 });
  }

  try {
    const account = await (prisma as any).candidateAccount.findUnique({
      where: { id },
      include: {
        subscriptions: true,
        invoices: true,
        experiences: {
          orderBy: [{ currentlyWorking: 'desc' }, { startDate: 'desc' }],
        },
        educations: {
          orderBy: { yearOfPassing: 'desc' },
        },
        megaJobFairRegistrations: {
          include: {
            jobFairEvent: true,
          },
          orderBy: { registeredAt: 'desc' },
        },
      },
    });
    if (!account) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const {
      password: _,
      emailVerificationToken: _vt,
      emailVerificationExpires: _ve,
      passwordResetToken: _prt,
      passwordResetExpires: _pre,
      ...safeAccount
    } = account;
    const latestPass = account.megaJobFairRegistrations?.[0];
    const { entitlements, purchaseStatuses, activeSubscriptions } =
      resolveCandidateEntitlements(account);
    const responseData = {
      ...safeAccount,
      hasResumePackage: entitlements.resumeBuilder,
      hasPortfolioPackage: entitlements.portfolio,
      hasHrContactPackage: entitlements.hrContacts,
      entitlements,
      purchaseStatuses,
      activeSubscriptions,
      megaJobFairTag: latestPass?.tagNumber || null,
      megaJobFairRegistration: latestPass || null,
    };
    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error('Candidate profile GET error:', error?.code || error?.message || 'Unknown error');
    return NextResponse.json({ error: 'Failed to fetch candidate profile' }, { status: 500 });
  }
}

// PUT /api/candidate-auth/profile
export async function PUT(request: NextRequest) {
  try {
    const data = await request.json();
    const { id, ...updateData } = data;
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    // Authorization Check: Candidate owner or CRM staff
    const candidateAuth = await verifyCandidateAuth(request);
    const userAuth = candidateAuth.success ? null : await verifyUserAuth(request);

    if (!candidateAuth.success && (!userAuth || !userAuth.success)) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (candidateAuth.success && candidateAuth.data?.candidateId !== id) {
      return NextResponse.json({ error: 'Forbidden: You can only edit your own profile' }, { status: 403 });
    }

    delete updateData.password; // Never update password via this route
    delete updateData.email;
    for (const field of ['photoUrl', 'resumeUrl']) {
      if (typeof updateData[field] === 'string' && updateData[field].startsWith('data:')) {
        return NextResponse.json(
          { error: `${field} must reference a stored file, not embedded base64 data.` },
          { status: 400 }
        );
      }
    }

    if (updateData.summary && updateData.summary.length > 1000) {
      updateData.summary = updateData.summary.substring(0, 1000);
    }

    const updated = await (prisma as any).candidateAccount.update({
      where: { id },
      data: updateData
    });

    // Sync updates to the CRM Candidate table so admins see the latest resume/profile
    if (updated.email) {
      await prisma.candidate.updateMany({
        where: { email: updated.email },
        data: {
          name: updated.name,
          phone: updated.phone,
          skills: updated.skills,
          experience: updated.experience || 'No experience',
          education: updated.education || 'Not specified',
          languages: updated.languages || '[]',
          location: updated.location || 'Not specified',
          currentCompany: updated.currentCompany,
          currentRole: updated.currentRole,
          expectedSalary: updated.expectedSalary,
          preferredLocations: updated.preferredLocations,
          noticePeriod: updated.noticePeriod,
          currentSalary: updated.currentSalary,
          resumeUrl: updated.resumeUrl,
          // @ts-ignore
          gender: (updated as any).gender,
          // @ts-ignore
          dob: (updated as any).dob,
        }
      });
    }

    const { password: _, ...safeAccount } = updated;
    return NextResponse.json(safeAccount);
  } catch (error: any) {
    console.error('Candidate profile update error:', error);
    return NextResponse.json({ error: error.message || 'Update failed' }, { status: 500 });
  }
}
