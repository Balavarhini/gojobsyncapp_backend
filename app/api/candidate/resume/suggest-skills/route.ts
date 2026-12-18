import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export interface CategorizedSkills {
  technical: string[];
  tools: string[];
  soft: string[];
  all: string[];
}

export const ROLE_SKILLS_LIBRARY: Record<string, CategorizedSkills> = {
  'telecaller': {
    technical: [
      'Outbound Calling',
      'Inbound Call Handling',
      'Cold Calling',
      'Lead Qualification & Scoring',
      'Customer Query Resolution',
      'Tele-sales & Direct Pitching',
      'Escalation Management',
      'Call Quality & Compliance',
      'Script Adherence',
      'Voice & Accent Neutrality'
    ],
    tools: [
      'CRM Systems',
      'Zoho CRM',
      'Salesforce',
      'MS Excel & Spreadsheets',
      'Dialer Software (Vicidial / Ameyo)',
      'Cloud Telephony',
      'Lead Management Systems (LMS)',
      'WhatsApp Business API'
    ],
    soft: [
      'Active Listening',
      'Objection Handling',
      'Persuasion & Closing',
      'Bilingual Communication (English / Tamil / Hindi)',
      'Relationship & Rapport Building',
      'Empathy & Patience',
      'Conflict Resolution',
      'Time Management & Quota Discipline',
      'Stress Tolerance'
    ],
    all: []
  },
  'software': {
    technical: [
      'JavaScript (ES6+)',
      'TypeScript',
      'React.js',
      'Next.js',
      'Node.js',
      'Python',
      'SQL & Query Optimization',
      'RESTful APIs',
      'GraphQL',
      'Data Structures & Algorithms',
      'System Design & Scalability',
      'Microservices',
      'Clean Code Architecture'
    ],
    tools: [
      'Git & GitHub',
      'Docker & Containerization',
      'MongoDB & NoSQL',
      'PostgreSQL / MySQL',
      'AWS Cloud Services',
      'CI/CD Pipelines',
      'Linux & Bash Scripting',
      'Postman API Testing'
    ],
    soft: [
      'Agile / Scrum Methodologies',
      'Code Review & Collaboration',
      'Debugging & Root Cause Analysis',
      'Problem Solving',
      'Technical Documentation',
      'Cross-Functional Teamwork',
      'Sprint Planning'
    ],
    all: []
  },
  'sales': {
    technical: [
      'B2B Sales',
      'B2C Sales',
      'Cold Outreach & Prospecting',
      'Lead Generation & Pipeline Management',
      'Consultative Selling',
      'Contract Negotiation & Deal Closing',
      'Revenue Forecasting',
      'Key Account Management (KAM)',
      'Market & Competitor Research',
      'Pitch Deck Presentations'
    ],
    tools: [
      'CRM Management',
      'HubSpot CRM',
      'Salesforce Sales Cloud',
      'LinkedIn Sales Navigator',
      'MS Excel (Sales Trackers)',
      'Email Automation Tools',
      'Google Workspace'
    ],
    soft: [
      'Persuasive Communication',
      'Active Listening',
      'Client Relationship Retention',
      'Objection Handling',
      'Strategic Thinking',
      'Target / Quota Attainment',
      'High Emotional Intelligence',
      'Resilience & Follow-up Discipline',
      'Networking'
    ],
    all: []
  },
  'data': {
    technical: [
      'SQL (Joins, Window Functions)',
      'Python for Data Analysis',
      'Exploratory Data Analysis (EDA)',
      'Data Cleaning & Preprocessing',
      'Business Intelligence (BI)',
      'Statistical Modeling & Hypothesis Testing',
      'A/B Testing & Experimentation',
      'Metric Definition & KPI Tracking',
      'Predictive Analytics',
      'Data Warehousing Concepts'
    ],
    tools: [
      'Power BI',
      'Tableau',
      'Advanced MS Excel (Pivot Tables, VLOOKUP)',
      'Google BigQuery',
      'Pandas & NumPy',
      'Google Data Studio / Looker',
      'Jupyter Notebooks',
      'Git Version Control'
    ],
    soft: [
      'Data Storytelling & Presentation',
      'Analytical Problem Solving',
      'Stakeholder Alignment',
      'Business Acumen',
      'Critical Thinking',
      'Attention to Detail',
      'Strategic Insights Translation',
      'Documentation'
    ],
    all: []
  },
  'hr': {
    technical: [
      'End-to-End Recruitment',
      'Candidate Sourcing & Pipeline Building',
      'Technical & Non-Technical Screening',
      'Talent Acquisition Strategy',
      'Employee Onboarding & Induction',
      'Performance Appraisal & Management',
      'Statutory Compliance (PF, ESI, Labor Laws)',
      'Employee Engagement & Retention',
      'Payroll Coordination',
      'Exit Formalities & Settlement'
    ],
    tools: [
      'Applicant Tracking Systems (ATS)',
      'LinkedIn Recruiter',
      'Naukri / Job Portal Sourcing',
      'HRMS Software (Keka, Darwinbox, Zoho)',
      'MS Excel / Google Sheets',
      'Background Verification (BGV) Tools',
      'Google Workspace / Slack'
    ],
    soft: [
      'Interpersonal Communication',
      'Conflict Resolution & Mediation',
      'Empathy & Active Listening',
      'Negotiation (Offer Release)',
      'Relationship Building',
      'Organizational Culture Building',
      'Confidentiality & Integrity',
      'Time Management & Multitasking'
    ],
    all: []
  },
  'marketing': {
    technical: [
      'Search Engine Optimization (SEO)',
      'Search Engine Marketing (Google Ads / PPC)',
      'Social Media Marketing (SMM)',
      'Meta Ads (Facebook & Instagram)',
      'Content Marketing Strategy',
      'Email Marketing & Drip Campaigns',
      'Conversion Rate Optimization (CRO)',
      'On-Page & Off-Page SEO',
      'Influencer Marketing',
      'Performance Marketing & ROAS'
    ],
    tools: [
      'Google Analytics 4 (GA4)',
      'Google Search Console',
      'SEMrush / Ahrefs',
      'Meta Ads Manager',
      'Mailchimp / HubSpot',
      'WordPress CMS',
      'Canva Graphic Design',
      'Google Tag Manager (GTM)'
    ],
    soft: [
      'Copywriting & Ad Creative Writing',
      'Campaign A/B Testing',
      'Market Trend Analysis',
      'ROI & KPI Tracking',
      'Creative Problem Solving',
      'Brand Awareness Building',
      'Audience Segmentation',
      'Growth Hacking'
    ],
    all: []
  },
  'fresher': {
    technical: [
      'Basic Computer Applications',
      'MS Office Suite (Word, Excel, PowerPoint)',
      'Google Docs & Sheets',
      'Internet Research & Data Gathering',
      'Technical Aptitude',
      'Documentation & Reporting',
      'Academic Project Presentation',
      'Fast Typing & Keyboard Skills'
    ],
    tools: [
      'MS Excel & Spreadsheets',
      'Google Workspace',
      'Zoom & MS Teams',
      'Email Communication',
      'Canva Presentations',
      'Cloud Storage (Drive, OneDrive)'
    ],
    soft: [
      'Quick Learner & High Adaptability',
      'Verbal & Written Communication',
      'Teamwork & Collaboration',
      'Time Management & Punctuality',
      'Critical Thinking & Reasoning',
      'Problem Solving Mindset',
      'Multi-tasking Ability',
      'Active Listening',
      'Strong Work Ethic & Integrity',
      'Positive Attitude & Coachability'
    ],
    all: []
  },
  'default': {
    technical: [
      'Project Management',
      'Process Improvement & Optimization',
      'Operational Workflow Management',
      'Vendor Management',
      'Quality Assurance & Control',
      'Risk Assessment & Mitigation',
      'Client Relationship Management',
      'Resource Allocation & Budgeting',
      'Reporting & Dashboard Monitoring',
      'Documentation & SOP Creation'
    ],
    tools: [
      'MS Excel & Spreadsheets',
      'Jira / Trello / Project Tools',
      'ERP Systems',
      'Slack / Microsoft Teams',
      'Google Workspace',
      'Presentation Tools (PowerPoint, Canva)'
    ],
    soft: [
      'Cross-Functional Collaboration',
      'Strategic Problem Solving',
      'Stakeholder Communication',
      'Conflict Management',
      'Team Leadership & Mentorship',
      'Negotiation & Persuasion',
      'Adaptability & Resilience',
      'Decision Making & Accountability'
    ],
    all: []
  }
};

