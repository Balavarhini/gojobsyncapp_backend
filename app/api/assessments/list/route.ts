import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role') || '';
    const status = searchParams.get('status') || '';
    const candidateEmail = searchParams.get('candidateEmail') || '';

    const conditions: any[] = [];

    if (candidateEmail) {
      conditions.push({ email: { equals: candidateEmail.trim(), mode: 'insensitive' } });
    }

    if (search) {
      conditions.push({
        OR: [
          { candidateName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { jobRole: { contains: search, mode: 'insensitive' } }
        ]
      });
    }

    if (role && role !== 'All Roles') {
      conditions.push({ jobRole: role });
    }

    if (status && status !== 'All Status') {
      if (status === 'Pass' || status === 'Fail') {
        conditions.push({ overallResult: status });
      } else {
        conditions.push({ hiringRecommendation: status });
      }
    }

    const whereClause = conditions.length > 0 ? { AND: conditions } : {};

    const results = await (prisma as any).assessmentResult.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({ success: true, results });
  } catch (err: any) {
    console.error('Fetch assessments API error:', err);
    return NextResponse.json({ error: err.message || 'Failed to fetch assessments' }, { status: 500 });
  }
}
