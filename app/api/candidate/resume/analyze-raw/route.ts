import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// ─── Local heuristic ATS scorer (runs without Gemini) ─────────────────────────
// This gives a real score based on actual resume content analysis.
function localATSScore(text: string): {
  score: number;
  detected_role: string;
  found_keywords: string[];
  missing_keywords: string[];
  feedback: string[];
} {
  const t = text.toLowerCase();

  // ── Detect role ───────────────────────────────────────────────────────────
  const ROLES: [string, RegExp][] = [
    ['Software Engineer',    /software engineer|backend|frontend|full.stack|developer|programmer/i],
    ['Data Analyst',         /data analyst|business analyst|tableau|power.bi|sql analyst/i],
    ['Data Scientist',       /data scientist|machine learning|deep learning|nlp|tensorflow|pytorch/i],
    ['DevOps Engineer',      /devops|sre|site reliability|kubernetes|terraform|ansible|ci.cd/i],
    ['Product Manager',      /product manager|product owner|roadmap|stakeholder/i],
    ['UI\/UX Designer',      /ui.ux|figma|wireframe|prototyping|user research|designer/i],
    ['Cloud Architect',      /cloud architect|solutions architect|aws architect|azure architect/i],
    ['HR Manager',           /human resources|hr manager|recruitment|talent acquisition/i],
    ['Sales Executive',      /sales executive|business development|account manager|b2b/i],
    ['Project Manager',      /project manager|pmp|scrum master|agile|sprint planning/i],
    ['Marketing Manager',    /marketing|seo|sem|content marketing|social media|digital marketing/i],
    ['Finance Analyst',      /finance analyst|financial analyst|cfa|accounting|balance sheet/i],
  ];

  let detected_role = 'Professional';
  for (const [role, rx] of ROLES) {
    if (rx.test(t)) { detected_role = role; break; }
  }

  // ── Score components ───────────────────────────────────────────────────────
  let score = 0;
  const found_keywords: string[] = [];
  const missing_keywords: string[] = [];
  const feedback: string[] = [];

  // 1. Contact info (10 pts)
  const hasEmail    = /@[\w.]+\.[a-z]{2,}/i.test(text);
  const hasPhone    = /[6-9]\d{9}|\+\d{10,}/.test(text);
  const hasLinkedIn = /linkedin\.com/i.test(text);
  const hasGitHub   = /github\.com/i.test(text);
  if (hasEmail)    { score += 3; found_keywords.push('Email'); }
  if (hasPhone)    { score += 3; found_keywords.push('Phone'); }
  if (hasLinkedIn) { score += 2; found_keywords.push('LinkedIn'); }
  if (hasGitHub)   { score += 2; found_keywords.push('GitHub'); }

  // 2. Sections present (25 pts)
  const sections: [string, RegExp, number][] = [
    ['Summary/Objective', /summary|objective|profile|about me/i, 5],
    ['Work Experience',   /experience|work history|employment/i, 7],
    ['Education',         /education|degree|university|college/i, 5],
    ['Skills',            /skills|technologies|competencies/i,    5],
    ['Projects',          /projects?/i,                            3],
  ];
  for (const [name, rx, pts] of sections) {
    if (rx.test(t)) { score += pts; found_keywords.push(name); }
    else missing_keywords.push(name + ' section');
  }

  // 3. Quantified achievements (15 pts)
  const quantified = text.match(/\d+\s*%|\d+\s*(x|times|users|clients|customers|requests|transactions|projects|team|members|employees|lakhs?|crores?|k\b)/gi) || [];
  if (quantified.length >= 3)      { score += 15; found_keywords.push('Quantified achievements'); }
  else if (quantified.length >= 1) { score += 7;  found_keywords.push('Some metrics'); missing_keywords.push('More quantified achievements'); }
  else { missing_keywords.push('Quantified achievements (e.g. "Improved speed by 40%")'); }

  // 4. Action verbs (10 pts)
  const actionVerbs = ['developed','built','designed','implemented','led','managed','created','optimised','improved','reduced','increased','delivered','collaborated','architected','deployed','scaled','automated','mentored','analysed','established'];
  const foundVerbs = actionVerbs.filter(v => t.includes(v));
  if (foundVerbs.length >= 5)      { score += 10; found_keywords.push('Strong action verbs'); }
  else if (foundVerbs.length >= 2) { score += 5;  missing_keywords.push('More action verbs (led, built, improved...)'); }
  else { missing_keywords.push('Action verbs (developed, implemented, delivered...)'); }

  // 5. Role-specific technical keywords (20 pts)
  const ROLE_KEYWORDS: Record<string, string[]> = {
    'Software Engineer':  ['react','node.js','python','java','typescript','sql','docker','aws','git','api','rest','microservices','ci/cd','agile'],
    'Data Analyst':       ['sql','excel','python','tableau','power bi','r','statistics','data visualization','pivot','dashboard'],
    'Data Scientist':     ['python','tensorflow','pytorch','scikit-learn','nlp','deep learning','machine learning','pandas','numpy','model'],
    'DevOps Engineer':    ['kubernetes','docker','terraform','jenkins','ansible','linux','aws','azure','gcp','ci/cd','monitoring'],
    'Product Manager':    ['roadmap','agile','scrum','user story','okr','kpi','stakeholder','go-to-market','prioritization'],
    'UI/UX Designer':     ['figma','sketch','adobe xd','wireframe','prototype','user research','usability','accessibility','design system'],
    'Cloud Architect':    ['aws','azure','gcp','terraform','vpc','iam','serverless','microservices','cost optimization'],
    'Marketing Manager':  ['seo','sem','google analytics','content strategy','campaign','conversion','roi','crm'],
    'Finance Analyst':    ['excel','financial modelling','valuation','dcf','p&l','budget','forecasting','variance'],
    'Project Manager':    ['agile','scrum','pmp','jira','stakeholder','risk','budget','timeline','deliverable'],
    'HR Manager':         ['recruitment','talent acquisition','onboarding','performance management','hrms','compliance'],
    'Sales Executive':    ['salesforce','crm','pipeline','b2b','target','quota','negotiation','account management'],
    'Professional':       ['communication','teamwork','leadership','problem solving','analytical','microsoft office'],
  };

  const roleKWs = ROLE_KEYWORDS[detected_role] || ROLE_KEYWORDS['Professional'];
  const foundRoleKWs = roleKWs.filter(kw => t.includes(kw.toLowerCase()));
  const missingRoleKWs = roleKWs.filter(kw => !t.includes(kw.toLowerCase())).slice(0, 6);

  const roleKWScore = Math.round((foundRoleKWs.length / roleKWs.length) * 20);
  score += roleKWScore;
  foundRoleKWs.slice(0, 6).forEach(kw => found_keywords.push(kw.charAt(0).toUpperCase() + kw.slice(1)));
  missingRoleKWs.forEach(kw => missing_keywords.push(kw.charAt(0).toUpperCase() + kw.slice(1)));

  // 6. Resume length (10 pts)
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 400)      { score += 10; }
  else if (wordCount >= 200) { score += 5;  missing_keywords.push('More detailed descriptions'); }
  else { score += 2; missing_keywords.push('Resume too short — add more detail'); feedback.push('Your resume is very brief. Add detailed descriptions under each role.'); }

  // 7. Certifications (5 pts)
  if (/certif|certified|aws certified|google certified|pmp|cfa|scrum|coursera|udemy/i.test(t)) {
    score += 5; found_keywords.push('Certifications');
  } else {
    missing_keywords.push('Certifications');
  }

  // 8. Languages (5 pts)
  if (/languages?\s*:?\s*(english|tamil|hindi|telugu|kannada|malayalam)/i.test(t)) {
    score += 5; found_keywords.push('Languages');
  } else {
    missing_keywords.push('Languages section');
  }

  // Cap at 100
  score = Math.min(100, score);

  // Generate feedback
  if (score < 50) {
    feedback.push(`Your resume is missing key sections and ATS keywords for a ${detected_role} role.`);
    feedback.push('Add quantified achievements (e.g. "Reduced load time by 40%") to significantly boost your score.');
  } else if (score < 75) {
    feedback.push(`Good foundation but missing some critical ${detected_role} keywords that recruiters search for.`);
    feedback.push('Add the missing keywords below and quantify your achievements to push past 80.');
  } else {
    feedback.push(`Strong resume! A few missing ${detected_role} keywords could push you past 90.`);
  }
  if (!hasLinkedIn) feedback.push('Add your LinkedIn URL — ATS systems often check for professional profiles.');

  return {
    score,
    detected_role,
    found_keywords: [...new Set(found_keywords)].slice(0, 10),
    missing_keywords: [...new Set(missing_keywords)].slice(0, 10),
    feedback,
  };
}

