import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const totalCandidates = await prisma.candidate.count();
    const totalEmployers = await prisma.employer.count();

    // Candidates missing critical info (e.g., missing resume or current role)
    const incompleteCandidates = await prisma.candidate.count({
      where: {
        OR: [
          { resumeUrl: null },
          { currentRole: null },
          { expectedSalary: null }
        ]
      }
    });

    // Employers missing logo or website
    const incompleteEmployers = await prisma.employer.count({
      where: {
        OR: [
          { logoUrl: null },
          { website: null }
        ]
      }
    });

    // To find duplicates, we will use raw queries or group by in Prisma
    const candidateEmails = await prisma.candidate.groupBy({
      by: ['email'],
      having: {
        email: {
          _count: {
            gt: 1
          }
        }
      }
    });

    const candidatePhones = await prisma.candidate.groupBy({
      by: ['phone'],
      having: {
        phone: {
          _count: {
            gt: 1
          }
        }
      }
    });

    const employerEmails = await prisma.employer.groupBy({
      by: ['email'],
      having: {
        email: {
          _count: {
            gt: 1
          }
        }
      }
    });

    const totalDuplicates = candidateEmails.length + candidatePhones.length + employerEmails.length;

    return NextResponse.json({
      totalCandidates,
      totalEmployers,
      incompleteProfiles: incompleteCandidates + incompleteEmployers,
      totalDuplicates
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch data quality stats' }, { status: 500 });
  }
}
