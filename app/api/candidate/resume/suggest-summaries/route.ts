import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export interface SummarySuggestion {
  id: string;
  badge: string;
  title: string;
  text: string;
}

// Comprehensive offline templates for immediate high-quality fallbacks
export const ROLE_TEMPLATES: Record<string, SummarySuggestion[]> = {
  'telecaller': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'High-Impact & Target-Oriented',
      text: 'Dynamic and target-oriented Telecaller with demonstrated success in cold calling, lead generation, and client relationship management. Consistently exceeds daily outbound quotas and converts prospective leads into qualified clients while maintaining high customer satisfaction and accurate CRM documentation.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Keyword Optimized',
      text: 'Customer-focused Tele-calling Specialist skilled in outbound and inbound customer communication, objection handling, active listening, and CRM systems. Adept at rapid product knowledge retention, consultative sales pitches, and delivering exceptional customer assistance.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Entry-Level',
      title: 'Quick Learner & Enthusiastic',
      text: 'Enthusiastic and articulate graduate seeking an entry-level Tele-caller role. Possesses strong bilingual communication skills, a confident telephone manner, and a strong drive to learn sales workflows and contribute to revenue growth and client satisfaction.'
    },
    {
      id: 'growth',
      badge: 'Client Retention',
      title: 'Relationship & Quality Focused',
      text: 'Dedicated Telecaller and Customer Service professional with expertise in building trust, resolving inquiries, and boosting brand loyalty. Known for calm problem-solving during escalations and working collaboratively with marketing and sales desks.'
    }
  ],
  'software': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'High-Impact & Scalability',
      text: 'Performance-driven Software Engineer with extensive experience designing, developing, and deploying robust full-stack applications. Proven track record of reducing latency, optimizing cloud APIs, and delivering scalable, clean-code software solutions under agile sprints.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Tech-Stack Focused',
      text: 'Proficient Software Developer skilled in TypeScript, React, Next.js, Node.js, and modern relational/NoSQL databases. Strong background in microservices, RESTful APIs, CI/CD pipelines, and writing comprehensive unit and integration tests.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Graduate',
      title: 'Emerging Talent & Passionate',
      text: 'Motivated Computer Science graduate with hands-on experience building web applications, REST APIs, and database-driven projects. Eager to leverage strong algorithmic fundamentals, modern framework skills, and rapid problem-solving abilities in a fast-paced development team.'
    },
    {
      id: 'growth',
      badge: 'Architecture & Leadership',
      title: 'Systems & Problem Solving',
      text: 'Collaborative Software Engineer passionate about system design, code quality, and end-to-end user experience. Experienced in cross-functional team collaboration, debugging complex architectures, and shipping production-grade features that deliver business value.'
    }
  ],
  'sales': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'Revenue & Quota Attainment',
      text: 'High-achieving Sales Executive with a proven history of surpassing sales quotas, prospecting B2B/B2C accounts, and closing strategic deals. Strong consultative selling, pipeline management, and client retention capabilities across competitive business sectors.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Pipeline Focused',
      text: 'Strategic Business Development & Sales Professional skilled in cold outreach, lead qualification, negotiation, and CRM software. Experienced in managing full sales cycles from initial discovery to contract finalization and post-sale onboarding.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Entry-Level',
      title: 'Driven & High-Energy',
      text: 'Ambitious, persuasive graduate with exceptional interpersonal communication and presentation skills seeking an entry-level Sales or Business Development Executive position. Self-motivated with a strong appetite for lead conversion and market research.'
    },
    {
      id: 'growth',
      badge: 'Relationship & Account Mgmt',
      title: 'Long-term Client Partnerships',
      text: 'Relationship-focused Sales Specialist dedicated to understanding client pain points and presenting customized product value propositions. Known for high customer retention rates, cross-selling, and expanding account lifetime value.'
    }
  ],
  'data': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'Actionable Insights & Growth',
      text: 'Analytical Data Analyst with proven experience turning complex raw data into actionable business intelligence and automated dashboard reports. Track record of identifying trends that directly improved operational efficiency and executive decision-making.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'SQL, Python & Visualization',
      text: 'Detail-oriented Data Analyst proficient in SQL, Python, Excel, Power BI, and Tableau. Experienced in data cleaning, exploratory data analysis (EDA), predictive modeling, and communicating data-driven stories to cross-functional stakeholders.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Graduate',
      title: 'Analytical Thinker & Graduate',
      text: 'Enthusiastic Data Analytics graduate with a solid mathematical foundation and practical project experience in SQL querying, Python scripting, and interactive dashboard creation. Eager to solve real-world business problems using data.'
    },
    {
      id: 'growth',
      badge: 'Business Intelligence',
      title: 'Strategy & Decision Support',
      text: 'Business Intelligence Analyst passionate about bridging the gap between technical metrics and strategic business goals. Experienced in designing automated KPI reports, tracking cohort retention, and optimizing operational workflows.'
    }
  ],
  'hr': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'Talent Acquisition & Retention',
      text: 'Results-oriented HR Specialist with proven expertise in end-to-end recruitment, employee engagement, and onboarding. Successfully reduced time-to-hire by 25% while maintaining exceptional candidate satisfaction and high team retention.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS, Sourcing & Compliance',
      text: 'Dedicated Human Resources Professional proficient in ATS management, LinkedIn talent sourcing, payroll coordination, and statutory compliance. Skilled in employee relations, conflict resolution, and performance management.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Graduate',
      title: 'People-Oriented & Empathetic',
      text: 'Energetic MBA in Human Resources seeking an HR Executive role. Equipped with strong interpersonal communication, talent coordination capabilities, and an understanding of modern talent acquisition and culture-building practices.'
    },
    {
      id: 'growth',
      badge: 'People & Culture',
      title: 'Organizational Development',
      text: 'Strategic People Operations professional focused on cultivating inclusive work environments, enhancing employee productivity, and aligning talent strategies with overarching corporate objectives.'
    }
  ],
  'default': [
    {
      id: 'results',
      badge: 'Results-Driven',
      title: 'High-Impact & Goal-Oriented',
      text: 'Dedicated and results-oriented professional with a proven track record of exceeding organizational goals and delivering high-quality deliverables. Known for strong problem-solving abilities, teamwork, and driving measurable project outcomes.'
    },
    {
      id: 'skills',
      badge: 'Core Skills',
      title: 'ATS & Keyword Optimized',
      text: 'Skilled professional with hands-on expertise in key domain tools, project workflows, and cross-functional collaboration. Demonstrates strong communication, analytical thinking, and a commitment to operational excellence.'
    },
    {
      id: 'fresher',
      badge: 'Fresher / Fast Learner',
      title: 'High-Potential & Motivated',
      text: 'Ambitious and fast-learning graduate with strong academic credentials and project experience. Seeking an opportunity to apply analytical skills, technical foundation, and dedication to contribute toward team success.'
    },
    {
      id: 'growth',
      badge: 'Career Growth',
      title: 'Collaboration & Adaptability',
      text: 'Adaptable and proactive professional committed to continuous skill development and client satisfaction. Experienced in multitasking under tight deadlines, fostering positive team dynamics, and achieving long-term business goals.'
    }
  ]
};

