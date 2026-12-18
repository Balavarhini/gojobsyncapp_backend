import { prisma } from '@/lib/db';
import { NextRequest, NextResponse, after } from 'next/server';
import { dispatchNewJobAlert } from '@/lib/bulkJobMailer';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// GET /api/requirements
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const priority = searchParams.get('priority') || '';
    const clientId = searchParams.get('clientId') || '';

    const where: Record<string, unknown> = {};

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { location: { contains: search } },
      ];
    }
    if (status && status !== 'all') where.status = status;
    if (priority && priority !== 'all') where.priority = priority;
    if (clientId) where.clientId = clientId;

    const requirements = await prisma.jobRequirement.findMany({
      where: where as any,
      include: { client: { select: { companyName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });

    // Defensive JSON parse helper
    const safeParse = (str: string) => {
      try {
        const parsed = JSON.parse(str);
        if (typeof parsed === 'string') {
          return JSON.parse(parsed); // Handle double-stringified
        }
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    // Parse JSON fields safely
    const parsed = requirements.map(r => ({
      ...r,
      clientName: r.client.companyName,
      skills: safeParse(r.skills),
      assignedRecruiters: safeParse(r.assignedRecruiters),
    }));

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Error fetching requirements:', error);
    return NextResponse.json({ error: 'Failed to fetch requirements' }, { status: 500 });
  }
}

// POST /api/requirements
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    const errors: string[] = [];
    if (!data.title?.trim()) errors.push('Title is required');
    if (!data.clientId?.trim()) errors.push('Client is required');
    if (!data.description?.trim()) errors.push('Description is required');
    if (!data.experience?.trim()) errors.push('Experience is required');
    if (!data.location?.trim()) errors.push('Location is required');
    if (!data.positions || data.positions < 1) errors.push('Positions must be at least 1');
    if (!data.deadline?.trim()) errors.push('Deadline is required');

    if (errors.length > 0) {
      return NextResponse.json({ error: 'Validation failed', errors }, { status: 400 });
    }

    // Verify client exists
    const client = await prisma.client.findUnique({ where: { id: data.clientId } });
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const requirement = await (prisma as any).jobRequirement.create({
      data: {
        clientId: data.clientId,
        title: data.title.trim(),
        description: data.description.trim(),
        skills: JSON.stringify(data.skills || []),
        experience: data.experience.trim(),
        positions: Number(data.positions),
        filledPositions: 0,
        location: data.location.trim(),
        salaryRange: data.salaryRange?.trim() || '',
        hrName: data.hrName?.trim() || null,
        hrEmail: data.hrEmail?.trim() || null,
        hrPhone: data.hrPhone?.trim() || null,
        hrWhatsapp: data.hrWhatsapp?.trim() || null,
        status: data.status || 'open',
        priority: data.priority || 'medium',
        assignedRecruiters: JSON.stringify(data.assignedRecruiters || []),
        deadline: data.deadline,
      },
      include: { client: { select: { companyName: true } } },
    });

    // Send emails + in-app alerts cleanly via Next.js after() & chunked dispatcher
    if (requirement.status === 'open') {
      const dispatchOrigin = request.nextUrl.origin;
      after(async () => {
        try {
          await dispatchNewJobAlert({
            dispatchOrigin,
            payload: {
              jobId: requirement.id,
              employerId: 'crm',
              companyName: (requirement as any).client?.companyName,
              title: requirement.title,
              skills: data.skills || [],
              location: requirement.location,
              field: (requirement as any).client?.industry || 'General',
              jobType: 'Full-time',
              salaryRange: requirement.salaryRange || 'Negotiable',
              openings: requirement.positions || 1,
              experience: requirement.experience || 'Any',
              description: requirement.description,
            },
          });
        } catch (e: any) {
          console.error('Error sending bulk job notifications:', e);
        }
      });
    }

    return NextResponse.json({
      ...requirement,
      clientName: (requirement as any).client?.companyName,
      skills: JSON.parse(requirement.skills),
      assignedRecruiters: JSON.parse(requirement.assignedRecruiters),
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating requirement:', error);
    return NextResponse.json({ error: 'Failed to create requirement' }, { status: 500 });
  }
}
