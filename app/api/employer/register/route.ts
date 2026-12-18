import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { JWT_SECRET, getEmployerCookieOptions } from '@/lib/auth';
import { validateEmail } from '@/lib/emailValidator';

export async function POST(req: NextRequest) {
  try {
    const {
      companyName, gstNumber, address, contactPerson, contactPhone,
      email, password, industry, about
    } = await req.json();

    if (!companyName || !email || !password || !gstNumber) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      return NextResponse.json({ error: emailValidation.error }, { status: 400 });
    }

    const cleanEmail = emailValidation.cleanEmail;

    const existing = await prisma.employer.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const employer = await prisma.employer.create({
      data: {
        companyName,
        gstNumber,
        address: address || '',
        contactPerson: contactPerson || '',
        contactPhone: contactPhone || '',
        email: cleanEmail,
        password: hashedPassword,
        industry: industry || 'Other',
        about: about || '',
        isVerified: true,
      },
    });

    // Generate JWT auth token immediately upon registration
    const token = await new SignJWT({
      employerId: employer.id,
      email: employer.email,
      companyName: employer.companyName,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    const response = NextResponse.json({
      success: true,
      token,
      employer: {
        id: employer.id,
        companyName: employer.companyName,
        email: employer.email,
        industry: employer.industry,
        contactPerson: employer.contactPerson,
      },
    });

    // Set cookie immediately so user is authenticated
    response.cookies.set('employer_token', token, getEmployerCookieOptions(req));

    return response;
  } catch (err) {
    console.error('employer register error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
