import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const totalRegistrations = await prisma.candidateAccount.count();
    
    // Profiles completed (has resume)
    const profilesCompleted = await prisma.candidateAccount.count({
      where: { resumeUrl: { not: null } }
    });

    // Jobs applied
    const jobsApplied = await prisma.candidateApplication.count();

    // Shortlisted / Selected
    const selections = await prisma.candidateApplication.count({
      where: {
        status: { in: ['Shortlisted', 'Selected', 'Hired'] }
      }
    });

    const funnel = [
      { step: 'Portal Registrations', count: totalRegistrations, color: '#3b82f6' }, // blue
      { step: 'Profiles Completed', count: profilesCompleted, color: '#8b5cf6' }, // purple
      { step: 'Job Applications', count: jobsApplied, color: '#10b981' }, // green
      { step: 'Shortlisted/Selected', count: selections, color: '#f59e0b' } // amber
    ];

    return NextResponse.json({ funnel });
  } catch (error: any) {
    console.error('Error fetching conversion analytics:', error);
    return NextResponse.json({ error: 'Failed to fetch conversion analytics' }, { status: 500 });
  }
}
