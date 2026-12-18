import * as XLSX from 'xlsx';

export interface RichTestCaseDetails {
  testCaseId?: string;
  module?: string;
  testScenario?: string;
  precondition?: string;
  testSteps?: string;
  testData?: string;
  expectedResult?: string;
  actualResult?: string;
  priority?: 'Critical' | 'High' | 'Medium' | 'Low' | string;
  severity?: 'Blocker' | 'Critical' | 'Major' | 'Minor' | 'Trivial' | string;
  executionStatus?: 'Passed' | 'Failed' | 'Blocked' | 'Not Executed' | 'Skipped' | string;
  executedAt?: string | null;
  executedBy?: string | null;
  rawText?: string;
}

export interface RichBugDetails {
  bugId?: string;
  module?: string;
  defectDescription?: string;
  expectedResult?: string;
  actualResult?: string;
  severity?: string;
  priority?: 'P1 - Urgent' | 'P2 - High' | 'P3 - Medium' | 'P4 - Low' | string;
  evidenceUrl?: string | null;
  retestDate?: string | null;
  retestResult?: 'Pass' | 'Fail' | null;
  retestNotes?: string | null;
  retestedBy?: string | null;
  linkedTestCaseId?: string | null;
  rawText?: string;
}

/**
 * Safely parse test case description JSON payload with fallback for plain text
 */
export function parseTestCaseDetails(description: string | null | undefined): RichTestCaseDetails {
  if (!description) {
    return {
      testCaseId: '',
      module: 'General',
      testScenario: '',
      precondition: '',
      testSteps: '',
      testData: '',
      expectedResult: '',
      actualResult: '',
      priority: 'Medium',
      severity: 'Minor',
      executionStatus: 'Not Executed',
      rawText: '',
    };
  }

  const trimmed = description.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        testCaseId: parsed.testCaseId || '',
        module: parsed.module || 'General',
        testScenario: parsed.testScenario || '',
        precondition: parsed.precondition || '',
        testSteps: parsed.testSteps || '',
        testData: parsed.testData || '',
        expectedResult: parsed.expectedResult || '',
        actualResult: parsed.actualResult || '',
        priority: parsed.priority || 'Medium',
        severity: parsed.severity || 'Minor',
        executionStatus: parsed.executionStatus || 'Not Executed',
        executedAt: parsed.executedAt || null,
        executedBy: parsed.executedBy || null,
        rawText: parsed.rawText || '',
      };
    } catch {}
  }

  // Fallback for plain string descriptions
  return {
    testCaseId: '',
    module: 'General',
    testScenario: '',
    precondition: '',
    testSteps: trimmed,
    testData: '',
    expectedResult: '',
    actualResult: '',
    priority: 'Medium',
    severity: 'Minor',
    executionStatus: 'Not Executed',
    rawText: trimmed,
  };
}

/**
 * Serialize rich test case details into JSON string for description column
 */
export function serializeTestCaseDetails(details: RichTestCaseDetails): string {
  return JSON.stringify(details);
}

/**
 * Safely parse bug description JSON payload with fallback for plain text
 */
export function parseBugDetails(description: string | null | undefined): RichBugDetails {
  if (!description) {
    return {
      bugId: '',
      module: 'General',
      defectDescription: '',
      expectedResult: '',
      actualResult: '',
      priority: 'P3 - Medium',
      evidenceUrl: null,
      retestDate: null,
      retestResult: null,
      retestNotes: null,
      retestedBy: null,
      linkedTestCaseId: null,
      rawText: '',
    };
  }

  const trimmed = description.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        bugId: parsed.bugId || '',
        module: parsed.module || 'General',
        defectDescription: parsed.defectDescription || parsed.rawText || '',
        expectedResult: parsed.expectedResult || '',
        actualResult: parsed.actualResult || '',
        priority: parsed.priority || 'P3 - Medium',
        evidenceUrl: parsed.evidenceUrl || null,
        retestDate: parsed.retestDate || null,
        retestResult: parsed.retestResult || null,
        retestNotes: parsed.retestNotes || null,
        retestedBy: parsed.retestedBy || null,
        linkedTestCaseId: parsed.linkedTestCaseId || null,
        rawText: parsed.rawText || '',
      };
    } catch {}
  }

  return {
    bugId: '',
    module: 'General',
    defectDescription: trimmed,
    expectedResult: '',
    actualResult: '',
    priority: 'P3 - Medium',
    evidenceUrl: null,
    retestDate: null,
    retestResult: null,
    retestNotes: null,
    retestedBy: null,
    linkedTestCaseId: null,
    rawText: trimmed,
  };
}

