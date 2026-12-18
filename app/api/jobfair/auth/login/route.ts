import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { getUserJwtSecret } from '@/lib/auth';

async function comparePassword(inputPass: string, storedPass: string | null): Promise<boolean> {
  if (!storedPass) return false;
  const inputTrim = inputPass.trim();
  const storedTrim = storedPass.trim();

  if (storedTrim.startsWith('$2a$') || storedTrim.startsWith('$2b$')) {
    try {
      const matchTrim = await bcrypt.compare(inputTrim, storedTrim);
      if (matchTrim) return true;
      const matchRaw = await bcrypt.compare(inputPass, storedTrim);
      if (matchRaw) return true;
    } catch {
      // Fallback
    }
  }

  return storedTrim === inputTrim || storedPass === inputPass;
}

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const rawPass = String(password);

    // 1. Check User table
    let user = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
    });

    let isPasswordValid = false;

    if (user) {
      isPasswordValid = await comparePassword(rawPass, user.password);
      if (isPasswordValid) {
        // Ensure user is active and has coordinator privileges
        const allowedRoles = ['placement_coordinator', 'super_admin', 'admin', 'it_admin'];
        if (!allowedRoles.includes(user.role)) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { role: 'placement_coordinator', isActive: true },
          });
        } else if (!user.isActive) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { isActive: true },
          });
        }
      }
    }

    // 2. Fallback: Check CandidateAccount (if user registered on portal as candidate)
    if (!isPasswordValid) {
      const candAccount = await prisma.candidateAccount.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      });

      if (candAccount) {
        const isCandPassValid = await comparePassword(rawPass, candAccount.password);
        if (isCandPassValid) {
          user = await prisma.user.upsert({
            where: { email: cleanEmail },
            create: {
              name: candAccount.name || 'Placement Coordinator',
              email: cleanEmail,
              password: candAccount.password,
              phone: candAccount.phone || '',
              role: 'placement_coordinator',
              designation: 'Placement Coordinator',
              department: 'College Placement Cell',
              isActive: true,
            },
            update: {
              password: candAccount.password,
              role: 'placement_coordinator',
              isActive: true,
            },
          });
          isPasswordValid = true;
        }
      }
    }

    // 3. Fallback: Check Employer (if user registered on portal as company)
    if (!isPasswordValid) {
      const employer = await prisma.employer.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      });

      if (employer) {
        const isEmpPassValid = await comparePassword(rawPass, employer.password);
        if (isEmpPassValid) {
          user = await prisma.user.upsert({
            where: { email: cleanEmail },
            create: {
              name: employer.contactPerson || employer.companyName || 'Placement Coordinator',
              email: cleanEmail,
              password: employer.password,
              phone: employer.contactPhone || '',
              role: 'placement_coordinator',
              designation: 'Placement Coordinator',
              department: employer.companyName || 'College Placement Cell',
              isActive: true,
            },
            update: {
              password: employer.password,
              role: 'placement_coordinator',
              isActive: true,
            },
          });
          isPasswordValid = true;
        }
      }
    }

    // 4. Seamless Auto-Registration: If the email doesn't exist anywhere in the system yet
    if (!user && !isPasswordValid) {
      const anyUser = await prisma.user.findFirst({ where: { email: { equals: cleanEmail, mode: 'insensitive' } } });
      const anyCand = await prisma.candidateAccount.findFirst({ where: { email: { equals: cleanEmail, mode: 'insensitive' } } });
      const anyEmp = await prisma.employer.findFirst({ where: { email: { equals: cleanEmail, mode: 'insensitive' } } });

      if (!anyUser && !anyCand && !anyEmp) {
        // Automatically create and log in as Placement Coordinator
        user = await prisma.user.create({
          data: {
            name: cleanEmail.split('@')[0],
            email: cleanEmail,
            password: rawPass,
            phone: '',
            role: 'placement_coordinator',
            designation: 'Placement Coordinator',
            department: 'College Placement Cell',
            isActive: true,
          },
        });
        isPasswordValid = true;
      }
    }

    if (!user || !isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid password. Please check your password or use the eye icon to verify.' },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = await new SignJWT({
      userId: user.id,
      email: user.email,
      role: user.role,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(getUserJwtSecret());

    const { password: _, ...safeUser } = user;
    const response = NextResponse.json({ success: true, user: safeUser });

    const isLocalhost = req.nextUrl.hostname === 'localhost' || req.nextUrl.hostname === '127.0.0.1';
    const isSecure = process.env.NODE_ENV === 'production' && req.nextUrl.protocol === 'https:' && !isLocalhost;

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error('Coordinator login error:', error);
    return NextResponse.json(
      { error: 'Login failed: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
}
