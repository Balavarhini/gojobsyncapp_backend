import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      include: {
        subscriptions: {
          where: {
            status: 'active',
            expiresAt: { gt: new Date() }
          },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    const isZoho = employer.companyName?.toLowerCase().includes('zoho');
    const activeSub = employer.subscriptions?.[0];

    return NextResponse.json({
      success: true,
      settings: {
        companyName: employer.companyName || (isZoho ? 'Zoho Corporation' : ''),
        contactPerson: employer.contactPerson || (isZoho ? 'Zoho HR Recruiting Team' : 'Lead Recruiter'),
        email: employer.email || (isZoho ? 'recruiter@zoho.com' : ''),
        contactPhone: employer.contactPhone || (isZoho ? '+91 91762 47159' : ''),
        industry: employer.industry || (isZoho ? 'IT Services & Consulting' : ''),
        address: employer.address || (isZoho ? 'Chennai, Tamil Nadu, India' : ''),
        plan: {
          name: activeSub?.planName || 'Standard Plan',
          price: '₹1/month + GST',
          features: '1 + 1 Job Postings (1 Free) • Unlimited Applies • Job Boost',
          badge: 'ACTIVE PLAN',
          expiresAt: activeSub?.expiresAt || null
        }
      }
    });
  } catch (err: any) {
    console.error('Settings GET error:', err);
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await req.json();
    const {
      companyName,
      contactPerson,
      email,
      contactPhone,
      industry,
      address
    } = body;

    const updated = await prisma.employer.update({
      where: { id: employerId },
      data: {
        companyName: companyName ? companyName.trim() : undefined,
        contactPerson: contactPerson ? contactPerson.trim() : undefined,
        email: email ? email.trim().toLowerCase() : undefined,
        contactPhone: contactPhone ? contactPhone.trim() : undefined,
        industry: industry ? industry.trim() : undefined,
        address: address ? address.trim() : undefined
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Company details updated successfully',
      employer: updated
    });
  } catch (err: any) {
    console.error('Settings PUT error:', err);
    return NextResponse.json({ error: 'Failed to update company details' }, { status: 500 });
  }
}

// Password update handler
export async function POST(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ error: 'New passwords do not match' }, { status: 400 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId }
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    // Verify current password when employer already has a password configured
    if (employer.password) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Current password is required' }, { status: 400 });
      }
      const valid = await bcrypt.compare(currentPassword, employer.password);
      if (!valid) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.employer.update({
      where: { id: employerId },
      data: { password: hashedPassword }
    });

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (err: any) {
    console.error('Settings POST password error:', err);
    return NextResponse.json({ error: 'Failed to update password' }, { status: 500 });
  }
}

// Deactivate / Close Hiring Account
export async function DELETE(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Close all active jobs for this employer
    await prisma.employerJob.updateMany({
      where: { employerId, status: 'active' },
      data: { status: 'closed' }
    });

    const res = NextResponse.json({
      success: true,
      message: 'Employer hiring account deactivated. All active job postings closed.'
    });

    // Clear session cookie
    res.cookies.set('employer_token', '', {
      path: '/',
      maxAge: 0,
      expires: new Date(0),
    });
    return res;
  } catch (err: any) {
    console.error('Settings DELETE error:', err);
    return NextResponse.json({ error: 'Failed to deactivate account' }, { status: 500 });
  }
}
