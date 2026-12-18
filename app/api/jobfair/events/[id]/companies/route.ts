import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    let event: any = null;
    if (id !== 'all') {
      event = await (prisma as any).jobFairEvent.findUnique({
        where: { id },
      });
    }

    let whereClause: any = {};
    if (id !== 'all' && event) {
      whereClause = {
        OR: [
          { jobFairEventId: id },
          ...(event.tagCode ? [{ tagNumber: { contains: event.tagCode, mode: 'insensitive' } }] : []),
          { location: { contains: event.location, mode: 'insensitive' } },
          { selectedVenue: { contains: event.collegeName, mode: 'insensitive' } },
        ],
      };
    }

    const registrations = await (prisma as any).jobFairCompanyRegistration.findMany({
      where: whereClause,
      include: {
        employer: {
          select: {
            id: true,
            companyName: true,
            email: true,
            contactPerson: true,
            contactPhone: true,
            address: true,
            industry: true,
            logoUrl: true,
          },
        },
      },
      orderBy: { registeredAt: 'desc' },
    });

    const formattedCompanies = registrations.map((r: any) => {
      let reps = [];
      try {
        reps = JSON.parse(r.representatives || '[]');
      } catch {}

      let roles = [];
      try {
        roles = JSON.parse(r.jobRoles || '[]');
      } catch {}

      return {
        id: r.id,
        tagNumber: r.tagNumber,
        companyName: r.companyName,
        email: r.companyEmail,
        phone: r.companyPhone,
        address: r.companyAddress,
        location: r.location,
        selectedCity: r.selectedCity,
        selectedVenue: r.selectedVenue,
        selectedEventDate: r.selectedEventDate,
        repCount: r.repCount,
        representatives: reps,
        domain: r.domain,
        totalOpenings: r.totalOpenings,
        jobRoles: roles,
        tier: r.tier,
        amount: r.amount,
        gstAmount: r.gstAmount,
        totalAmount: r.totalAmount,
        paymentStatus: r.paymentStatus,
        invoiceNumber: r.invoiceNumber,
        freeJobsAllocated: r.freeJobsAllocated,
        freeJobsUsed: r.freeJobsUsed,
        registeredAt: r.registeredAt,
      };
    });

    return NextResponse.json({
      success: true,
      event,
      totalCompanies: formattedCompanies.length,
      companies: formattedCompanies,
    });
  } catch (error: any) {
    console.error('Error fetching event companies:', error);
    return NextResponse.json(
      { error: 'Failed to fetch registered companies: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
