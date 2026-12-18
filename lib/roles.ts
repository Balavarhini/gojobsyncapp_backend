/**
 * Centralized Role-Based Access Control (RBAC) & System Permissions
 * Single Source of Truth for user roles, attendance rules, and CRM access.
 */

export const STAFF_ROLES: readonly string[] = [
  'admin', 'super_admin', 'admin_erp', 'super_admin_erp', 'it_admin',
  'hr', 'hr_operation', 'recruiter', 'support', 'sales', 'tech',
  'marketing', 'campus', 'founder', 'placement_coordinator',
  'application_support', 'operation', 'dms', 'coordinator', 'interviewer',
  'developer', 'tester', 'recruitment', 'software_developer', 'counselor', 'bd_manager',
] as const;

export const CRM_BLOCKED_ROLES: readonly string[] = [
  'admin_erp',
  'super_admin_erp',
] as const;

// Roles exempt from daily employee attendance tracking & auto-logout
export const ATTENDANCE_EXEMPT_ROLES: readonly string[] = [
  'super_admin',
  'admin',
  'it_admin',
  'founder',
  'client',
] as const;

// Employees whose attendance MUST be tracked on login & monitored by HR
export const ATTENDANCE_TRACKED_ROLES: readonly string[] = [
  'developer',
  'software_developer',
  'tech',
  'hr_operation',
  'counselor',
  'bd_manager',
  'sales',
  'recruiter',
  'interviewer',
  'support',
  'placement_coordinator',
  'dms',
  'coordinator',
] as const;

/**
 * Returns true if the user's role is exempt from attendance logging and shift enforcement
 */
export function isAttendanceExempt(role?: string | null): boolean {
  if (!role) return false;
  return ATTENDANCE_EXEMPT_ROLES.includes(role.toLowerCase().trim());
}

/**
 * Returns true if the user's role is blocked from the standard CRM login
 */
export function isCrmBlocked(role?: string | null): boolean {
  if (!role) return false;
  return CRM_BLOCKED_ROLES.includes(role.toLowerCase().trim());
}

/**
 * Returns true if auto-logout timers should be disabled for this role
 */
export function isAutoLogoutExempt(role?: string | null): boolean {
  return isAttendanceExempt(role);
}
