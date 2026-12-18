/**
 * Centralized Shift & Attendance Engine for GoJobSync CRM
 *
 * 4 Standard Office Shifts (Default 7.0 Net Productive Hours, customizable to 8h or custom timings):
 * 1. Morning Shift:      07:00 AM – 02:00 PM (7h) or 07:00 AM – 03:00 PM (8h)
 * 2. General Shift 1:    09:00 AM – 05:00 PM (1h break -> 7h) or 09:00 AM – 06:00 PM (1h break -> 8h)
 * 3. General Shift 2:    10:00 AM – 06:00 PM (1h break -> 7h) or 10:00 AM – 07:00 PM (1h break -> 8h)
 * 4. Second Shift:       02:00 PM – 09:00 PM (7h) or 02:00 PM – 10:00 PM (8h)
 */

export interface ShiftDefinition {
  id: 'morning' | 'general_9_5' | 'general_10_6' | 'second' | 'custom';
  name: string;
  shortLabel: string;
  startTime: string; // "07:00"
  endTime: string;   // "14:00"
  spanHours: number;
  breakHours: number;
  targetWorkHours: number; // e.g. 7.0 or 8.0
  detectWindowStartMinutes: number; // from midnight IST
  detectWindowEndMinutes: number;
  // Official scheduled shift cutoff IST (hour, minute)
  cutoffHour: number;
  cutoffMinute: number;
}

export const TARGET_WORK_HOURS = 7.0;

export const SHIFTS: Record<string, ShiftDefinition> = {
  morning: {
    id: 'morning',
    name: 'Morning Shift (7:00 AM - 2:00 PM)',
    shortLabel: 'Morning (7 AM - 2 PM)',
    startTime: '07:00',
    endTime: '14:00',
    spanHours: 7,
    breakHours: 0,
    targetWorkHours: 7.0,
    detectWindowStartMinutes: 5 * 60 + 30, // 05:30 AM
    detectWindowEndMinutes: 8 * 60 + 30,   // 08:30 AM
    cutoffHour: 14,
    cutoffMinute: 0,
  },
  general_9_5: {
    id: 'general_9_5',
    name: 'General Shift 1 (9:00 AM - 5:00 PM)',
    shortLabel: 'General 1 (9 AM - 5 PM)',
    startTime: '09:00',
    endTime: '17:00',
    spanHours: 8,
    breakHours: 1,
    targetWorkHours: 7.0,
    detectWindowStartMinutes: 8 * 60 + 31, // 08:31 AM
    detectWindowEndMinutes: 9 * 60 + 30,   // 09:30 AM
    cutoffHour: 17,
    cutoffMinute: 0,
  },
  general_10_6: {
    id: 'general_10_6',
    name: 'General Shift 2 (10:00 AM - 6:00 PM)',
    shortLabel: 'General 2 (10 AM - 6 PM)',
    startTime: '10:00',
    endTime: '18:00',
    spanHours: 8,
    breakHours: 1,
    targetWorkHours: 7.0,
    detectWindowStartMinutes: 9 * 60 + 31, // 09:31 AM
    detectWindowEndMinutes: 12 * 60,       // 12:00 PM
    cutoffHour: 18,
    cutoffMinute: 0,
  },
  second: {
    id: 'second',
    name: 'Second Shift (2:00 PM - 9:00 PM)',
    shortLabel: 'Second (2 PM - 9 PM)',
    startTime: '14:00',
    endTime: '21:00',
    spanHours: 7,
    breakHours: 0,
    targetWorkHours: 7.0,
    detectWindowStartMinutes: 12 * 60 + 1, // 12:01 PM
    detectWindowEndMinutes: 16 * 60,       // 04:00 PM
    cutoffHour: 21,
    cutoffMinute: 0,
  },
};

export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Extracts target work hours from auto-detect endTime token (e.g. "auto:8" -> 8.0, "auto" -> 7.0).
 */
export function parseAutoTargetHours(shiftEndTime?: string | null): number {
  if (!shiftEndTime) return TARGET_WORK_HOURS;
  const trimmed = shiftEndTime.trim().toLowerCase();
  if (trimmed.startsWith('auto:')) {
    const val = parseFloat(trimmed.slice(5));
    if (!isNaN(val) && val > 0 && val <= 16) return Math.round(val * 10) / 10;
  }
  return TARGET_WORK_HOURS;
}

/**
 * Returns the 4 auto-detected shift slots adjusted for the given net target work hours (e.g. 7h or 8h).
 */
