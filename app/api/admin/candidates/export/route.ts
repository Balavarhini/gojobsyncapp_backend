import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '5000', 10);
    const search = searchParams.get('search') || '';
    const sourceTab = searchParams.get('sourceTab') || 'all';

    // Advanced Filters
    const department = searchParams.get('department') || '';
    const stateFilter = searchParams.get('state') || '';
    const cityFilter = searchParams.get('city') || '';
    const salary = searchParams.get('salary') || '';
    const experienceFilter = searchParams.get('experience') || '';
    const employmentType = searchParams.get('employmentType') || '';
    const education = searchParams.get('education') || '';
    const noticePeriod = searchParams.get('noticePeriod') || '';
    const relocation = searchParams.get('relocation') || '';
    const diversity = searchParams.get('diversity') || '';

    const andConditions: any[] = [];

    // Search query
    if (search) {
      const fields = ['name', 'email', 'phone', 'currentRole'];
      if (search.includes(' OR ') || search.includes(' AND ') || search.includes(' NOT ')) {
        const orParts = search.split(/\s+OR\s+/i);
        const orConditions = orParts.map(part => {
          const andParts = part.split(/\s+AND\s+/i);
          const andConditionsList = andParts.map(term => {
            const isNot = term.trim().toUpperCase().startsWith('NOT ');
            const actualTerm = isNot ? term.trim().substring(4).trim() : term.trim();
            const cleanTerm = actualTerm.replace(/^"|"$/g, '');

            const fieldConditions = fields.map(f => ({
              [f]: { contains: cleanTerm, mode: 'insensitive' }
            }));

            if (isNot) {
              return { NOT: { OR: fieldConditions } };
            } else {
              return { OR: fieldConditions };
            }
          });

          return andConditionsList.length > 1 ? { AND: andConditionsList } : andConditionsList[0];
        });
        andConditions.push({ OR: orConditions });
      } else {
        andConditions.push({
          OR: fields.map(f => ({ [f]: { contains: search, mode: 'insensitive' } }))
        });
      }
    }

    // Advanced filters matching
    if (department) {
      andConditions.push({ currentRole: { contains: department.split(' ')[0], mode: 'insensitive' } });
    }
    if (stateFilter) {
      andConditions.push({ location: { contains: stateFilter, mode: 'insensitive' } });
    }
    if (cityFilter) {
      andConditions.push({
        OR: [
          { location: { contains: cityFilter, mode: 'insensitive' } },
          { preferredLocations: { contains: cityFilter, mode: 'insensitive' } }
        ]
      });
    }
    if (salary) {
      andConditions.push({ expectedSalary: { contains: salary, mode: 'insensitive' } });
    }
    if (experienceFilter) {
      if (experienceFilter === 'fresher') {
        andConditions.push({ OR: [{ experience: '0' }, { experience: 'fresher' }, { experience: { contains: 'fresher', mode: 'insensitive' } }] });
      } else {
        andConditions.push({ NOT: { OR: [{ experience: '0' }, { experience: 'fresher' }] } });
      }
    }
    if (education) {
      andConditions.push({ education: { contains: education, mode: 'insensitive' } });
    }
    if (noticePeriod) {
      andConditions.push({ noticePeriod: { contains: noticePeriod, mode: 'insensitive' } });
    }
    if (diversity && diversity !== 'Any Gender') {
      andConditions.push({ gender: { equals: diversity, mode: 'insensitive' } });
    }

    // Source Tab filtering
    if (sourceTab === 'applied') {
      andConditions.push({
        OR: [
          { source: 'applied' },
          { appliedFor: { not: null } }
        ]
      });
    } else if (sourceTab === 'new_register') {
      andConditions.push({ source: 'portal_registration' });
    } else if (sourceTab === 'registered') {
      andConditions.push({
        source: { notIn: ['applied', 'excel_upload'] },
        appliedFor: null
      });
    } else if (sourceTab === 'excel_upload') {
      andConditions.push({ source: 'excel_upload' });
    }

    const whereClause = andConditions.length > 0 ? { AND: andConditions } : {};

    let candidates: any[] = [];
    const skip = (page - 1) * limit;

    if (sourceTab === 'new_register') {
      const caConditions: any[] = [];
      if (search) {
        caConditions.push({
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } }
          ]
        });
      }
      if (stateFilter) {
        caConditions.push({ location: { contains: stateFilter, mode: 'insensitive' } });
      }
      if (cityFilter) {
        caConditions.push({ location: { contains: cityFilter, mode: 'insensitive' } });
      }
      if (education) {
        caConditions.push({ education: { contains: education, mode: 'insensitive' } });
      }
      const caWhere = caConditions.length > 0 ? { AND: caConditions } : {};

      const accounts = await (prisma as any).candidateAccount.findMany({
        where: caWhere,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });

      candidates = accounts.map((a: any) => ({
        id: a.id,
        name: a.name,
        email: a.email,
        phone: a.phone,
        location: a.location || 'Not specified',
        createdAt: a.createdAt || new Date(),
        currentCompany: '',
        currentRole: a.headline || '',
        expectedSalary: '',
        preferredLocations: '',
        noticePeriod: '',
        currentSalary: '',
        experience: a.experience || '',
        requirement: null,
        appliedFor: null
      }));
    } else {
      candidates = await prisma.candidate.findMany({
        where: whereClause,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          location: true,
          createdAt: true,
          currentCompany: true,
          currentRole: true,
          expectedSalary: true,
          preferredLocations: true,
          noticePeriod: true,
          currentSalary: true,
          experience: true,
          requirement: {
            select: {
              title: true
            }
          },
          appliedFor: true
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      });
    }

    return NextResponse.json({ candidates });
  } catch (error: any) {
    console.error('Candidate Export API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch export data' }, { status: 500 });
  }
}