// Initialize 'all' array for each category
for (const key of Object.keys(ROLE_SKILLS_LIBRARY)) {
  const cat = ROLE_SKILLS_LIBRARY[key];
  cat.all = Array.from(new Set([...cat.technical, ...cat.tools, ...cat.soft]));
}

export function getSkillsTemplateKey(role: string): string {
  const r = (role || '').toLowerCase();
  if (r.includes('tele') || r.includes('call') || r.includes('bpo') || r.includes('customer') || r.includes('support') || r.includes('voice')) return 'telecaller';
  if (r.includes('dev') || r.includes('soft') || r.includes('engineer') || r.includes('program') || r.includes('web') || r.includes('full') || r.includes('front') || r.includes('back')) return 'software';
  if (r.includes('sale') || r.includes('business dev') || r.includes('bd') || r.includes('account')) return 'sales';
  if (r.includes('data') || r.includes('analyst') || r.includes('bi') || r.includes('sql') || r.includes('python')) return 'data';
  if (r.includes('hr') || r.includes('recruit') || r.includes('human') || r.includes('talent')) return 'hr';
  if (r.includes('market') || r.includes('seo') || r.includes('sem') || r.includes('digital') || r.includes('content') || r.includes('social media')) return 'marketing';
  if (r.includes('fresh') || r.includes('grad') || r.includes('intern') || r.includes('entry') || r.includes('trainee')) return 'fresher';
  return 'default';
}