export function getAutoShiftSlots(targetHours: number = TARGET_WORK_HOURS): ShiftDefinition[] {
  const cleanTarget = !isNaN(targetHours) && targetHours > 0 ? Math.round(targetHours * 10) / 10 : TARGET_WORK_HOURS;
  return Object.values(SHIFTS).map((base) => {
    if (cleanTarget === base.targetWorkHours) return base;
    const startMins = parseTimeToMinutes(base.startTime) ?? 540;
    const spanHours = cleanTarget + base.breakHours;
    const endMins = (startMins + Math.round(spanHours * 60)) % 1440;
    const endTime = minutesToHHMM(endMins);
    const shortStart = formatTime12hCompact(base.startTime);
    const shortEnd = formatTime12hCompact(endTime);
    const baseTitle = base.name.split(' (')[0];
    const shortPrefix = base.shortLabel.split(' (')[0];
    return {
      ...base,
      name: `${baseTitle} (${formatTime12h(base.startTime)} - ${formatTime12h(endTime)})`,
      shortLabel: `${shortPrefix} (${shortStart} - ${shortEnd})`,
      endTime,
      spanHours,
      targetWorkHours: cleanTarget,
      cutoffHour: Math.floor(endMins / 60),
      cutoffMinute: endMins % 60,
    };
  });
}

function formatTime12hCompact(timeStr: string): string {
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  if (isNaN(hRaw)) return timeStr;
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const displayH = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return mRaw ? `${displayH}:${String(mRaw).padStart(2, '0')} ${period}` : `${displayH} ${period}`;
}

/**
 * Resolves a specific shift (preset or custom) from startTime + optional endTime.
 */
export function resolveCustomShift(
  startStr: string,
  endStr?: string | null
): ShiftDefinition {
  const cleanStart = startStr.trim();
  const cleanEnd = endStr?.trim();

  // Exact match against standard presets when endTime matches or isn't overridden
  for (const preset of Object.values(SHIFTS)) {
    if (cleanStart === preset.startTime && (!cleanEnd || cleanEnd === 'auto' || cleanEnd.startsWith('auto:') || cleanEnd === preset.endTime)) {
      return preset;
    }
  }

  const startMins = parseTimeToMinutes(cleanStart) ?? 9 * 60 + 30;
  const endMins = parseTimeToMinutes(cleanEnd) ?? (startMins + 8 * 60) % 1440;
  const spanMins = ((endMins - startMins + 1440) % 1440) || 480;
  const spanHours = Math.round((spanMins / 60) * 100) / 100;

  // General shifts (09:00 / 10:00) or >= 8.5h span include 1h break; continuous 7h-8h Morning/Second shifts have 0h break
  const isGeneralStart = cleanStart === '09:00' || cleanStart === '10:00';
  const breakHours = spanHours >= 8.5 || (isGeneralStart && spanHours === 8) ? 1 : 0;
  const targetWorkHours = Math.max(1, Math.round((spanHours - breakHours) * 10) / 10);

  let id: ShiftDefinition['id'] = 'custom';
  let baseTitle = 'Custom Shift';
  if (cleanStart === '07:00') {
    id = 'morning';
    baseTitle = 'Morning Shift';
  } else if (cleanStart === '09:00') {
    id = 'general_9_5';
    baseTitle = 'General Shift 1';
  } else if (cleanStart === '10:00') {
    id = 'general_10_6';
    baseTitle = 'General Shift 2';
  } else if (cleanStart === '14:00') {
    id = 'second';
    baseTitle = 'Second Shift';
  }

  const resolvedEnd = minutesToHHMM(endMins);
  return {
    id,
    name: `${baseTitle} (${formatTime12h(cleanStart)} - ${formatTime12h(resolvedEnd)})`,
    shortLabel: `${baseTitle.replace(' Shift', '')} (${formatTime12hCompact(cleanStart)} - ${formatTime12hCompact(resolvedEnd)})`,
    startTime: cleanStart,
    endTime: resolvedEnd,
    spanHours,
    breakHours,
    targetWorkHours,
    detectWindowStartMinutes: Math.max(0, startMins - 90),
    detectWindowEndMinutes: (startMins + 90) % 1440,
    cutoffHour: Math.floor(endMins / 60),
    cutoffMinute: endMins % 60,
  };
}

/**
 * Returns the current IST hour & minute
 */
export function getIstTime(date: Date = new Date()) {
  const istFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  } as any);

  const parts = istFormatter.formatToParts(date);
  let hour = parseInt(parts.find(p => p.type === 'hour')?.value || '0', 10);
  const minute = parseInt(parts.find(p => p.type === 'minute')?.value || '0', 10);
  const second = parseInt(parts.find(p => p.type === 'second')?.value || '0', 10);
  if (hour === 24) hour = 0;

  return { hour, minute, second, totalMinutes: hour * 60 + minute };
}

/**
 * Formats 24h "HH:MM" string to 12h "hh:mm AM/PM"
 */
