import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { serializeTestCaseDetails } from '@/lib/qaHelpers';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, testCases, authorId } = body;

    if (!Array.isArray(testCases) || testCases.length === 0) {
      return NextResponse.json({ error: 'No test cases provided for import' }, { status: 400 });
    }

    let importedCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    // Get existing titles in project to avoid immediate duplicates if any
    const existing = await prisma.testCase.findMany({
      where: projectId ? { projectId } : {},
      select: { title: true }
    });
    const existingTitles = new Set(existing.map(e => e.title.toLowerCase().trim()));

    for (let i = 0; i < testCases.length; i++) {
      const row = testCases[i];
      const title = (row['Test Scenario'] || row['Title'] || row['testScenario'] || row['title'] || '').trim();
      const testCaseId = (row['Test Case ID'] || row['testCaseId'] || `TC-${Date.now().toString().slice(-4)}-${i + 1}`).trim();
      const moduleName = (row['Module'] || row['module'] || 'General').trim();
      const expectedResult = (row['Expected Result'] || row['expectedResult'] || '').trim();

      if (!title) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Missing Test Scenario / Title`);
        continue;
      }

      // If duplicate title exists in this project, skip or tag
      if (existingTitles.has(title.toLowerCase())) {
        skippedCount++;
        errors.push(`Row ${i + 1}: Duplicate test scenario "${title}"`);
        continue;
      }

      const richDetails = {
        testCaseId,
        module: moduleName,
        testScenario: title,
        precondition: (row['Precondition'] || row['precondition'] || '').trim(),
        testSteps: (row['Test Steps'] || row['testSteps'] || '').trim(),
        testData: (row['Test Data'] || row['testData'] || '').trim(),
        expectedResult,
        priority: row['Priority'] || row['priority'] || 'Medium',
        severity: row['Severity'] || row['severity'] || 'Minor',
        executionStatus: 'Not Executed',
        rawText: title,
      };

      await prisma.testCase.create({
        data: {
          title: `${testCaseId ? `[${testCaseId}] ` : ''}${title}`,
          description: serializeTestCaseDetails(richDetails),
          status: 'pending',
          projectId: projectId || null,
          authorId: authorId || null,
        }
      });

      existingTitles.add(title.toLowerCase());
      importedCount++;
    }

    return NextResponse.json({
      success: true,
      importedCount,
      skippedCount,
      errors: errors.slice(0, 10),
      totalProcessed: testCases.length,
    });
  } catch (error: any) {
    console.error('Error during bulk test case import:', error);
    return NextResponse.json({ error: error.message || 'Failed to import test cases' }, { status: 500 });
  }
}
