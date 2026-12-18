import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    const where: any = {};
    if (projectId) where.projectId = projectId;

    const testCases = await prisma.testCase.findMany({
      where,
      include: {
        project: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(testCases);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch test cases' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();

    if (!data.title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Resolve authorId to valid User ID if passed as name or email
    let finalAuthorId = data.authorId || null;
    if (finalAuthorId) {
      try {
        const matchedUser = await prisma.user.findFirst({
          where: {
            OR: [
              { id: finalAuthorId },
              { email: { equals: finalAuthorId, mode: 'insensitive' } },
              { name: { equals: finalAuthorId, mode: 'insensitive' } }
            ]
          },
          select: { id: true }
        });
        if (matchedUser) {
          finalAuthorId = matchedUser.id;
        }
      } catch (err) {
        console.warn('Author resolution failed, fallback to raw id:', err);
      }
    }

    const testCase = await prisma.testCase.create({
      data: {
        title: data.title,
        description: data.description || '',
        status: data.status || 'pending',
        projectId: data.projectId || null,
        authorId: finalAuthorId,
      }
    });

    // Notify assigned author / tester / developer
    if (testCase.authorId) {
      try {
        let projectName = 'Assigned Project';
        if (testCase.projectId) {
          const p = await prisma.project.findUnique({
            where: { id: testCase.projectId },
            select: { name: true }
          });
          if (p?.name) projectName = p.name;
        }

        await prisma.notification.create({
          data: {
            userId: testCase.authorId,
            title: `🧪 New Test Case Assigned: ${testCase.title}`,
            message: `You were assigned as Author / Tester for "${testCase.title}" in ${projectName}.`,
            type: 'info',
            link: '/crm/tech/test-cases',
          }
        });
      } catch (notifErr) {
        console.error('Failed to dispatch notification to test author:', notifErr);
      }
    }

    return NextResponse.json(testCase, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create test case' }, { status: 500 });
  }
}
