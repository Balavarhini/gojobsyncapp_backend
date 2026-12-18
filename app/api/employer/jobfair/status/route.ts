import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ registered: false, error: 'Not authenticated' }, { status: 401 });
    }

    const registration = await (prisma as any).jobFairCompanyRegistration.findFirst({
      where: { employerId },
      orderBy: { registeredAt: 'desc' },
      include: {
        jobFairEvent: true,
      },
    });

    if (!registration) {
      return NextResponse.json({ registered: false });
    }

    let reps = [];
    try {
      reps = JSON.parse(registration.representatives || '[]');
    } catch {}

    let roles = [];
    try {
      roles = JSON.parse(registration.jobRoles || '[]');
    } catch {}

    return NextResponse.json({
      registered: true,
      registration: {
        id: registration.id,
        tagNumber: registration.tagNumber,
        companyName: registration.companyName,
        companyEmail: registration.companyEmail,
        companyPhone: registration.companyPhone,
        companyAddress: registration.companyAddress,
        location: registration.location,
        selectedCity: registration.selectedCity,
        selectedVenue: registration.selectedVenue,
        selectedEventDate: registration.selectedEventDate,
        repCount: registration.repCount,
        representatives: reps,
        domain: registration.domain,
        totalOpenings: registration.totalOpenings,
        jobRoles: roles,
        tier: registration.tier,
        amount: registration.amount,
        gstAmount: registration.gstAmount,
        totalAmount: registration.totalAmount,
        invoiceNumber: registration.invoiceNumber,
        freeJobsAllocated: registration.freeJobsAllocated,
        isExpired: registration.jobFairEvent?.status === 'completed',
        event: registration.jobFairEvent
          ? {
              id: registration.jobFairEvent.id,
              title: registration.jobFairEvent.title,
              collegeName: registration.jobFairEvent.collegeName,
              location: registration.jobFairEvent.location,
              eventDate: registration.jobFairEvent.eventDate,
              status: registration.jobFairEvent.status,
            }
          : null,
      },
    });
  } catch (error: any) {
    console.error('Error fetching employer job fair status:', error);
    return NextResponse.json(
      { registered: false, error: error.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
