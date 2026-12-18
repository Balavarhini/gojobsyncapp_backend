import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { verifyUserAuth } from '@/lib/auth';
import { autoHealMissingCandidates } from '@/lib/candidateSync';

export const dynamic = 'force-dynamic';


// GET /api/candidates — Server-side paginated. Safe for 1 crore+ records.
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request);
    if (!auth.success) return auth.response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const requirementId = searchParams.get('requirementId') || '';
    const assignedHrId = searchParams.get('assignedHrId') || '';
    const assignedInterviewerId = searchParams.get('assignedInterviewerId') || '';
    const assignedSupportId = searchParams.get('assignedSupportId') || '';
    const source = searchParams.get('source') || '';
    const dumpTab = searchParams.get('dumpTab') || '';

    // Pagination params — max 200 per page to stay within Vercel limits
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '100', 10)));
    const skip = (page - 1) * limit;

    // Self-healing: On initial page view, ensure all candidate registrations are synced
    if (page === 1 && !search && !status) {
      autoHealMissingCandidates().catch(e => console.error('Auto-heal error:', e));
    }

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { currentRole: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (status && status !== 'all') {
      if (status.includes(',')) {
        where.status = { in: status.split(',') };
      } else {
        where.status = status;
      }
    }
    if (requirementId) where.appliedFor = requirementId;
    if (assignedHrId) where.assignedHrId = assignedHrId;
    if (assignedInterviewerId) where.assignedInterviewerId = assignedInterviewerId;
    if (assignedSupportId) where.assignedSupportId = assignedSupportId;
    if (source && source !== 'all') where.source = source;

    // Apply strict filtering for Fresh Dump if dumpTab is provided
    if (dumpTab) {
      if (dumpTab === 'fresh') {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        where.status = 'new';
        where.operationCallStatus = null; // Un-touched
        where.updatedAt = { gte: startOfToday }; // Assigned/pushed today
      } else if (dumpTab === 'pending') {
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);
        
        // Pending = not completed, AND NOT (Fresh)
        // i.e., touched today (operationCallStatus != null), OR assigned before today (updatedAt < today), OR status is somehow not new
        where.status = { not: 'completed' };
        
        where.AND = [
          {
            OR: [
              { status: { not: 'new' } },
              { operationCallStatus: { not: null } },
              { updatedAt: { lt: startOfToday } }
            ]
          }
        ];
      } else if (dumpTab === 'completed') {
        where.status = 'completed';
      }
    }

    // Defensive JSON parse helper
    const safeParse = (str: string) => {
      try {
        const parsed = JSON.parse(str);
        if (typeof parsed === 'string') return JSON.parse(parsed);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    // Paginated query + count in parallel
    const [candidates, total] = await Promise.all([
      prisma.candidate.findMany({
        where: where as any,
        include: {
          requirement: { select: { title: true } },
          assignedSupport: { select: { id: true, name: true } }
        } as any,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.candidate.count({ where: where as any }),
    ]);

    const parsed = candidates.map((c: any) => ({
      ...c,
      skills: safeParse(c.skills),
      requirementTitle: c.requirement?.title || null,
    }));

    return NextResponse.json({
      data: parsed,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching candidates:', error);
    return NextResponse.json({ error: 'Failed to fetch candidates' }, { status: 500 });
  }
}

// POST /api/candidates
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyUserAuth(request);
    if (!auth.success) return auth.response!;

    const data = await request.json();

    const errors: string[] = [];
    if (!data.name?.trim()) errors.push('Name is required');
    if (!data.email?.trim()) errors.push('Email is required');
    if (!data.phone?.trim()) errors.push('Phone is required');
    if (!data.experience?.trim()) errors.push('Experience is required');
    if (!data.education?.trim()) errors.push('Education is required');
    if (!data.location?.trim()) errors.push('Location is required');
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.push('Invalid email format');

    if (errors.length > 0) {
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }

    const candidate = await prisma.candidate.create({
      data: {
        name: data.name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        skills: JSON.stringify(data.skills || []),
        experience: data.experience.trim(),
        education: data.education.trim(),
        currentCompany: data.currentCompany?.trim() || null,
        currentRole: data.currentRole?.trim() || null,
        expectedSalary: data.expectedSalary?.trim() || null,
        location: data.location.trim(),
        resumeUrl: data.resumeUrl?.trim() || null,
        status: data.status || 'new',
        appliedFor: data.appliedFor || null,
        notes: data.notes?.trim() || null,
      },
    });

    return NextResponse.json({ ...candidate, skills: JSON.parse(candidate.skills) }, { status: 201 });
  } catch (error) {
    console.error('Error creating candidate:', error);
    return NextResponse.json({ error: 'Failed to create candidate' }, { status: 500 });
  }
}
