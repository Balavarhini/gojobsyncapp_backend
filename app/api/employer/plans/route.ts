import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';

export const PLAN_CONFIGS: Record<string, { jobsAllowed: number; resumeViewsAllowed: number; amount: number; durationDays: number; description: string; features: string[] }> = {
  'Trial Pack': {
    jobsAllowed: 1,
    resumeViewsAllowed: 0,
    amount: 1,
    durationDays: 30,
    description: 'Try out our candidate recruitment ecosystem with 1 test posting.',
    features: ['1 Job posting included', 'Standard listing visibility', 'Valid for 30 full days', 'Unlimited candidate applies']
  },
  'Standard': {
    jobsAllowed: 2,
    resumeViewsAllowed: 0,
    amount: 1,
    durationDays: 30,
    description: 'Budget-friendly plan with 1 paid + 1 free job posting.',
    features: ['1 + 1 Job Postings included (1 Free)', 'Broadcast scheduling', 'Unlimited candidate applies', 'Standard portal listing', 'Valid for 30 full days']
  },
  'Classified': {
    jobsAllowed: 4,
    resumeViewsAllowed: 40,
    amount: 850,
    durationDays: 30,
    description: 'Standard recruitment pack with 3 paid + 1 free job postings and 40 CV views.',
    features: ['3 + 1 Job Postings included (1 Free)', '40 CV views', 'Broadcast scheduling', 'High priority listing', 'Valid for 30 full days']
  },
  'Hot Vacancy': {
    jobsAllowed: 5,
    resumeViewsAllowed: 100,
    amount: 1350,
    durationDays: 30,
    description: 'Maximum applicant velocity with 4 paid + 1 free job postings, boost & 100 CV views.',
    features: ['4 + 1 Job Postings included (1 Free)', '100 CV views', 'Broadcast scheduling', 'Instant Job Boost & high priority listing', 'Valid for 30 full days']
  }
};

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const subscriptions = await (prisma as any).employerSubscription.findMany({
      where: { employerId },
      orderBy: { createdAt: 'desc' }
    });

    const now = new Date();
    const activeSubscription = subscriptions.find(
      (sub: any) => sub.status === 'active' && new Date(sub.expiresAt) > now && sub.jobsUsed < sub.jobsAllowed
    ) || subscriptions.find(
      (sub: any) => sub.status === 'active' && new Date(sub.expiresAt) > now
    ) || null;

    // Fetch dynamic company packages created in superadmin-erp
    const dbPackages = await (prisma as any).package.findMany({
      where: {
        packageType: 'company',
        isActive: true,
      },
      orderBy: { price: 'asc' },
    });

    // Merge static and dynamic plans
    const customPlans = dbPackages.map((pkg: any) => {
      let parsedFeatures: string[] = [];
      try {
        parsedFeatures = JSON.parse(pkg.features || '[]');
      } catch {
        parsedFeatures = [];
      }
      if (!Array.isArray(parsedFeatures) || parsedFeatures.length === 0) {
        parsedFeatures = [
          `${pkg.jobPosts} Job Postings included`,
          `${pkg.resumeViews} CV views`,
          'Broadcast scheduling',
          `Valid for ${pkg.duration || 30} full days`
        ];
      }
      return {
        name: pkg.name,
        jobsAllowed: pkg.jobPosts || 1,
        resumeViewsAllowed: pkg.resumeViews || 0,
        amount: pkg.price || 0,
        durationDays: pkg.duration || 30,
        description: `${pkg.name} package with ${pkg.jobPosts} job postings and ${pkg.resumeViews} CV views.`,
        features: parsedFeatures,
        isActive: activeSubscription?.planName === pkg.name && activeSubscription?.status === 'active'
      };
    });

    const staticPlans = Object.entries(PLAN_CONFIGS)
      .filter(([name]) => !dbPackages.some((p: any) => p.name.toLowerCase() === name.toLowerCase()))
      .map(([name, conf]) => ({
        name,
        ...conf,
        isActive: activeSubscription?.planName === name && activeSubscription?.status === 'active'
      }));

    const availablePlans = [...staticPlans, ...customPlans];

    return NextResponse.json({
      success: true,
      activeSubscription,
      subscriptions,
      dbPackages,
      availablePlans
    });
  } catch (error: any) {
    console.error('Error fetching employer plans:', error);
    return NextResponse.json({ error: error?.message || 'Failed to fetch plans' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await req.json();
    const { planName } = body;

    let config = PLAN_CONFIGS[planName];

    // If not in static configs, check dynamic superadmin-erp Package table
    if (!config) {
      const dbPkg = await (prisma as any).package.findFirst({
        where: {
          name: { equals: planName, mode: 'insensitive' },
          packageType: 'company',
          isActive: true
        }
      });

      if (dbPkg) {
        let parsedFeatures: string[] = [];
        try {
          parsedFeatures = JSON.parse(dbPkg.features || '[]');
        } catch {
          parsedFeatures = [];
        }
        config = {
          jobsAllowed: dbPkg.jobPosts || 1,
          resumeViewsAllowed: dbPkg.resumeViews || 0,
          amount: dbPkg.price || 0,
          durationDays: dbPkg.duration || 30,
          description: `${dbPkg.name} package with ${dbPkg.jobPosts} job posts and ${dbPkg.resumeViews} CV views.`,
          features: Array.isArray(parsedFeatures) ? parsedFeatures : []
        };
      }
    }

    if (!config) {
      return NextResponse.json({ error: `Invalid plan name: ${planName}` }, { status: 400 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId }
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    // Rule: "avaga etha plan ahh active pandragalo athu active aganum athu mattum"
    // Deactivate / supersede all previous active subscriptions for this employer
    await (prisma as any).employerSubscription.updateMany({
      where: {
        employerId,
        status: 'active'
      },
      data: {
        status: 'superseded'
      }
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (config.durationDays || 30));

    const baseAmount = config.amount;
    const gstAmount = Math.round(baseAmount * 0.18 * 100) / 100;
    const totalAmount = Math.round((baseAmount + gstAmount) * 100) / 100;

    // Create the single active subscription with exact resumeViewsAllowed (e.g. 40, 100, or custom number from superadmin)
    const subscription = await (prisma as any).employerSubscription.create({
      data: {
        employerId,
        planName,
        planType: 'job_posting',
        jobsAllowed: config.jobsAllowed,
        jobsUsed: 0,
        resumeViewsAllowed: config.resumeViewsAllowed,
        resumeViewsUsed: 0,
        amount: baseAmount,
        gstAmount,
        totalAmount,
        currency: 'INR',
        status: 'active',
        expiresAt
      }
    });

    // Rule: "illana invoice generate agi avagaluku side la show pananum athu avaga download panikanum"
    // Generate Tax Invoice record
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
    const invoice = await (prisma as any).invoice.create({
      data: {
        invoiceNumber,
        companyName: employer.companyName || 'Employer Company',
        email: employer.email,
        packageName: planName,
        amount: baseAmount,
        gstAmount,
        totalAmount,
        status: 'paid',
        paidAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: `${planName} activated successfully! Tax invoice ${invoiceNumber} generated.`,
      subscription,
      invoice
    });
  } catch (error: any) {
    console.error('Error activating plan:', error);
    return NextResponse.json({ error: error?.message || 'Failed to activate plan' }, { status: 500 });
  }
}
