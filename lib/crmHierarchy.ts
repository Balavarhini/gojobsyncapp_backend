export const CRM_HIERARCHY = {
  founder: {
    label: "Founder & MD",
    teams: {
      management: {
        label: "Management",
        designations: ["Founder & MD", "Director", "Admin", "Super Admin"]
      }
    }
  },
  hr: {
    label: "Human Resources",
    teams: {
      hr_management: {
        label: "HR Management",
        designations: ["HR Head", "HR Manager", "HR Executive", "HR & Operations"]
      },
      employee_support: {
        label: "Employee Support",
        designations: ["Support Executive", "Employee Relations"]
      }
    }
  },
  recruitment: {
    label: "Recruitment",
    teams: {
      talent_acquisition: {
        label: "Talent Acquisition",
        designations: ["TA Head", "Recruitment Executive", "Sourcer", "Recruiter", "Interviewer"]
      },
      candidate_relationship: {
        label: "Candidate Relationship",
        designations: ["Relationship Manager", "Candidate Support"]
      },
      recruitment_coordination: {
        label: "Recruitment Coordination",
        designations: ["Recruitment Coordinator"]
      }
    }
  },
  sales: {
    label: "Business & Sales",
    teams: {
      business_development: {
        label: "Business Development (BD)",
        designations: ["BD Head", "BD Manager", "Sales Executive", "DMS", "Coordinator"]
      },
      corporate_relations: {
        label: "Corporate Relations",
        designations: ["Corporate Relations Manager", "Client Partner"]
      },
      employer_acquisition: {
        label: "Employer Acquisition",
        designations: ["Acquisition Manager", "Employer Success"]
      }
    }
  },
  tech: {
    label: "Technology",
    teams: {
      engineering: {
        label: "Engineering",
        designations: ["CTO", "Tech Lead", "Project Lead", "Software Developer", "Developer", "Lead Developer"]
      },
      qa: {
        label: "Quality Assurance",
        designations: ["QA Lead", "QA Tester", "Tester"]
      },
      data: {
        label: "Profile / Data Development",
        designations: ["Data Lead", "Data Operator"]
      }
    }
  },
  marketing: {
    label: "Marketing",
    teams: {
      digital_marketing: {
        label: "Digital Marketing",
        designations: ["Marketing Head", "Digital Marketer"]
      },
      seo: {
        label: "SEO",
        designations: ["SEO Manager", "SEO Specialist"]
      },
      social_media: {
        label: "Social Media",
        designations: ["Social Media Manager", "Content Creator"]
      },
      content_marketing: {
        label: "Content Marketing",
        designations: ["Content Strategist", "Copywriter"]
      }
    }
  },
  campus: {
    label: "Campus Drive",
    teams: {
      organizing: {
        label: "Organizing Team",
        designations: ["Campus Head", "Drive Coordinator", "Placement Coordinator"]
      },
      campus_recruitment: {
        label: "Campus Recruitment",
        designations: ["Campus Recruiter", "IT Recruiter"]
      }
    }
  },
  support: {
    label: "Support Operations",
    teams: {
      job_portal: {
        label: "Job Portal Operations",
        designations: ["Portal Manager", "Portal Operator"]
      },
      candidate_support: {
        label: "Candidate Support",
        designations: ["Support Lead", "Support Agent", "Application Support", "Operations"]
      },
      job_providing: {
        label: "Job Providing Team",
        designations: ["Placement Manager", "Placement Executive"]
      }
    }
  }
};

