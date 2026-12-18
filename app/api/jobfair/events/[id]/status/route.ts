import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return handleStatusUpdate(req, params);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return handleStatusUpdate(req, params);
}

async function handleStatusUpdate(
  req: NextRequest,
  paramsPromise: Promise<{ id: string }>
) {
  try {
    const { id } = await paramsPromise;
    const body = await req.json();
    const { status } = body;

    const validStatuses = ['upcoming', 'active', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    const event = await (prisma as any).jobFairEvent.findUnique({
      where: { id },
    });

    if (!event) {
      return NextResponse.json({ error: 'Job Fair Event not found' }, { status: 404 });
    }

    // Update the event status
    const updatedEvent = await (prisma as any).jobFairEvent.update({
      where: { id },
      data: {
        status,
        updatedAt: new Date(),
      },
    });

    // Count affected registrations
    const studentCount = await (prisma as any).megaJobFairRegistration.count({
      where: {
        OR: [
          { jobFairEventId: id },
          ...(event.tagCode ? [{ tagNumber: { contains: event.tagCode, mode: 'insensitive' } }] : []),
          { collegeName: { contains: event.collegeName, mode: 'insensitive' } },
        ],
      },
    });

    let companyCount = 0;
    try {
      companyCount = await (prisma as any).jobFairCompanyRegistration.count({
        where: {
          OR: [
            { jobFairEventId: id },
            ...(event.tagCode ? [{ tagNumber: { contains: event.tagCode, mode: 'insensitive' } }] : []),
            { location: { contains: event.location, mode: 'insensitive' } },
            { selectedVenue: { contains: event.collegeName, mode: 'insensitive' } },
          ],
        },
      });
    } catch {}

    const isCompleted = status === 'completed';

    return NextResponse.json({
      success: true,
      event: updatedEvent,
      affectedStudents: studentCount,
      affectedCompanies: companyCount,
      isExpired: isCompleted,
      message: isCompleted
        ? `Event marked as COMPLETED. All ${studentCount} student tags and ${companyCount} company stall passes are now EXPIRED.`
        : `Event status updated to "${status}". Tags are now active.`,
    });
  } catch (error: any) {
    console.error('Error updating event status:', error);
    return NextResponse.json(
      { error: 'Failed to update event status: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
