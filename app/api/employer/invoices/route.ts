import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';

async function getEmployerEmail(req: NextRequest): Promise<string | null> {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) return null;
    
    // Fetch employer email by ID
    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      select: { email: true }
    });
    
    return employer?.email || null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      select: { email: true, companyName: true }
    });

    if (!employer?.email) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const invoices = await (prisma as any).invoice.findMany({
      where: {
        OR: [
          { email: employer.email },
          ...(employer.companyName ? [{ companyName: employer.companyName }] : [])
        ]
      },
      orderBy: { paidAt: 'desc' },
    });

    return NextResponse.json({ invoices, employerName: employer.companyName, employerEmail: employer.email });
  } catch (error) {
    console.error('Error fetching employer invoices:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