export async function POST(req: NextRequest) {
  try {
    const { role = '' } = await req.json();
    const cleanRole = (role || 'Professional').trim();

    // 1. Try Gemini AI if API key is present with a 3.5s timeout for custom roles
    if (process.env.GEMINI_API_KEY) {
      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Gemini timeout')), 3500)
        );

        const aiCall = (async () => {
          const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
          const prompt = `You are a certified ATS Resume Expert.
Generate at least 25 to 30 high-impact, industry-standard skills for the job role: "${cleanRole}".
Split the skills strictly into 3 categories:
1. "technical": Core domain & hard skills (at least 10 items)
2. "tools": Key software, platforms, CRM, frameworks, or tools used (at least 8 items)
3. "soft": Essential soft skills, communication, problem-solving, and interpersonal abilities (at least 8 items)

Return ONLY a valid JSON object matching this schema:
{
  "technical": ["Skill 1", "Skill 2", ...],
  "tools": ["Tool 1", "Tool 2", ...],
  "soft": ["Soft Skill 1", "Soft Skill 2", ...]
}`;

          const result = await model.generateContent(prompt);
          const text = result.response.text();
          const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
          const parsed = JSON.parse(cleaned);

          if (parsed && Array.isArray(parsed.technical) && Array.isArray(parsed.tools) && Array.isArray(parsed.soft)) {
            const all = Array.from(new Set([...parsed.technical, ...parsed.tools, ...parsed.soft]));
            return {
              technical: parsed.technical,
              tools: parsed.tools,
              soft: parsed.soft,
              all
            };
          }
          throw new Error('Invalid format');
        })();

        const parsedResult: any = await Promise.race([aiCall, timeoutPromise]);
        if (parsedResult && parsedResult.all && parsedResult.all.length >= 20) {
          return NextResponse.json({
            role: cleanRole,
            source: 'ai',
            skills: parsedResult
          });
        }
      } catch (aiErr) {
        console.warn('Gemini skills generation warning, using curated library:', aiErr);
      }
    }

    // 2. Fallback to smart curated library (25+ skills guaranteed)
    const key = getSkillsTemplateKey(cleanRole);
    const result = ROLE_SKILLS_LIBRARY[key] || ROLE_SKILLS_LIBRARY['default'];

    return NextResponse.json({
      role: cleanRole,
      source: 'library',
      skills: result
    });
  } catch (error: any) {
    console.error('Suggest skills error:', error);
    return NextResponse.json({
      role: 'Professional',
      source: 'fallback',
      skills: ROLE_SKILLS_LIBRARY['default']
    });
  }
}

