import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyUserAuth } from '@/lib/auth';

export async function GET() {
  try {
    let events = await (prisma as any).jobFairEvent.findMany({
      include: {
        _count: {
          select: { registrations: true, companyRegistrations: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // If no events exist, auto-seed the official Mega Job Fair 2026 event
    if (events.length === 0) {
      const defaultEvent = await (prisma as any).jobFairEvent.create({
        data: {
          title: 'MEGA JOB FAIR 2026',
          collegeName: 'Dr. M.G.R. Educational and Research Institute',
          location: 'Chennai, Tamil Nadu',
          eventDate: '2026-12-12',
          eventTime: '09:00 AM - 05:00 PM',
          eligibleBranches: JSON.stringify([
            'Computer Science',
            'Information Technology',
            'Electronics & Communication',
            'Mechanical',
            'Civil',
            'Commerce & Management',
          ]),
          participatingCompanies: JSON.stringify([
            '500+ Top Tech & Non-Tech Companies',
          ]),
          expectedStudents: 5000,
          feeAmount: 99.0,
          tagCode: 'MGR',
          status: 'upcoming',
          notes: 'Flagship GoJobSync Mega Job Fair 2026 at Dr. M.G.R. University',
        },
      });

      events = [
        {
          ...defaultEvent,
          _count: { registrations: 0 },
        },
      ];
    }

    // Ensure any unlinked registrations are connected to the flagship drive
    try {
      const primaryEvent = events.find((e: any) => e.tagCode === 'MGR') || events[0];
      if (primaryEvent?.id) {
        await (prisma as any).megaJobFairRegistration.updateMany({
          where: {
            OR: [{ jobFairEventId: null }, { jobFairEventId: '' }],
          },
          data: {
            jobFairEventId: primaryEvent.id,
          },
        });

        // Re-fetch events with updated registration counts
        events = await (prisma as any).jobFairEvent.findMany({
          include: {
            _count: {
              select: { registrations: true, companyRegistrations: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        });
      }
    } catch (linkErr) {
      console.warn('Could not auto-link registrations:', linkErr);
    }

    // Get total student registrations and fees
    const registrationsTotal = await (prisma as any).megaJobFairRegistration.count();
    const feeSum = await (prisma as any).megaJobFairRegistration.aggregate({
      _sum: { amount: true },
    });
    const studentCollections =
      feeSum?._sum?.amount !== null && feeSum?._sum?.amount !== undefined
        ? Math.round(feeSum._sum.amount)
        : 0;

    // Get total companies registered and fees
    let companiesTotal = 0;
    let companyCollections = 0;
    let totalOpeningsCommitted = 0;
    try {
      companiesTotal = await (prisma as any).jobFairCompanyRegistration.count();
      const compSum = await (prisma as any).jobFairCompanyRegistration.aggregate({
        _sum: { totalAmount: true, totalOpenings: true },
      });
      companyCollections = Math.round(compSum?._sum?.totalAmount || 0);
      totalOpeningsCommitted = compSum?._sum?.totalOpenings || 0;
    } catch (compErr) {
      console.warn('Could not aggregate company registrations:', compErr);
    }

    const totalCollections = studentCollections + companyCollections;

    return NextResponse.json({
      events,
      totalRegistrations: registrationsTotal,
      totalCompanies: companiesTotal,
      totalCollections,
      studentCollections,
      companyCollections,
      totalOpeningsCommitted,
    });
  } catch (error: any) {
    console.error('Error fetching job fair events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch events: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await verifyUserAuth(req, ['super_admin', 'super_admin_erp', 'admin', 'admin_erp', 'placement_coordinator', 'it_admin']);
    if (!auth.success) return auth.response!;

    const data = await req.json();
    const {
      title,
      collegeName,
      location,
      eventDate,
      eventTime,
      eligibleBranches,
      participatingCompanies,
      expectedStudents,
      feeAmount,
      tagCode,
      coordinatorId,
      coordinatorName,
      coordinatorPhone,
      notes,
    } = data;

    if (!title || !collegeName || !eventDate) {
      return NextResponse.json(
        { error: 'Title, college name, and event date are required' },
        { status: 400 }
      );
    }

    // Auto-generate tagCode from college name if not provided
    const cleanTagCode =
      tagCode ||
      collegeName
        .split(' ')
        .map((w: string) => w[0])
        .join('')
        .substring(0, 4)
        .toUpperCase() ||
      'COLG';

    const event = await (prisma as any).jobFairEvent.create({
      data: {
        title: title.trim(),
        collegeName: collegeName.trim(),
        location: location ? location.trim() : 'Tamil Nadu',
        eventDate: eventDate.trim(),
        eventTime: eventTime || '09:00 AM - 05:00 PM',
        eligibleBranches:
          typeof eligibleBranches === 'string'
            ? eligibleBranches
            : JSON.stringify(eligibleBranches || []),
        participatingCompanies:
          typeof participatingCompanies === 'string'
            ? participatingCompanies
            : JSON.stringify(participatingCompanies || []),
        expectedStudents: parseInt(expectedStudents) || 500,
        feeAmount: typeof feeAmount === 'number' ? feeAmount : parseFloat(feeAmount) || 99.0,
        tagCode: cleanTagCode,
        status: 'upcoming',
        coordinatorId,
        coordinatorName,
        coordinatorPhone,
        notes,
      },
    });

    return NextResponse.json({ success: true, event }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating job fair event:', error);
    return NextResponse.json(
      { error: 'Failed to create job fair event: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
