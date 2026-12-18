import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';

export interface EmployerNotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'application' | 'interview' | 'draft' | 'plan' | 'account';
  level: 'info' | 'success' | 'warning';
  targetTab: 'dashboard' | 'jobs' | 'applications' | 'interviews' | 'plans' | 'profile';
  createdAt: string;
  isRead: boolean;
}

async function resolveEmployerClient(employer: any) {
  let client = await prisma.client.findFirst({
    where: {
      OR: [
        { email: { equals: employer.email, mode: 'insensitive' } },
        { companyName: { equals: employer.companyName, mode: 'insensitive' } },
      ],
    },
  });

  if (!client) {
    client = await prisma.client.create({
      data: {
        companyName: employer.companyName,
        contactPerson: employer.contactPerson || 'HR',
        email: employer.email,
        phone: employer.contactPhone || 'N/A',
        address: employer.address || 'N/A',
        industry: employer.industry || 'Other',
        website: employer.website || '',
        status: 'active',
      },
    });
  }
  return client;
}

async function getNotificationState(clientId: string): Promise<{
  recordId: string | null;
  readIds: string[];
  readAllBefore: number;
}> {
  const existing = await prisma.clientInteraction.findFirst({
    where: { clientId, type: 'employer_notification_state' },
    orderBy: { updatedAt: 'desc' },
  });

  if (!existing?.notes) {
    return { recordId: existing?.id || null, readIds: [], readAllBefore: 0 };
  }
  try {
    const parsed = JSON.parse(existing.notes);
    return {
      recordId: existing.id,
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      readAllBefore: typeof parsed.readAllBefore === 'number' ? parsed.readAllBefore : 0,
    };
  } catch {
    return { recordId: existing.id, readIds: [], readAllBefore: 0 };
  }
}

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      include: {
        subscriptions: {
          where: { status: 'active', expiresAt: { gt: new Date() } },
          orderBy: { createdAt: 'desc' },
        },
        jobs: {
          orderBy: { updatedAt: 'desc' },
          take: 25,
        },
      },
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const client = await resolveEmployerClient(employer);
    const state = await getNotificationState(client.id);

    const clients = await prisma.client.findMany({
      where: {
        OR: [
          { email: { equals: employer.email, mode: 'insensitive' } },
          { companyName: { equals: employer.companyName, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    });
    const clientIds = clients.map((c) => c.id);

    const requirements = await prisma.jobRequirement.findMany({
      where: { clientId: { in: clientIds } },
      select: { id: true, title: true },
    });
    const reqIds = requirements.map((r) => r.id);

    const [recentApps, recentInterviews] = await Promise.all([
      reqIds.length > 0
        ? prisma.candidateApplication.findMany({
            where: { requirementId: { in: reqIds } },
            include: {
              candidateAccount: { select: { name: true } },
              requirement: { select: { title: true } },
            },
            orderBy: { appliedAt: 'desc' },
            take: 15,
          })
        : Promise.resolve([]),
      reqIds.length > 0
        ? prisma.interview.findMany({
            where: { requirementId: { in: reqIds } },
            include: {
              candidate: { select: { name: true } },
              requirement: { select: { title: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          })
        : Promise.resolve([]),
    ]);

    const items: Omit<EmployerNotificationItem, 'isRead'>[] = [];

    // 1. Candidate applications
    for (const app of recentApps) {
      items.push({
        id: `app-${app.id}`,
        title: 'New Candidate Application',
        message: `${app.candidateAccount?.name || 'A candidate'} applied for "${app.requirement?.title || 'your job opening'}".`,
        category: 'application',
        level: 'info',
        targetTab: 'applications',
        createdAt: new Date(app.appliedAt).toISOString(),
      });
    }

    // 2. Scheduled interviews
    for (const iv of recentInterviews) {
      items.push({
        id: `int-${iv.id}`,
        title: iv.status === 'completed' ? 'Interview Completed' : 'Interview Scheduled',
        message: `${iv.candidate?.name || 'Candidate'} for "${iv.requirement?.title || 'Role'}" (${iv.scheduledAt}).`,
        category: 'interview',
        level: iv.status === 'completed' ? 'success' : 'info',
        targetTab: 'interviews',
        createdAt: new Date(iv.createdAt).toISOString(),
      });
    }

    // 3. Draft job reminders
    const drafts = employer.jobs.filter((j) => j.status === 'draft');
    for (const draft of drafts.slice(0, 3)) {
      items.push({
        id: `draft-${draft.id}`,
        title: 'Unfinished Job Draft',
        message: `"${draft.title}" is saved as a draft. Publish it to start receiving candidates.`,
        category: 'draft',
        level: 'warning',
        targetTab: 'jobs',
        createdAt: new Date(draft.updatedAt).toISOString(),
      });
    }

    // 4. Active subscription / quota alerts
    const activeSubs = employer.subscriptions || [];
    if (activeSubs.length === 0) {
      items.push({
        id: `plan-none-${employer.id}`,
        title: 'Choose a Hiring Plan',
        message: 'Activate a job posting or RESDEX plan to publish jobs and unlock verified candidate contacts.',
        category: 'plan',
        level: 'info',
        targetTab: 'plans',
        createdAt: new Date(employer.createdAt).toISOString(),
      });
    } else {
      for (const sub of activeSubs) {
        const jobsLeft = Math.max(0, sub.jobsAllowed - sub.jobsUsed);
        const daysLeft = Math.ceil((new Date(sub.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        if (sub.jobsAllowed > 0 && jobsLeft <= 1) {
          items.push({
            id: `plan-low-${sub.id}`,
            title: 'Low Job Posting Quota',
            message: `Only ${jobsLeft} job posting slot remaining on your "${sub.planName}" plan.`,
            category: 'plan',
            level: 'warning',
            targetTab: 'plans',
            createdAt: new Date(sub.createdAt).toISOString(),
          });
        }
        if (daysLeft <= 7) {
          items.push({
            id: `plan-exp-${sub.id}`,
            title: 'Plan Expiring Soon',
            message: `Your "${sub.planName}" plan expires in ${Math.max(1, daysLeft)} day(s). Renew to avoid interruptions.`,
            category: 'plan',
            level: 'warning',
            targetTab: 'plans',
            createdAt: new Date(sub.createdAt).toISOString(),
          });
        }
      }
    }

    // 5. Account welcome / verification
    items.push({
      id: `welcome-${employer.id}`,
      title: employer.isVerified ? 'Company Account Verified' : 'Welcome to GoJobSync',
      message: `Welcome ${employer.companyName}! Your employer dashboard is active and ready for hiring.`,
      category: 'account',
      level: 'success',
      targetTab: 'profile',
      createdAt: new Date(employer.createdAt).toISOString(),
    });

    const notifications: EmployerNotificationItem[] = items
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((item) => {
        const ts = new Date(item.createdAt).getTime();
        const isRead = state.readIds.includes(item.id) || ts <= state.readAllBefore;
        return { ...item, isRead };
      });

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({
      notifications,
      unreadCount,
    });
  } catch (error: any) {
    console.error('Employer notifications GET error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to load notifications' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({ where: { id: employerId } });
    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const body = await req.json();
    const { action, notificationId } = body;

    const client = await resolveEmployerClient(employer);
    const state = await getNotificationState(client.id);

    let nextReadIds = [...state.readIds];
    let nextReadAllBefore = state.readAllBefore;

    if (action === 'mark_all_read') {
      nextReadAllBefore = Date.now();
    } else if (action === 'mark_read' && notificationId) {
      if (!nextReadIds.includes(notificationId)) {
        nextReadIds = [notificationId, ...nextReadIds].slice(0, 100);
      }
    }

    const serialized = JSON.stringify({
      readIds: nextReadIds,
      readAllBefore: nextReadAllBefore,
    });

    if (state.recordId) {
      await prisma.clientInteraction.update({
        where: { id: state.recordId },
        data: { notes: serialized },
      });
    } else {
      await prisma.clientInteraction.create({
        data: {
          clientId: client.id,
          type: 'employer_notification_state',
          notes: serialized,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Employer notifications POST error:', error);
    return NextResponse.json({ error: error?.message || 'Failed to update notifications' }, { status: 500 });
  }
}
