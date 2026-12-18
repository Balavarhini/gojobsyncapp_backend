import { NextRequest, NextResponse } from 'next/server';
import pdfParse from 'pdf-parse-new';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file || file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Please upload a valid PDF file.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await pdfParse(buffer);
    const text = parsed.text;

    // ─── Email ────────────────────────────────────────────────────────────────
    const email = (text.match(/[\w._%+\-]+@[\w.\-]+\.[a-zA-Z]{2,}/g) || [])[0] || '';

    // ─── Phone ────────────────────────────────────────────────────────────────
    const phone = (text.match(/(?:\+91[\s\-]?)?[6-9]\d{9}/g) || [])[0]
               || (text.match(/\+?\d[\d\s\-]{9,14}/g) || [])[0] || '';

    // ─── LinkedIn ─────────────────────────────────────────────────────────────
    const linkedin = (text.match(/linkedin\.com\/in\/[\w\-%]+/gi) || [])[0] || '';

    // ─── GitHub ───────────────────────────────────────────────────────────────
    const github = (text.match(/github\.com\/[\w\-%]+/gi) || [])[0] || '';

    // ─── Name (first non-empty short alphabetic line) ─────────────────────────
    const lines = text.split('\n').map((l: string) => l.trim()).filter(Boolean);
    const name = lines.find((l: string) => l.length > 1 && l.length < 60 && /^[A-Za-z\s.'"-]+$/.test(l)) || '';

    // ─── Location ─────────────────────────────────────────────────────────────
    const locationRx = /(?:Chennai|Bangalore|Bengaluru|Mumbai|Delhi|Hyderabad|Pune|Coimbatore|Madurai|Kolkata|Noida|Gurugram|Gurgaon|[A-Z][a-z]+,?\s?(?:Tamil Nadu|Maharashtra|Karnataka|Telangana|Uttar Pradesh|Delhi|Kerala|Gujarat))/i;
    const location = (text.match(locationRx) || [])[0] || '';

    // ─── Summary (after keywords) ─────────────────────────────────────────────
    const summaryRx = /(?:summary|objective|profile|about me)[:\s\n]+([^\n]{60,500})/i;
    const summary = (text.match(summaryRx) || [])[1]?.trim() || '';

    // ─── Skills ───────────────────────────────────────────────────────────────
    const skillsRx = /(?:skills?|technical skills?|key skills?|core competencies?)[:\s\n]+([^\n\r]{10,400})/i;
    const skillsRaw = (text.match(skillsRx) || [])[1] || '';
    const skills = skillsRaw
      .split(/[,•|\n·]/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 1 && s.length < 40 && !/^\d+$/.test(s))
      .slice(0, 25);

    // ─── Languages ────────────────────────────────────────────────────────────
    const langRx = /(?:languages?)[:\s\n]+([^\n\r]{5,200})/i;
    const langRaw = (text.match(langRx) || [])[1] || '';
    const KNOWN_LANGS = ['English','Tamil','Hindi','Telugu','Kannada','Malayalam','Bengali','Marathi','Gujarati','Punjabi','Urdu','French','German','Spanish','Japanese','Chinese','Arabic','Korean'];
    const languages = KNOWN_LANGS
      .filter(lang => new RegExp(lang, 'i').test(text))
      .map(lang => {
        const profRx = new RegExp(`${lang}[^a-z]*(native|fluent|professional|conversational|basic|proficient|advanced|intermediate|beginner)`, 'i');
        const profMatch = text.match(profRx);
        const proficiencyMap: Record<string,string> = { native:'Native', fluent:'Fluent', proficient:'Fluent', advanced:'Fluent', professional:'Professional', intermediate:'Professional', conversational:'Conversational', basic:'Basic', beginner:'Basic' };
        const prof = profMatch ? proficiencyMap[profMatch[1].toLowerCase()] || 'Fluent' : 'Fluent';
        return { language: lang, proficiency: prof };
      })
      .slice(0, 6);

    // Also parse from langRaw if no known langs found
    const extraLangs = langRaw.split(/[,•|]/).map((s: string) => s.trim()).filter((s: string) => s.length > 2 && s.length < 25);
    const allLanguages = languages.length > 0 ? languages : extraLangs.map((l: string) => ({ language: l, proficiency: 'Fluent' }));

    // ─── Experience (heuristic) ───────────────────────────────────────────────
    const expSectionRx = /(?:experience|work history|employment)[:\s\n]+([\s\S]{50,2000}?)(?=education|skills|projects|certifications|languages|$)/i;
    const expSection = (text.match(expSectionRx) || [])[1] || '';
    const expLines = expSection.split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, 20);

    // Try to find company + role patterns
    const experience = expLines.length > 2 ? [{
      company:     expLines[0] || '',
      role:        expLines[1] || '',
      duration:    (expSection.match(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)\s+\d{4}[\s–-]+(?:Present|\w+\s+\d{4})?/i) || [])[0] || '',
      description: expLines.slice(2, 8).join(' '),
    }] : [{ company: '', role: '', duration: '', description: '' }];

    // ─── Education (heuristic) ────────────────────────────────────────────────
    const eduSectionRx = /(?:education|academic|qualification)[:\s\n]+([\s\S]{20,600}?)(?=experience|skills|projects|certifications|languages|$)/i;
    const eduSection = (text.match(eduSectionRx) || [])[1] || '';
    const eduLines = eduSection.split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, 10);

    const DEGREE_KEYWORDS = ['B.Tech','BE','B.E','B.Sc','BCA','BBA','B.Com','M.Tech','ME','MCA','MBA','M.Sc','Ph.D','Diploma','SSLC','HSC','12th','10th','Bachelor','Master','Doctor'];
    const degreeMatch = eduLines.find((l: string) => DEGREE_KEYWORDS.some(d => l.toLowerCase().includes(d.toLowerCase())));
    const yearMatch = (eduSection.match(/\b(19|20)\d{2}\b/g) || []).slice(-1)[0] || '';
    const cgpaMatch = (eduSection.match(/(?:\d\.\d{1,2})\s*(?:CGPA|GPA|cgpa)?/i) || [])[0] || '';

    const education = [{
      degree:      degreeMatch || (eduLines[0] || ''),
      institution: eduLines.find((l: string) => !DEGREE_KEYWORDS.some(d => l.toLowerCase().includes(d.toLowerCase())) && l.length > 5) || (eduLines[1] || ''),
      year:        yearMatch,
      grade:       cgpaMatch,
    }];

    // ─── Certifications ────────────────────────────────────────────────────────
    const certRx = /(?:certifications?|certificates?|courses?)[:\s\n]+([\s\S]{10,400}?)(?=experience|skills|projects|education|languages|$)/i;
    const certSection = (text.match(certRx) || [])[1] || '';
    const certLines = certSection.split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, 6);
    const certifications = certLines.length > 0
      ? certLines.map((l: string) => ({ name: l, issuer: '', year: '' }))
      : [{ name: '', issuer: '', year: '' }];

    // ─── Projects ─────────────────────────────────────────────────────────────
    const projRx = /(?:projects?)[:\s\n]+([\s\S]{10,600}?)(?=experience|skills|education|certifications|languages|$)/i;
    const projSection = (text.match(projRx) || [])[1] || '';
    const projLines = projSection.split('\n').map((l: string) => l.trim()).filter(Boolean).slice(0, 8);
    const projects = projLines.length > 1
      ? [{ name: projLines[0] || '', techStack: '', description: projLines.slice(1, 4).join(' '), url: '' }]
      : [{ name: '', techStack: '', description: '', url: '' }];

    return NextResponse.json({
      name, email, phone, location, linkedin, github, summary,
      skills, languages: allLanguages,
      experience, education, certifications, projects,
      rawText: text,
    });
  } catch (error: any) {
    console.error('[resume/parse]', error);
    return NextResponse.json({ error: 'Failed to parse PDF: ' + error.message }, { status: 500 });
  }
}