export function getTemplateKey(role: string): string {
  const r = (role || '').toLowerCase();
  if (r.includes('tele') || r.includes('call') || r.includes('bpo') || r.includes('customer') || r.includes('support') || r.includes('voice') || r.includes('service')) return 'telecaller';
  if (r.includes('dev') || r.includes('soft') || r.includes('engineer') || r.includes('program') || r.includes('web') || r.includes('full') || r.includes('front') || r.includes('back')) return 'software';
  if (r.includes('sale') || r.includes('business dev') || r.includes('bd') || r.includes('marketing') || r.includes('account') || r.includes('executive')) return 'sales';
  if (r.includes('data') || r.includes('analyst') || r.includes('bi') || r.includes('sql') || r.includes('python')) return 'data';
  if (r.includes('hr') || r.includes('recruit') || r.includes('human') || r.includes('talent') || r.includes('people')) return 'hr';
  return 'default';
}

export function customizeTemplates(roleName: string, templates: SummarySuggestion[]): SummarySuggestion[] {
  const cleanRole = roleName.trim() || 'Professional';
  return templates.map(t => ({
    ...t,
    text: t.text
      .replace(/Software Engineer|Software Developer|Telecaller|Tele-caller|Sales Executive|Data Analyst|HR Specialist|professional/gi, cleanRole)
  }));
}

export async function POST(req: NextRequest) {
  try {
    const { role = '', skills = [] } = await req.json();
    const cleanRole = (role || 'Professional').trim();

    // 1. Try Gemini AI if API key is present with a 3.5s timeout
    if (process.env.GEMINI_API_KEY) {
      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Gemini timeout')), 3500)
        );
        const aiCall = (async () => {
          const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
          const prompt = `You are a certified professional resume writer and ATS specialist.
Generate exactly 4 distinct, high-scoring ATS professional resume summaries for a candidate whose target role is "${cleanRole}".
${skills.length > 0 ? `Candidate skills: ${skills.slice(0, 8).join(', ')}.` : ''}

Provide 4 different angles:
1. "Results-Driven" (metrics, performance, goal achievement)
2. "Core Skills" (ATS keyword density, technical & practical skills)
3. "Fresher / Entry-Level" (academic foundation, passion, quick learning)
4. "Career Growth" (collaboration, communication, problem-solving)

Each summary must be 3 to 4 impactful sentences (40 to 65 words each), free of placeholders like [Company] or [X years].

Return ONLY a valid JSON array of 4 objects with this structure:
[
  {
    "id": "results",
    "badge": "Results-Driven",
    "title": "High-Impact & Goal-Oriented",
    "text": "..."
  },
  {
    "id": "skills",
    "badge": "Core Skills",
    "title": "ATS & Keyword-Optimized",
    "text": "..."
  },
  {
    "id": "fresher",
    "badge": "Fresher / Entry-Level",
    "title": "Fast-Learner & High Potential",
    "text": "..."
  },
  {
    "id": "growth",
    "badge": "Career Growth",
    "title": "Collaboration & Adaptability",
    "text": "..."
  }
]`;

          const result = await model.generateContent(prompt);
          const text = result.response.text();
          const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
          return JSON.parse(cleaned);
        })();

        const parsed: any = await Promise.race([aiCall, timeoutPromise]);
        if (Array.isArray(parsed) && parsed.length >= 4) {
          return NextResponse.json({
            role: cleanRole,
            source: 'ai',
            suggestions: parsed.slice(0, 4)
          });
        }
      } catch (aiErr) {
        console.warn('Gemini summary generation warning, falling back to templates:', aiErr);
      }
    }

    // 2. Fallback to smart curated templates
    const key = getTemplateKey(cleanRole);
    const baseTemplates = ROLE_TEMPLATES[key] || ROLE_TEMPLATES['default'];
    const customized = customizeTemplates(cleanRole, baseTemplates);

    return NextResponse.json({
      role: cleanRole,
      source: 'curated',
      suggestions: customized
    });
  } catch (error: any) {
    console.error('Suggest summaries error:', error);
    return NextResponse.json({
      role: 'Professional',
      source: 'fallback',
      suggestions: ROLE_TEMPLATES['default']
    });
  }
}
