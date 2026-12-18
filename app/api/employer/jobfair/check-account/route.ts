import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get('email');

    if (!email || !email.includes('@')) {
      return NextResponse.json({ exists: false });
    }

    const cleanEmail = email.trim().toLowerCase();
    const employer = await (prisma as any).employer.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        companyName: true,
        email: true,
        contactPerson: true,
        contactPhone: true,
        address: true,
        gstNumber: true,
        industry: true,
        about: true,
      },
    });

    if (!employer) {
      return NextResponse.json({ exists: false });
    }

    return NextResponse.json({
      exists: true,
      employer: {
        companyName: employer.companyName || '',
        contactPerson: employer.contactPerson || '',
        contactPhone: employer.contactPhone || '',
        address: employer.address || '',
        gstNumber: employer.gstNumber || '',
        industry: employer.industry || '',
        about: employer.about || '',
      },
    });
  } catch (error: any) {
    console.error('Error checking employer account:', error);
    return NextResponse.json({ exists: false }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = body.email;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ exists: false });
    }

    const cleanEmail = email.trim().toLowerCase();
    const employer = await (prisma as any).employer.findUnique({
      where: { email: cleanEmail },
      select: {
        id: true,
        companyName: true,
        email: true,
        contactPerson: true,
        contactPhone: true,
        address: true,
        gstNumber: true,
        industry: true,
        about: true,
      },
    });

    if (!employer) {
      return NextResponse.json({ exists: false });
    }

    return NextResponse.json({
      exists: true,
      employer: {
        companyName: employer.companyName || '',
        contactPerson: employer.contactPerson || '',
        contactPhone: employer.contactPhone || '',
        address: employer.address || '',
        gstNumber: employer.gstNumber || '',
        industry: employer.industry || '',
        about: employer.about || '',
      },
    });
  } catch (error: any) {
    console.error('Error checking employer account:', error);
    return NextResponse.json({ exists: false }, { status: 500 });
  }
}
