import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getEmployerId, getEmployerCookieOptions } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const employerId = await getEmployerId(req);
    if (!employerId) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      select: {
        id: true,
        companyName: true,
        email: true,
        industry: true,
        contactPerson: true,
        contactPhone: true,
        address: true,
        about: true,
        gstNumber: true,
        logoUrl: true,
        website: true,
        isVerified: true,
        createdAt: true,
        subscriptions: {
          where: {
            status: 'active',
            expiresAt: { gt: new Date() }
          },
          orderBy: {
            createdAt: 'desc'
          }
        }
      },
    });

    if (!employer) {
      return NextResponse.json({ error: 'Employer not found' }, { status: 404 });
    }

    // Parse rich profile fields from about JSON if available
    let parsedAbout = employer.about || '';
    let tagline = '';
    let bannerUrl = '';
    let companySize = '10,000+ employees (Enterprise)';
    let foundedYear = '1996';
    let culture = '';
    let benefits = '';
    let hrEmail = employer.email || '';
    let linkedinUrl = '';

    if (employer.about && employer.about.trim().startsWith('{')) {
      try {
        const json = JSON.parse(employer.about);
        parsedAbout = json.about ?? parsedAbout;
        tagline = json.tagline ?? tagline;
        bannerUrl = json.bannerUrl ?? bannerUrl;
        companySize = json.companySize ?? companySize;
        foundedYear = json.foundedYear ?? foundedYear;
        culture = json.culture ?? culture;
        benefits = json.benefits ?? benefits;
        hrEmail = json.hrEmail ?? hrEmail;
        linkedinUrl = json.linkedinUrl ?? linkedinUrl;
      } catch {
        // keep defaults
      }
    } else {
      // If company has default descriptions or Zoho
      const isZoho = employer.companyName?.toLowerCase().includes('zoho');
      if (isZoho) {
        tagline = 'People Products Possibilities';
        foundedYear = '1996';
        companySize = '10,000+ employees (Enterprise)';
        parsedAbout = parsedAbout || 'Zoho offers beautifully smart software to help you grow your business. Over 100 million users worldwide across 150+ countries trust Zoho with their workplace productivity, customer relationship management, cloud applications, and business operations.';
        culture = 'At Zoho, we believe in building conviction-driven technology without venture capital pressure. We prioritize deep engineering, long-term autonomy, continuous innovation, and employee wellness.';
        benefits = 'Comprehensive Health & Wellness Insurance\nFlexible Remote & Hybrid Work Policies\nLearning Stipends & Continuous Upskilling\nFree Gourmet Cafeteria & Recreation Lounges';
        hrEmail = 'recruiter@zoho.com';
        linkedinUrl = 'https://www.linkedin.com/company/zoho';
      }
    }

    return NextResponse.json({
      employer: {
        ...employer,
        about: parsedAbout,
        tagline,
        bannerUrl,
        companySize,
        foundedYear,
        culture,
        benefits,
        hrEmail,
        linkedinUrl
      }
    });
  } catch {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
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
      website,
      industry,
      companySize,
      address, // Headquarters / Location
      foundedYear,
      about,
      culture,
      benefits,
      hrEmail,
      linkedinUrl,
      tagline,
      bannerUrl,
      logoUrl
    } = body;

    const aboutPayload = JSON.stringify({
      about: (about || '').trim(),
      culture: (culture || '').trim(),
      benefits: (benefits || '').trim(),
      tagline: (tagline || '').trim(),
      bannerUrl: bannerUrl || '',
      companySize: companySize || '10,000+ employees (Enterprise)',
      foundedYear: (foundedYear || '').trim(),
      hrEmail: (hrEmail || '').trim(),
      linkedinUrl: (linkedinUrl || '').trim()
    });

    const updated = await prisma.employer.update({
      where: { id: employerId },
      data: {
        companyName: companyName ? companyName.trim() : undefined,
        website: website ? website.trim() : undefined,
        industry: industry ? industry.trim() : undefined,
        address: address ? address.trim() : undefined,
        logoUrl: logoUrl !== undefined ? logoUrl : undefined,
        about: aboutPayload
      }
    });

    return NextResponse.json({
      success: true,
      employer: {
        ...updated,
        about: about || '',
        tagline: tagline || '',
        bannerUrl: bannerUrl || '',
        companySize: companySize || '10,000+ employees (Enterprise)',
        foundedYear: foundedYear || '',
        culture: culture || '',
        benefits: benefits || '',
        hrEmail: hrEmail || '',
        linkedinUrl: linkedinUrl || ''
      }
    });
  } catch (err: any) {
    console.error('Update employer profile error:', err);
    return NextResponse.json({ error: 'Failed to update company profile' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const response = NextResponse.json({ success: true });
  response.cookies.set('employer_token', '', getEmployerCookieOptions(req, true));
  return response;
}
