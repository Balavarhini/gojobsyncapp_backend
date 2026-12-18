/**
 * Utility to identify whether a CRM user / employee belongs to the IT / Technology / Engineering team.
 * Filters out non-IT staff (HR, Recruiters, Placement, Sales, Marketing, Clients, Candidates)
 * while including developers, testers, IT admins, QA, tech leads, and project-assigned engineers.
 */

export interface TeamMemberLike {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  designation?: string | null;
  department?: string | null;
}

export interface ProjectLike {
  teamMembers?: any;
}

export function isItTeamMember(
  emp: TeamMemberLike | null | undefined,
  projects?: ProjectLike[]
): boolean {
  if (!emp) return false;

  const role = (emp.role || '').toLowerCase().trim();
  const desig = (emp.designation || '').toLowerCase().trim();
  const dept = (emp.department || '').toLowerCase().trim();
  const name = (emp.name || '').toLowerCase().trim();
  const email = (emp.email || '').toLowerCase().trim();

  // Strong IT role values
  const itRoles = [
    'tech',
    'developer',
    'tester',
    'it_admin',
    'application_support',
    'qa',
    'tech_lead',
    'project_lead',
    'cto',
    'engineer',
    'dev'
  ];

  // Strong IT keywords in designation or department
  const itKeywords = [
    'tech',
    'developer',
    'dev',
    'engineer',
    'software',
    'programmer',
    'coder',
    'architect',
    'frontend',
    'backend',
    'full stack',
    'fullstack',
    'full-stack',
    'devops',
    'qa',
    'tester',
    'sysadmin',
    'it support',
    'information technology',
    'web dev',
    'mobile dev',
    'lead dev',
    'tech lead',
    'project lead'
  ];

  // Explicit non-IT roles that should be rejected unless they explicitly have an IT title
  const nonItRoles = [
    'recruiter',
    'recruitment',
    'ta',
    'sourcer',
    'interviewer',
    'placement_coordinator',
    'campus',
    'hr',
    'hr_operation',
    'hr_manager',
    'sales',
    'dms',
    'bd',
    'corporate_relations',
    'marketing',
    'content_creator',
    'seo',
    'social_media',
    'client',
    'candidate',
    'finance',
    'accounting'
  ];

  // Non-IT keywords in designation / department (to exclude "HR Intern", "Sales Executive", etc.)
  const nonItKeywords = [
    'recruiter',
    'talent acquisition',
    'human resources',
    'hr generalist',
    'hr executive',
    'hr intern',
    'sales intern',
    'marketing intern',
    'business development',
    'content creator',
    'graphic designer',
    'social media',
    'placement coordinator',
    'counselor',
    'telecaller',
    'tele-caller',
    'bpo'
  ];

  const hasItRole = itRoles.some(r => role === r || role.includes(r));
  const hasItDesig = itKeywords.some(k => desig.includes(k));
  const hasItDept = itKeywords.some(k => dept.includes(k));

  const hasNonItRole = nonItRoles.some(r => role === r || role.includes(r));
  const hasNonItDesig = nonItKeywords.some(k => desig.includes(k));
  const hasNonItDept = nonItKeywords.some(k => dept.includes(k));

  // If role is explicitly non-IT and no strong IT designation/dept, exclude
  if (hasNonItRole && !hasItDesig && !hasItDept) {
    return false;
  }

  // If designation or dept clearly indicates non-IT (and role is not explicitly an IT role), exclude
  if ((hasNonItDesig || hasNonItDept) && !hasItRole) {
    return false;
  }

  // If role, designation, or department matches IT
  if (hasItRole || hasItDesig || hasItDept) {
    return true;
  }

  // Check if member is assigned in any project's teamMembers
  if (projects && projects.length > 0) {
    for (const p of projects) {
      if (!p.teamMembers) continue;
      try {
        const members = typeof p.teamMembers === 'string' ? JSON.parse(p.teamMembers) : p.teamMembers;
        if (Array.isArray(members)) {
          const match = members.some((m: any) => {
            if (!m) return false;
            const mId = (m.id || m.userId || '').trim();
            const mEmail = (m.email || '').toLowerCase().trim();
            const mName = (m.name || '').toLowerCase().trim();

            if (emp.id && mId && emp.id === mId) return true;
            if (email && mEmail && email === mEmail) return true;
            if (name && mName) {
              if (name === mName) return true;
              const nClean = name.replace(/[^a-z0-9]/g, '');
              const mClean = mName.replace(/[^a-z0-9]/g, '');
              if (nClean.length >= 4 && nClean === mClean) return true;
            }
            return false;
          });
          if (match) return true;
        }
      } catch {}
    }
  }

  return false;
}