export function formatTime12h(timeStr?: string | null): string {
  if (!timeStr) return '--:--';
  const trimmed = timeStr.trim();
  if (trimmed === 'auto') return 'Auto-Detect (7h)';
  if (trimmed.toLowerCase().startsWith('auto:')) {
    return `Auto-Detect (${parseAutoTargetHours(trimmed)}h)`;
  }
  const [hRaw, mRaw] = trimmed.split(':').map(Number);
  if (isNaN(hRaw)) return timeStr;
  const h = hRaw;
  const m = isNaN(mRaw) ? 0 : mRaw;
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${String(displayH).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Formats a user's configured shift range nicely for tables/emails.
 */
export function formatShiftRange(startStr?: string | null, endStr?: string | null): string {
  const start = (startStr || '').trim();
  if (!start || start === 'auto') {
    const targetHours = parseAutoTargetHours(endStr);
    return `Auto-Detect (${targetHours}h Target)`;
  }
  const resolved = resolveCustomShift(start, endStr);
  return `${formatTime12h(resolved.startTime)} - ${formatTime12h(resolved.endTime)} (${resolved.targetWorkHours}h)`;
}

/**
 * Automatically detects which shift applies to a given login time (in IST).
 * Respects any explicitly configured shiftStartTime & shiftEndTime (including custom hours or auto:8h).
 */
export function detectShift(
  loginDate: Date = new Date(),
  userAssignedShiftStart?: string | null,
  userAssignedShiftEnd?: string | null
): ShiftDefinition {
  const trimmedStart = userAssignedShiftStart?.trim();

  // If user has a specific configured shift that is NOT 'auto', resolve it directly
  if (trimmedStart && trimmedStart !== 'auto') {
    return resolveCustomShift(trimmedStart, userAssignedShiftEnd);
  }

  // Dynamic Auto-Detection based on login time in IST, scaled to target hours (default 7h, or e.g. auto:8 -> 8h)
  const autoTargetHours = parseAutoTargetHours(userAssignedShiftEnd);
  const autoShifts = getAutoShiftSlots(autoTargetHours);
  const { totalMinutes } = getIstTime(loginDate);

  // Check matching detection windows
  for (const shift of autoShifts) {
    if (
      totalMinutes >= shift.detectWindowStartMinutes &&
      totalMinutes <= shift.detectWindowEndMinutes
    ) {
      return shift;
    }
  }

  // Edge cases (e.g. late night / early morning): find the shift with minimal start difference
  let closestShift = autoShifts[0];
  let minDiff = Infinity;
  for (const shift of autoShifts) {
    const [h, m] = shift.startTime.split(':').map(Number);
    const shiftMins = h * 60 + m;
    const diff = Math.abs(totalMinutes - shiftMins);
    if (diff < minDiff) {
      minDiff = diff;
      closestShift = shift;
    }
  }

  return closestShift;
}

/**
 * Calculates the dynamic target logout time to complete the shift's target work hours.
 */
export function calculateTargetLogout(shift: ShiftDefinition, loginDate: Date): Date {
  const requiredSpanMs = (shift.targetWorkHours + shift.breakHours) * 60 * 60 * 1000;
  return new Date(loginDate.getTime() + requiredSpanMs);
}

/**
 * Calculates net effective working hours between login and logout,
 * accounting for shift breaks and the shift's configured targetWorkHours.
 */
export function calculateEffectiveHours(
  shift: ShiftDefinition,
  loginDate: Date,
  logoutDate: Date
): {
  rawHours: number;
  effectiveHours: number;
  shortfallHours: number;
  isCompleted: boolean;
} {
  const durationMs = Math.max(0, logoutDate.getTime() - loginDate.getTime());
  const rawHours = Math.round((durationMs / (1000 * 60 * 60)) * 100) / 100;

  let effectiveHours = rawHours;
  // If shift has a break (like 1h for general shifts) and worked > 5 hours, apply break deduction
  if (shift.breakHours > 0 && rawHours >= 5.0) {
    effectiveHours = Math.max(0, rawHours - shift.breakHours);
  }

  const targetHours = shift.targetWorkHours || TARGET_WORK_HOURS;
  effectiveHours = Math.round(effectiveHours * 100) / 100;
  const shortfallHours = Math.max(0, Math.round((targetHours - effectiveHours) * 100) / 100);
  const isCompleted = effectiveHours >= targetHours - 0.05; // 3-minute grace tolerance

  return {
    rawHours,
    effectiveHours,
    shortfallHours,
    isCompleted,
  };
}

/**
 * Returns the exact Date for scheduled official shift cutoff in IST on a given dateStr (YYYY-MM-DD).
 * Safely converts IST wall clock (UTC+5:30) to UTC Date, handling early/late shifts.
 */
export function getOfficialShiftCutoffDate(shift: ShiftDefinition, dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const startMins = parseTimeToMinutes(shift.startTime) ?? 0;
  let cutoffMins = shift.cutoffHour * 60 + shift.cutoffMinute;
  // Handle overnight shifts where end time wraps past midnight
  if (cutoffMins <= startMins) {
    cutoffMins += 1440;
  }
  const baseUtcMs = Date.UTC(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  // IST is UTC+05:30 (330 minutes ahead of UTC)
  return new Date(baseUtcMs + (cutoffMins - 330) * 60 * 1000);
}