export const DESIGNATION_FEATURES: Record<string, string[]> = {
  "Founder & MD": ["Full System Access", "Dashboard (All Metrics)", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "Director": ["Full System Access", "Dashboard (All Metrics)", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "HR Head": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Onboarding", "Performance Reviews", "Recruitment Overview"],
  "HR Manager": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Performance Reviews"],
  "HR Executive": ["HR Dashboard", "Employee Database", "Attendance & Leave"],
  "Support Executive": ["Employee Requests", "Open Issues", "Escalations"],
  "Employee Relations": ["Employee Support Dashboard", "Issue Resolution", "Grievances"],
  "TA Head": ["Talent Acquisition Dashboard", "Candidate Database", "Recruitment Pipeline", "Interview Management"],
  "Recruitment Executive": ["Candidate Database", "Recruitment Pipeline", "Interview Management"],
  "Sourcer": ["Candidate Database", "Recruitment Pipeline"],
  "Relationship Manager": ["Candidate Database", "Recruitment Pipeline"],
  "Candidate Support": ["Candidate Communication", "Assigned Tickets", "Resolve Tickets"],
  "Recruitment Coordinator": ["Interview Management", "Recruitment Pipeline"],
  "BD Head": ["Business Dashboard", "Total Leads", "Conversion Tracking", "Team Performance"],
  "BD Manager": ["Lead Management", "Lead Pipeline", "Follow-ups"],
  "Sales Executive": ["Assigned Leads", "Lead Pipeline", "Communication History"],
  "Corporate Relations Manager": ["Company Profiles", "Meetings", "Relationship Tracking"],
  "Client Partner": ["Client Management", "Business Requirements", "Partnership Status"],
  "Acquisition Manager": ["Employer Database", "Employer Pipeline", "Conversion Tracking"],
  "Employer Success": ["Active Employers", "Job Requirements Collection", "Employer Support"],
  "CTO": ["Technology Dashboard", "Active Projects", "Development Progress", "Team Workload", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "Tech Lead": ["Project Management", "Sprint Status", "Code Reviews", "Technical Monitoring", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "Project Lead": ["Project Management", "Sprint Status", "Code Reviews", "Technical Monitoring", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "Technical Lead": ["Project Management", "Sprint Status", "Code Reviews", "Technical Monitoring", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "Lead Developer": ["Project Management", "Sprint Status", "Code Reviews", "Technical Monitoring", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "tech_lead": ["Project Management", "Sprint Status", "Code Reviews", "Technical Monitoring", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "project_lead": ["Project Management", "Sprint Status", "Code Reviews", "Technical Monitoring", "My Workspace", "Assigned Tasks", "Bug Fixes"],
  "Software Developer": ["My Workspace", "Assigned Tasks", "Sprint View", "Bug Fixes"],
  "QA Lead": ["QA Dashboard", "Test Cases", "Test Execution", "Bug Management", "Retesting", "Releases", "QA Reports"],
  "QA Tester": ["Testing Workflow", "Test Cases", "Test Execution", "Bug Creation", "Retesting", "QA Reports"],
  "Data Lead": ["Data Quality Dashboard", "Data Operations", "Duplicate Management"],
  "Data Operator": ["Create Profile", "Update Profile", "Data Verification"],
  "Marketing Head": ["Marketing Dashboard", "Campaigns", "Conversion Analytics"],
  "Digital Marketer": ["Campaigns", "Leads Generated", "Marketing Activities"],
  "SEO Manager": ["SEO Dashboard", "Keyword Rankings", "Search Visibility"],
  "SEO Specialist": ["SEO Tasks", "Backlinks", "Keyword Tracking"],
  "Social Media Manager": ["Content Calendar", "Engagement Tracking", "Platform Performance", "Team Tasks"],
  "Content Creator": ["Posts", "Reels", "Creatives", "Publishing", "Team Tasks"],
  "Content Strategist": ["Content Planning", "Content Ideas", "Performance Tracking"],
  "Copywriter": ["Content Creation", "Blogs", "Articles"],
  "Campus Head": ["Campus Drive Dashboard", "College Database", "Drive Management"],
  "Drive Coordinator": ["Drive Schedule", "Venue Management", "Student Registration"],
  "Campus Recruiter": ["Student Profiles", "Recruitment Pipeline", "Assessments"],
  "IT Recruiter": ["Technical Screening", "Programming Assessments", "Technical Interview"],
  "Portal Manager": ["Job Management", "Employer Verification", "Portal Reports"],
  "Portal Operator": ["Job Verification", "Duplicate Detection", "Candidate Profile Verification"],
  "Support Lead": ["Support Dashboard", "Escalated Tickets", "Support Reports"],
  "Support Agent": ["Assigned Tickets", "Candidate Communication", "Resolve Tickets"],
  "support": ["Support Dashboard", "Fresh Dump", "Candidate Communication", "Resolve Tickets"],
  "Operations": ["Fresh Dump", "Candidate Communication"],
  "Operation": ["Support Dashboard", "Fresh Dump", "Candidate Communication"],
  "operation": ["Support Dashboard", "Fresh Dump", "Candidate Communication"],
  "Placement Manager": ["Job Database", "Candidate Matching", "Placement Reports"],
  "Placement Executive": ["Share Jobs", "Track Candidate Response", "Follow-ups"],
  "Admin": ["Full System Access", "Dashboard (All Metrics)", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "admin": ["Full System Access", "Dashboard (All Metrics)", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "Super Admin": ["Full System Access", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "super_admin": ["Full System Access", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "founder": ["Dashboard (All Metrics)", "Full System Access", "Daily Work Reports", "Master Data Management", "All Workspaces"],
  "DMS": ["Lead Generation", "Candidate Generation", "Bulk Excel Upload", "Auto Assignment"],
  "dms": ["Lead Generation", "Candidate Generation", "Bulk Excel Upload", "Auto Assignment"],
  "Coordinator": ["Assigned Leads", "Lead Pipeline", "Follow-ups"],
  "coordinator": ["Assigned Leads", "Lead Pipeline", "Follow-ups"],
  "Recruiter": ["Talent Acquisition Dashboard", "Candidate Database", "Recruitment Pipeline", "Interview Management"],
  "recruiter": ["Talent Acquisition Dashboard", "Candidate Database", "Recruitment Pipeline", "Interview Management"],
  "recruitment": ["Talent Acquisition Dashboard", "Candidate Database", "Recruitment Pipeline", "Interview Management"],
  "Interviewer": ["Technical/HR Interviews", "Interview Management", "Recruitment Pipeline", "Candidate Database"],
  "interviewer": ["Technical/HR Interviews", "Interview Management", "Recruitment Pipeline", "Candidate Database"],
  "HR & Operations": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Candidate Management", "Operations Tracker"],
  "HR Operations": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Candidate Management", "Operations Tracker"],
  "hr_operation": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Candidate Management", "Operations Tracker"],
  "hr_operations": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Candidate Management", "Operations Tracker"],
  "hr": ["HR Dashboard", "Employee Database", "Attendance & Leave", "Candidate Management", "Operations Tracker", "Onboarding", "Performance Reviews"],
  "sales": ["Business Dashboard", "Total Leads", "Conversion Tracking", "Lead Management"],
  "tech": ["Technology Dashboard", "Active Projects", "My Workspace", "QA Dashboard"],
  "it_admin": ["Technology Dashboard", "Active Projects", "Project Management", "Technical Monitoring"],
  "marketing": ["Marketing Dashboard", "Campaigns", "SEO Dashboard", "Team Tasks"],
  "campus": ["Campus Drive Dashboard", "College Database", "Drive Management"],
  "Application Support": ["Assigned Tickets", "Candidate Communication", "Resolve Tickets", "Escalated Tickets"],
  "application_support": ["Assigned Tickets", "Candidate Communication", "Resolve Tickets", "Escalated Tickets"],
  "Developer": ["My Workspace", "Assigned Tasks", "Bug Fixes"],
  "developer": ["My Workspace", "Assigned Tasks", "Bug Fixes"],
  "Tester": ["Testing Workflow", "Test Execution", "Bug Creation"],
  "tester": ["Testing Workflow", "Test Execution", "Bug Creation"],
  "Placement Coordinator": ["College Database", "Drive Management", "Student Registration"],
  "placement_coordinator": ["College Database", "Drive Management", "Student Registration"]
};

export const WORKSPACE_DEFAULTS: Record<string, { label: string; defaultRoute: string; features: string[] }> = {
  hr: {
    label: "Human Resources",
    defaultRoute: "/crm/hr/hr-dashboard",
    features: ["HR Dashboard", "Employee Database", "Attendance & Leave", "Candidate Management", "Operations Tracker"]
  },
  recruitment: {
    label: "Recruitment",
    defaultRoute: "/crm/recruitment/talent-acquisition-dashboard",
    features: ["Talent Acquisition Dashboard", "Candidate Database", "Recruitment Pipeline", "Interview Management"]
  },
  sales: {
    label: "Business & Sales",
    defaultRoute: "/crm/sales/dashboard",
    features: ["Business Dashboard", "Lead Management", "Lead Pipeline", "Employer Database"]
  },
  tech: {
    label: "Technology",
    defaultRoute: "/crm/tech/dashboard",
    features: ["Technology Dashboard", "Active Projects", "My Workspace", "QA Dashboard"]
  },
  marketing: {
    label: "Marketing",
    defaultRoute: "/crm/marketing/marketing-dashboard",
    features: ["Marketing Dashboard", "Campaigns", "SEO Dashboard", "Team Tasks"]
  },
  campus: {
    label: "Campus Drive",
    defaultRoute: "/crm/campus/campus-drive-dashboard",
    features: ["Campus Drive Dashboard", "College Database", "Drive Management"]
  },
  support: {
    label: "Support Operations",
    defaultRoute: "/crm/support/support-dashboard",
    features: ["Support Dashboard", "Fresh Dump", "Candidate Communication", "Support Tickets"]
  },
  founder: {
    label: "Founder & Management",
    defaultRoute: "/crm/founder/dashboard-all-metrics",
    features: ["Dashboard (All Metrics)", "Daily Work Reports", "Business Reports", "Organization-wide Visibility"]
  }
};

export function getWorkspacePath(role?: string | null, designation?: string | null): string {
  const r = (role || '').toLowerCase().trim();
  const d = (designation || '').toLowerCase().trim();

  // Support Lead check before generic 'lead'
  if (d.includes('support lead') || r === 'support_lead') {
    return 'support';
  }

  // Founder / Executive Management first! (super_admin, founder, director, admin - strictly excluding it_admin)
  if (
    r === 'founder' || r === 'super_admin' || r === 'admin' ||
    d.includes('founder') || d.includes('director') || d.includes('super admin') ||
    (d.includes('admin') && !d.includes('it admin') && !d.includes('it_admin'))
  ) {
    return 'founder';
  }

  // Campus & Drive workspace (must precede generic recruiter checks for IT Recruiter & Campus Recruiter)
  if (
    r === 'campus' || r === 'placement_coordinator' ||
    d.includes('campus') || d.includes('placement coordinator') || d.includes('drive coordinator') ||
    d.includes('it recruiter')
  ) {
    return 'campus';
  }

  // Technology & Engineering workspace
  if (
    r === 'tech' || r === 'developer' || r === 'tester' || r === 'it_admin' || r.includes('lead') ||
    d.includes('tech') || d.includes('developer') || d.includes('engineering') || d.includes('qa') ||
    d.includes('tester') || d.includes('data') || d.includes('cto') || d.includes('project lead') ||
    d.includes('software')
  ) {
    return 'tech';
  }

  // Marketing workspace
  if (
    r === 'marketing' || d.includes('market') || d.includes('seo') ||
    d.includes('social media') || d.includes('content') || d.includes('copywriter')
  ) {
    return 'marketing';
  }

  // Sales & Business workspace
  if (
    r === 'sales' || r === 'dms' || r === 'coordinator' || r === 'bd' ||
    d.includes('sales') || d.includes('business') || d.includes('bd') ||
    d.includes('corporate') || d.includes('employer') || d.includes('client partner') ||
    d.includes('acquisition')
  ) {
    return 'sales';
  }

  // Recruitment workspace
  if (
    r === 'recruitment' || r === 'recruiter' || r === 'interviewer' || r === 'ta' ||
    d.includes('recruitment') || d.includes('recruiter') || d.includes('sourcer') ||
    d.includes('talent acquisition') || d.includes('ta head') || d.includes('interviewer') ||
    d.includes('candidate relationship') || d.includes('relationship manager')
  ) {
    return 'recruitment';
  }

  // HR - Employee Support & HR Management
  if (
    d.includes('employee support') || d.includes('support executive') || d.includes('employee relations') ||
    r === 'hr' || r === 'hr_operation' || r === 'hr_operations' || r.includes('hr') || d.includes('hr')
  ) {
    return 'hr';
  }

  // Support / Operations / Portal / Placement
  if (
    r === 'support' || r === 'operation' || r === 'operations' || r === 'application_support' ||
    d.includes('support') || d.includes('operation') || d.includes('portal') || d.includes('placement') || d.includes('helpdesk')
  ) {
    return 'support';
  }

  return 'hr';
}

export function getWorkspaceDefaultRoute(role?: string | null, designation?: string | null): string {
  const workspace = getWorkspacePath(role, designation);
  const r = (role || '').toLowerCase().trim();
  const d = (designation || '').toLowerCase().trim();

  switch (workspace) {
    case 'hr':
      return '/crm/hr/hr-dashboard';
    case 'recruitment':
      if (r === 'interviewer' || d.includes('interviewer')) return '/crm/recruitment/technical-hr-interviews';
      return '/crm/recruitment/talent-acquisition-dashboard';
    case 'sales':
      return '/crm/sales/dashboard';
    case 'tech':
      if (r === 'tester' || d.includes('tester') || d.includes('qa')) return '/crm/tech/qa-dashboard';
      if (d.includes('lead') || d.includes('tech lead') || d.includes('project lead') || r.includes('lead')) return '/crm/tech/project-management';
      if (r === 'developer' || d.includes('developer')) return '/crm/tech/my-workspace';
      return '/crm/tech/dashboard';
    case 'marketing':
      return '/crm/marketing/marketing-dashboard';
    case 'campus':
      return '/crm/campus/campus-drive-dashboard';
    case 'support':
      if (r === 'operation' || r === 'operations' || d.includes('operation')) return '/crm/support/fresh-dump';
      return '/crm/support/support-dashboard';
    case 'founder':
      return '/crm/founder/dashboard-all-metrics';
    default:
      return WORKSPACE_DEFAULTS[workspace]?.defaultRoute || '/crm/hr/hr-dashboard';
  }
}

export function getUserFeatures(role?: string | null, designation?: string | null): string[] {
  // 1. Try exact designation
  if (designation && DESIGNATION_FEATURES[designation]) {
    return DESIGNATION_FEATURES[designation];
  }

  // 2. Try normalized designation
  if (designation) {
    const matchedKey = Object.keys(DESIGNATION_FEATURES).find(
      k => k.toLowerCase() === designation.toLowerCase().trim()
    );
    if (matchedKey && DESIGNATION_FEATURES[matchedKey]) {
      return DESIGNATION_FEATURES[matchedKey];
    }
  }

  // 3. Try exact role
  if (role && DESIGNATION_FEATURES[role]) {
    return DESIGNATION_FEATURES[role];
  }

  // 4. Try normalized role
  if (role) {
    const matchedRole = Object.keys(DESIGNATION_FEATURES).find(
      k => k.toLowerCase() === role.toLowerCase().trim()
    );
    if (matchedRole && DESIGNATION_FEATURES[matchedRole]) {
      return DESIGNATION_FEATURES[matchedRole];
    }
  }

  // 5. Fallback to workspace defaults
  const ws = getWorkspacePath(role, designation);
  return WORKSPACE_DEFAULTS[ws]?.features || ["HR Dashboard", "Candidate Management"];
}

