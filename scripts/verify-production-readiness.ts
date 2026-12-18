import { isAttendanceExempt, isCrmBlocked, ATTENDANCE_TRACKED_ROLES } from '../lib/roles';
import { enrichAttendanceRecord } from '../lib/attendanceEngine';
import { autoHealMissingCandidates } from '../lib/candidateSync';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runTests() {
  console.log('========================================================');
  console.log('🚀 GOJOBSYNC PRODUCTION READINESS & HEALTH TEST SUITE');
  console.log('========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` (${detail})` : ''}`);
      failed++;
    }
  }

  // --- TEST GROUP 1: RBAC & ROLE SECURITY ---
  console.log('--- TEST GROUP 1: Role-Based Access Control (RBAC) ---');
  assert(isAttendanceExempt('super_admin') === true, 'super_admin is exempt from attendance');
  assert(isAttendanceExempt('admin') === true, 'admin is exempt from attendance');
  assert(isAttendanceExempt('it_admin') === true, 'it_admin is exempt from attendance');
  assert(isAttendanceExempt('client') === true, 'client is exempt from attendance');
  assert(isAttendanceExempt('tech') === false, 'tech developers MUST NOT be exempt from attendance');
  assert(isAttendanceExempt('developer') === false, 'software developers MUST NOT be exempt from attendance');
  assert(isAttendanceExempt('hr_operation') === false, 'HR operations MUST NOT be exempt from attendance');
  assert(isCrmBlocked('admin_erp') === true, 'admin_erp is blocked from CRM login');
  assert(isCrmBlocked('super_admin_erp') === true, 'super_admin_erp is blocked from CRM login');

  // --- TEST GROUP 2: ATTENDANCE ENGINE & RE-LOGIN EDGE CASES ---
  console.log('\n--- TEST GROUP 2: Attendance Engine & Edge Cases ---');
  const todayStr = new Date().toISOString().slice(0, 10);

  // Test Case A: Fresh login today with open session
  const freshLoginRecord = {
    id: 'test-1',
    userId: 'u1',
    date: todayStr,
    status: 'present',
    loginTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    logoutTime: null,
    totalHours: null,
    sessions: [
      {
        id: 's1',
        loginTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        logoutTime: null,
      }
    ],
    user: { shiftStartTime: '09:00' }
  };
  const enrichedFresh = enrichAttendanceRecord(freshLoginRecord);
  assert(enrichedFresh.isActiveNow === true, 'Fresh login shows isActiveNow = true');
  assert(enrichedFresh.sessionState === 'IN_SESSION', 'Fresh login shows sessionState = IN_SESSION');
  assert(enrichedFresh.activeHours >= 1.9, 'Fresh login dynamically accumulates live session time');

  // Test Case B: Re-login after previous session (Bhanu Scenario!)
  const reLoginRecord = {
    id: 'test-2',
    userId: 'u2',
    date: todayStr,
    status: 'present',
    loginTime: '2026-11-20T01:42:00.000Z',
    logoutTime: null,
    totalHours: 3.19, // lingering totalHours from session 1
    sessions: [
      {
        id: 's2',
        loginTime: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // logged in 30 mins ago
        logoutTime: null,
      },
      {
        id: 's1',
        loginTime: '2026-11-20T01:42:00.000Z',
        logoutTime: '2026-11-20T04:53:00.000Z', // 3.18 hrs
      }
    ],
    user: { shiftStartTime: '07:00' }
  };
  const enrichedReLogin = enrichAttendanceRecord(reLoginRecord);
  assert(enrichedReLogin.isActiveNow === true, 'Re-login user correctly recognized as Active Now');
  assert(enrichedReLogin.sessionState === 'IN_SESSION', 'Re-login user displays IN_SESSION, NOT false shortfall');
  assert(enrichedReLogin.shortfallHours === 0, 'No shortfall shown while employee is currently working');

  // Test Case C: Employee completed full 7h shift and logged out
  const completedRecord = {
    id: 'test-3',
    userId: 'u3',
    date: todayStr,
    status: 'present',
    loginTime: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    logoutTime: new Date().toISOString(),
    totalHours: 7.2,
    sessions: [
      {
        id: 's1',
        loginTime: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        logoutTime: new Date().toISOString(),
      }
    ],
    user: { shiftStartTime: '09:00' }
  };
  const enrichedCompleted = enrichAttendanceRecord(completedRecord);
  assert(enrichedCompleted.isActiveNow === false, 'Completed record shows isActiveNow = false');
  assert(enrichedCompleted.sessionState === 'COMPLETED', 'Completed record shows sessionState = COMPLETED');
  assert(enrichedCompleted.shortfallHours === 0, 'Completed record has 0 shortfall');

  // --- TEST GROUP 3: DATABASE HEALTH & CANDIDATE AUTO-SYNC ---
  console.log('\n--- TEST GROUP 3: Database & Candidate Sync Integrity ---');
  try {
    const totalAccounts = await (prisma as any).candidateAccount.count();
    const totalCandidates = await prisma.candidate.count();
    console.log(`  📊 Candidate Accounts in DB: ${totalAccounts}`);
    console.log(`  📊 CRM Candidates in DB:     ${totalCandidates}`);

    const healedCount = await autoHealMissingCandidates();
    console.log(`  🔄 Auto-heal sync check: ${healedCount} missing candidates synced`);
    assert(totalCandidates >= totalAccounts, 'All Candidate Accounts are synced into CRM Candidates');
  } catch (dbErr: any) {
    assert(false, 'Database health check', dbErr.message);
  }

  // --- SUMMARY ---
  console.log('\n========================================================');
  console.log(`TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().finally(() => prisma.$disconnect());
