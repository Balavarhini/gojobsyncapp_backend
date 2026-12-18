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

    // Build query: if specific event, match event id or college name
    let whereClause: any = {};
    if (id !== 'all' && event) {
      whereClause = {
        OR: [
          { jobFairEventId: id },
          ...(event.tagCode ? [{ tagNumber: { contains: event.tagCode, mode: 'insensitive' } }] : []),
          { collegeName: { contains: event.collegeName, mode: 'insensitive' } },
        ],
      };
    }

    const registrations = await (prisma as any).megaJobFairRegistration.findMany({
      where: whereClause,
      include: {
        candidateAccount: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            skills: true,
            experience: true,
            location: true,
            resumeUrl: true,
            hasResumePackage: true,
            hasPortfolioPackage: true,
            portfolioSlug: true,
          },
        },
      },
      orderBy: { registeredAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      event,
      totalStudents: registrations.length,
      students: registrations.map((r: any) => ({
        id: r.id,
        tagNumber: r.tagNumber,
        name: r.candidateAccount?.name || 'N/A',
        email: r.candidateAccount?.email || 'N/A',
        phone: r.candidateAccount?.phone || 'N/A',
        collegeName: r.collegeName,
        degree: r.degree,
        department: r.department,
        cgpa: r.cgpa,
        passingYear: r.passingYear,
        amount: r.amount,
        paymentStatus: r.paymentStatus,
        invoiceNumber: r.invoiceNumber,
        registeredAt: r.registeredAt,
        resumeUrl: r.candidateAccount?.resumeUrl || null,
        skills: r.candidateAccount?.skills || '[]',
        portfolioSlug: r.candidateAccount?.portfolioSlug || null,
      })),
    });
  } catch (error: any) {
    console.error('Error fetching event students:', error);
    return NextResponse.json(
      { error: 'Failed to fetch registered students: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
