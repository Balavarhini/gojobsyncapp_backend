import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const candidateId = searchParams.get('candidateId');

    if (!candidateId) {
      return NextResponse.json({ error: 'Candidate ID is required' }, { status: 400 });
    }

    // Fetch site popup config for event details
    const popupConfig = await (prisma as any).sitePopupConfig.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    // Find registration with linked event details
    const registration = await (prisma as any).megaJobFairRegistration.findFirst({
      where: { candidateAccountId: candidateId },
      orderBy: { registeredAt: 'desc' },
      include: {
        jobFairEvent: true,
      },
    });

    let parsedLocations = [];
    if (popupConfig?.locationsJson) {
      try {
        parsedLocations = JSON.parse(popupConfig.locationsJson);
      } catch {}
    }

    const eventConfigWithLocations = {
      ...popupConfig,
      locations: parsedLocations,
    };

    if (!registration) {
      return NextResponse.json({
        registered: false,
        eventConfig: eventConfigWithLocations,
      });
    }

    // Find invoice
    const invoice = await (prisma as any).candidateInvoice.findFirst({
      where: {
        candidateAccountId: candidateId,
        invoiceNumber: registration.invoiceNumber || undefined,
      },
    });

    // Check if event has concluded / completed
    const isExpired = registration.jobFairEvent?.status === 'completed';

    return NextResponse.json({
      registered: true,
      registration,
      invoice,
      eventConfig: eventConfigWithLocations,
      isExpired,
      eventStatus: registration.jobFairEvent?.status || 'upcoming',
    });
  } catch (error: any) {
    console.error('Error fetching my-pass:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pass details: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
