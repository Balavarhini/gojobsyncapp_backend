import { NextRequest, NextResponse } from 'next/server';
import { getEmployerId } from '@/lib/auth';
import { getTopMatchesForJob } from '@/lib/atsMatcher';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const employerId = await getEmployerId(req);
  if (!employerId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    // Dynamically calculate top matching candidates for this job
    const matches = await getTopMatchesForJob(id, 25);

    return NextResponse.json(
      { matches },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (error: any) {
    console.error('Error fetching job matches:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch matches' },
      { status: 500 }
    );
  }
}
