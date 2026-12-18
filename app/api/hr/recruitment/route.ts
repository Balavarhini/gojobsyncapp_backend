import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Fetch all job requirements
    const jobs = await prisma.jobRequirement.findMany({
      orderBy: { id: 'desc' }
    });

    // We need to count applications and placements for each job.
    // However, CandidateApplication maps to requirementId.
    
    // We'll map the jobs to include these counts via separate queries since Prisma counts can be tricky with optional relations
    const enrichedJobs = await Promise.all(jobs.map(async (job) => {
      const applicantCount = await prisma.candidateApplication.count({
        where: { requirementId: job.id }
      });
      
      const interviewCount = await prisma.interview.count({
        where: { requirementId: job.id }
      });

      const hiredCount = await prisma.placement.count({
        where: { requirementId: job.id }
      });

      // Also get the client name
      const client = await prisma.client.findUnique({
        where: { id: job.clientId },
        select: { companyName: true }
      });

      return {
        ...job,
        clientName: client?.companyName || 'Unknown Client',
        applicantCount,
        interviewCount,
        hiredCount,
      };
    }));

    return NextResponse.json(enrichedJobs);
  } catch (error) {
    console.error('HR Recruitment API error:', error);
    return NextResponse.json({ error: 'Failed to fetch recruitment data' }, { status: 500 });
  }
}
