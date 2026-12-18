import { detectShift, getOfficialShiftCutoffDate, calculateEffectiveHours, TARGET_WORK_HOURS } from './shiftConfig';

export type SessionState = 'IN_SESSION' | 'COMPLETED' | 'LOGGED_OUT' | 'ABSENT';

export interface EnrichedAttendanceRecord {
  id: string;
  userId: string;
  date: string;
  status: string;
  loginTime: string | null;
  logoutTime: string | null;
  totalHours: number | null;
  activeHours: number;
  shortfallHours: number;
  isActiveNow: boolean;
  sessionState: SessionState;
  shiftName: string;
  shiftInfo: any;
  user?: any;
  sessions?: any[];
}

/**
 * Centrally computes the definitive session state and active hours
 * for any employee attendance record.
 */
export function enrichAttendanceRecord(record: any, referenceDate = new Date()): EnrichedAttendanceRecord {
  const todayStr = referenceDate.toISOString().slice(0, 10);
  const isToday = record.date === todayStr;
  const loginDate = record.loginTime ? new Date(record.loginTime) : null;
  const shiftInfo = loginDate ? detectShift(loginDate, record.user?.shiftStartTime, record.user?.shiftEndTime) : null;
  const targetHours = shiftInfo?.targetWorkHours || TARGET_WORK_HOURS;

  // Sort sessions descending to guarantee latest session is at index 0
  const sortedSessions = [...(record.sessions || [])].sort((a, b) => 
    new Date(b.loginTime).getTime() - new Date(a.loginTime).getTime()
  );
  const latestSession = sortedSessions[0];
  
  // An employee is actively working ONLY IF:
  // 1. It is TODAY
  // 2. The main attendance record does NOT have an explicit logoutTime
  // 3. And if sessions exist, the latest session is not closed
  const isMainRecordLoggedOut = Boolean(record.logoutTime);
  const isLatestSessionClosed = latestSession ? Boolean(latestSession.logoutTime) : false;
  
  const isActiveNow = isToday && !isMainRecordLoggedOut && !isLatestSessionClosed;

  // Calculate accumulated hours across all sessions
  let totalActiveMs = 0;
  if (record.sessions && record.sessions.length > 0) {
    for (const session of record.sessions) {
      const sLogin = session.loginTime ? new Date(session.loginTime).getTime() : null;
      const sLogout = session.logoutTime ? new Date(session.logoutTime).getTime() : null;

      if (sLogin && sLogout) {
        totalActiveMs += Math.max(0, sLogout - sLogin);
      } else if (sLogin && isToday && isActiveNow) {
        // Active open session: dynamically accumulate live work time so far
        totalActiveMs += Math.max(0, referenceDate.getTime() - sLogin);
      }
    }
  }

  let calculatedHours = typeof record.totalHours === 'number' && record.totalHours > 0
    ? record.totalHours
    : (totalActiveMs > 0 ? totalActiveMs / (1000 * 60 * 60) : 0);

  // If user is actively in session right now, dynamic session timer takes precedence
  if (isActiveNow && totalActiveMs > 0) {
    calculatedHours = totalActiveMs / (1000 * 60 * 60);
  }

  // For past days where employee forgot to logout, auto-clamp to official shift cutoff
  let effectiveLogout = record.logoutTime ? new Date(record.logoutTime) : null;
  if (!effectiveLogout && !isToday && loginDate && shiftInfo) {
    effectiveLogout = getOfficialShiftCutoffDate(shiftInfo, record.date);
    const calc = calculateEffectiveHours(shiftInfo, loginDate, effectiveLogout);
    calculatedHours = calc.effectiveHours;
  }

  // Determine definitive session state
  let sessionState: SessionState;
  if (isActiveNow) {
    sessionState = 'IN_SESSION';
  } else if (calculatedHours >= targetHours - 0.05) {
    sessionState = 'COMPLETED';
  } else if (calculatedHours > 0) {
    sessionState = 'LOGGED_OUT';
  } else {
    sessionState = 'ABSENT';
  }

  const shortfallHours = sessionState === 'IN_SESSION' ? 0 : Math.max(0, targetHours - calculatedHours);

  return {
    ...record,
    loginTime: record.loginTime ? new Date(record.loginTime).toISOString() : null,
    logoutTime: isActiveNow ? null : (effectiveLogout ? effectiveLogout.toISOString() : null),
    activeHours: Number(calculatedHours.toFixed(2)),
    shortfallHours: Number(shortfallHours.toFixed(2)),
    isActiveNow,
    sessionState,
    shiftName: shiftInfo?.name || 'General Shift',
    shiftInfo,
  };
}

/**
 * Batch-enriches attendance records for consistent display across all views
 */
export function enrichAttendanceRecords(records: any[], referenceDate = new Date()): EnrichedAttendanceRecord[] {
  return records.map(r => enrichAttendanceRecord(r, referenceDate));
}