// ─── Try Gemini with retry ─────────────────────────────────────────────────────
async function tryGemini(rawText: string, retries = 2): Promise<any | null> {
  const truncated = rawText.substring(0, 5000);

  const prompt = `You are an expert ATS resume analyst. Analyze this resume and return ONLY a valid JSON object.

Resume Text:
---
${truncated}
---

Return ONLY this JSON (no markdown, no backticks):
{
  "score": <integer 0-100, strict ATS scoring>,
  "detected_role": "<inferred job title>",
  "found_keywords": [<6-8 keywords already in the resume>],
  "missing_keywords": [<8-10 high-impact ATS keywords missing for this role>],
  "feedback": [<2-3 specific improvement sentences>]
}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Update to newer model since older models are deprecated
      const model = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });
      const result = await model.generateContent(prompt);
      let text = result.response.text().trim()
        .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
      const data = JSON.parse(text);
      if (typeof data.score === 'number') return data;
    } catch (err: any) {
      console.error(`[analyze-raw] Gemini attempt ${attempt + 1} failed:`, err?.message || err);
      if (attempt < retries) await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  return null;
}

// ─── Route Handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { rawText } = await req.json();

    if (!rawText || rawText.length < 30) {
      return NextResponse.json({ error: 'Not enough resume text to analyze.' }, { status: 400 });
    }

    // Try Gemini first (with retries)
    const geminiResult = await tryGemini(rawText);
    if (geminiResult) {
      console.log('[analyze-raw] Gemini success, score:', geminiResult.score);
      return NextResponse.json(geminiResult);
    }

    // Gemini failed — use real local scoring (NOT a hardcoded fallback)
    console.log('[analyze-raw] Gemini unavailable — using local heuristic scorer');
    const localResult = localATSScore(rawText);
    console.log('[analyze-raw] Local score:', localResult.score, 'role:', localResult.detected_role);
    return NextResponse.json({ ...localResult, _source: 'local' });

  } catch (error: any) {
    console.error('[analyze-raw] Fatal error:', error);
    return NextResponse.json({ error: 'Failed to analyze resume.' }, { status: 500 });
  }
}
