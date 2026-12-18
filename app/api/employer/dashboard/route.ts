import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import { cleanLocation, cleanExperience, cleanSkills } from '@/lib/formatters';

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const range = searchParams.get('range') || 'all';

    // Calculate start date based on range filter
    const now = new Date();
    let startDate: Date;
    if (range === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (range === '7') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === '30') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      // 'all'
      startDate = new Date(0);
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      select: {
        id: true,
        companyName: true,
        email: true,
        industry: true,
        contactPerson: true,
        contactPhone: true,
        address: true,
        about: true,
        gstNumber: true,
        logoUrl: true,
        website: true,
        isVerified: true,
        createdAt: true,
        subscriptions: {
          where: {
            status: 'active',
            expiresAt: { gt: new Date() }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    // 1. Get all jobs posted by this employer
    const jobs = await prisma.employerJob.findMany({
      where: { employerId },
      orderBy: { createdAt: 'desc' }
    });

    // 2. Find associated Client records for this employer
    let clients = await prisma.client.findMany({
      where: {
        OR: [
          { email: employer.email },
          { companyName: employer.companyName },
          { companyName: { contains: employer.companyName.substring(0, Math.max(3, Math.floor(employer.companyName.length / 2))), mode: 'insensitive' } }
        ]
      }
    });

    if (clients.length === 0) {
      const newClient = await prisma.client.create({
        data: {
          companyName: employer.companyName,
          contactPerson: employer.contactPerson || 'HR',
          email: employer.email,
          phone: employer.contactPhone || 'N/A',
          address: cleanLocation(employer.address) || 'N/A',
          industry: employer.industry || 'Other',
          website: employer.website || '',
          status: 'active'
        }
      });
      clients = [newClient];
    }

    const clientIds = clients.map(c => c.id);

    // 3. Find all JobRequirement records for this employer's clients
    const requirements = await prisma.jobRequirement.findMany({
      where: { clientId: { in: clientIds } },
      select: { id: true, title: true, location: true }
    });

    const reqIds = requirements.map(r => r.id);

    // 4. Fetch all REAL candidate applications for this employer's job requirements
    const allApplications = await prisma.candidateApplication.findMany({
      where: { requirementId: { in: reqIds } },
      include: {
        candidateAccount: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            experience: true,
            skills: true,
            location: true,
            currentRole: true,
            preferredRoles: true,
            education: true
          }
        },
        requirement: {
          select: {
            id: true,
            title: true,
            location: true
          }
        }
      },
      orderBy: { appliedAt: 'desc' }
    });

    // 5. Cross-reference real-time CRM statuses from Candidate table if available
    const emails = Array.from(new Set(allApplications.map(a => a.candidateAccount?.email).filter(Boolean))) as string[];
    const crmCandidates = emails.length > 0 ? await prisma.candidate.findMany({
      where: { email: { in: emails } },
      select: { email: true, status: true, appliedFor: true }
    }) : [];

    const crmStatusMap = new Map<string, string>();
    crmCandidates.forEach(c => {
      if (c.email) {
        crmStatusMap.set(c.email.toLowerCase(), c.status);
      }
    });

    // 6. Map application counts to each EmployerJob accurately
    const jobsWithMetrics = jobs.map((job) => {
      const jobTitleNorm = job.title.trim().toLowerCase();
      // Count applications whose requirement title matches this job's title
      const matchedApps = allApplications.filter(a => {
        const reqTitleNorm = a.requirement?.title ? a.requirement.title.trim().toLowerCase() : '';
        return reqTitleNorm === jobTitleNorm;
      });

      return {
        ...job,
        locationFormatted: cleanLocation(job.location),
        skillsList: cleanSkills(job.skills),
        applicantsCount: matchedApps.length
      };
    });

    // 7. Filter applications based on date range
    const filteredApps = range === 'all'
      ? allApplications
      : allApplications.filter(a => new Date(a.appliedAt) >= startDate);

    let shortlistedCount = 0;
    let selectedCount = 0;
    let rejectedCount = 0;
    let underReviewCount = 0;
    let appliedCount = 0;

    filteredApps.forEach(a => {
      const statusRaw = (a.status || 'applied').toLowerCase().trim();

      if (statusRaw === 'selected' || statusRaw === 'placed' || statusRaw === 'completed') {
        selectedCount++;
      } else if (statusRaw === 'rejected') {
        rejectedCount++;
      } else if (statusRaw === 'shortlisted' || statusRaw === 'interview_scheduled' || statusRaw === 'interviewing') {
        shortlistedCount++;
      } else if (statusRaw === 'under_review' || statusRaw === 'under review') {
        underReviewCount++;
      } else {
        appliedCount++;
      }
    });

    // 8. Map recent applications with cleanly sanitized fields (ZERO JSON LEAKS)
    const recentSource = filteredApps.length > 0 ? filteredApps : allApplications;
    const recentApplications = recentSource.slice(0, 10).map((a) => {
      const c = a.candidateAccount;
      const statusRaw = (a.status || 'applied').toLowerCase().trim();

      let displayStatus = 'Applied';
      if (statusRaw === 'selected' || statusRaw === 'placed' || statusRaw === 'completed') {
        displayStatus = 'Selected';
      } else if (statusRaw === 'rejected') {
        displayStatus = 'Rejected';
      } else if (statusRaw === 'shortlisted') {
        displayStatus = 'Shortlisted';
      } else if (statusRaw === 'interview_scheduled' || statusRaw === 'interviewing') {
        displayStatus = 'Interview Scheduled';
      } else if (statusRaw === 'under_review' || statusRaw === 'under review') {
        displayStatus = 'Under Review';
      }

      return {
        id: a.id,
        candidateAccountId: c?.id,
        name: c?.name || 'Candidate',
        experience: cleanExperience(c?.experience),
        jobTitle: a.requirement?.title || 'Job Opening',
        appliedAt: a.appliedAt,
        status: displayStatus,
        location: cleanLocation(c?.location)
      };
    });

    const activeJobs = jobsWithMetrics.filter(j => j.status === 'active');

    return NextResponse.json({
      employer: {
        ...employer,
        address: cleanLocation(employer.address)
      },
      stats: {
        activeJobs: activeJobs.length,
        totalApplications: allApplications.length,
        periodApplications: filteredApps.length,
        shortlisted: shortlistedCount,
        selected: selectedCount,
        underReview: underReviewCount,
        rejected: rejectedCount
      },
      recentApplications,
      activeJobs: jobsWithMetrics
    });
  } catch (error: any) {
    console.error('Employer dashboard error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
