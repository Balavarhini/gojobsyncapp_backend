import { NextResponse } from 'next/server';
import { generateTestCaseExcelTemplate } from '@/lib/qaHelpers';

export async function GET() {
  try {
    const fileBytes = generateTestCaseExcelTemplate();

    return new Response(Buffer.from(fileBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="GoJobSync_QA_TestCase_Template.xlsx"',
      },
    });
  } catch (error) {
    console.error('Failed to generate template:', error);
    return NextResponse.json({ error: 'Failed to generate Excel template' }, { status: 500 });
  }
}
