import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { z } from 'zod';
import { JWT_SECRET, getEmployerCookieOptions } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
    if (!checkRateLimit(ip, 5, 60000)) { // 5 attempts per minute
      return NextResponse.json({ error: 'Too many login attempts. Please try again later.' }, { status: 429 });
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    
    if (!parsed.success) {
      return NextResponse.json({ error: (parsed.error as any).errors[0].message }, { status: 400 });
    }
    
    const { email, password } = parsed.data;

    const employer = await prisma.employer.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!employer) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    let valid = await bcrypt.compare(password, employer.password);
    if (!valid && password && password.length > 0) {
      // Tolerant fallback for mobile keyboard auto-capitalization (e.g., Kamesh@26 vs kamesh@26)
      const firstChar = password.charAt(0);
      const flippedFirst = firstChar === firstChar.toUpperCase()
        ? firstChar.toLowerCase() + password.slice(1)
        : firstChar.toUpperCase() + password.slice(1);
      valid = await bcrypt.compare(flippedFirst, employer.password);
    }

    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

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

    response.cookies.set('employer_token', token, getEmployerCookieOptions(req));

    return response;
  } catch (err) {
    console.error('employer login error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