/**
 * Serialize rich bug details into JSON string for description column
 */
export function serializeBugDetails(details: RichBugDetails): string {
  return JSON.stringify(details);
}

/**
 * Safely download defect evidence image or screenshot across all browsers and formats
 */
export async function downloadEvidenceImage(
  url: string | null | undefined,
  defaultFilename = 'defect-evidence.png'
): Promise<void> {
  if (!url) return;

  try {
    // If it's a data URL / base64
    if (url.startsWith('data:')) {
      const a = document.createElement('a');
      a.href = url;
      a.download = defaultFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    // Try fetching as blob to bypass cross-origin browser download restrictions
    const res = await fetch(url);
    if (!res.ok) throw new Error('Fetch failed');
    const blob = await res.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = defaultFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(objectUrl);
  } catch {
    // Fallback: direct trigger or open in new tab
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultFilename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

/**
 * Generate standard sample Test Case Excel template
 */
export function generateTestCaseExcelTemplate(): Uint8Array {
  const sampleRows = [
    {
      'Test Case ID': 'TC-AUTH-001',
      'Module': 'Authentication',
      'Test Scenario': 'Verify Google Sign-In with new user credentials',
      'Precondition': 'User has active Google account and internet connection',
      'Test Steps': '1. Navigate to /login\n2. Click "Sign in with Google"\n3. Choose Google account\n4. Confirm permissions',
      'Test Data': 'Email: candidate.test@gmail.com',
      'Expected Result': 'User is logged in successfully and redirected to Candidate Dashboard',
      'Priority': 'High',
      'Severity': 'Critical'
    },
    {
      'Test Case ID': 'TC-AUTH-002',
      'Module': 'Authentication',
      'Test Scenario': 'Verify error message on incorrect password',
      'Precondition': 'User account already registered',
      'Test Steps': '1. Enter registered email\n2. Enter wrong password\n3. Click Login',
      'Test Data': 'Email: test@gmail.com, Pass: WrongPass123',
      'Expected Result': 'Show error alert "Invalid credentials" without page crash',
      'Priority': 'Medium',
      'Severity': 'Major'
    },
    {
      'Test Case ID': 'TC-JOB-001',
      'Module': 'Job Fair',
      'Test Scenario': 'Verify QR code pass generation for registered candidate',
      'Precondition': 'Candidate registered for Mega Job Fair 2026',
      'Test Steps': '1. Open Job Fair portal\n2. Search registered phone number\n3. Click "Download Entry Pass"',
      'Test Data': 'Phone: 9876543210',
      'Expected Result': 'Pass with scannable QR Code and candidate badge generated',
      'Priority': 'High',
      'Severity': 'Critical'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'TestCases_Template');

  // Set column widths
  ws['!cols'] = [
    { wch: 16 }, // Test Case ID
    { wch: 18 }, // Module
    { wch: 35 }, // Test Scenario
    { wch: 30 }, // Precondition
    { wch: 40 }, // Test Steps
    { wch: 25 }, // Test Data
    { wch: 40 }, // Expected Result
    { wch: 12 }, // Priority
    { wch: 12 }, // Severity
  ];

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Uint8Array(wbout);
}
