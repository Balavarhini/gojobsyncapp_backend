import zlib from 'zlib';

if (typeof global !== 'undefined' && !(global as any).DOMMatrix) {
  (global as any).DOMMatrix = class DOMMatrix {};
}
const pdfParse = require('pdf-parse-new');

export type ParsedWorkExperience = {
  company_name: string;
  designation: string;
  employment_type?: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  achievements?: string;
  location?: string;
};

export type ParsedEducation = {
  qualification: string;
  education_level: string;
  specialization?: string;
  institution: string;
  location?: string;
  start_year: string;
  end_year: string;
  percentage: string;
  grading_type?: 'CGPA' | 'Percentage';
};

export type ParsedProject = {
  title: string;
  description: string;
};

export type ParsedCertification = {
  name: string;
};

export type StructuredResumeResult = {
  parsing_status: 'parsed' | 'scanned' | 'failed';
  fullName: string;
  email: string;
  phone: string;
  location?: string;
  headline?: string;
  summary?: string;
  total_experience?: string;
  languages?: string[];
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  otherLinks?: string[];
  work_experience: ParsedWorkExperience[];
  education: ParsedEducation[];
  skills: string[];
  technicalSkills?: string[];
  softSkills?: string[];
  projects: ParsedProject[];
  certifications: ParsedCertification[];
  warnings: string[];
};

const SOFT_SKILL_KEYWORDS = [
  'communication', 'leadership', 'teamwork', 'problem solving', 'time management',
  'adaptability', 'critical thinking', 'collaboration', 'project management',
  'stakeholder management', 'mentoring', 'presentation', 'negotiation', 'analytical',
];

const SKILL_KEYWORDS = [
  'react', 'react native', 'angular', 'vue', 'next.js', 'nextjs', 'node.js', 'nodejs', 'express', 'express.js', 'nestjs',
  'python', 'java', 'c++', 'c#', '.net', 'asp.net', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'tailwind css', 'bootstrap',
  'sass', 'redux', 'zustand', 'graphql', 'rest api', 'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'sqlite',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'git', 'github', 'linux', 'spring boot', 'hibernate',
  'django', 'flask', 'fastapi', 'ruby', 'rails', 'php', 'laravel', 'go', 'golang', 'rust',
  'swift', 'kotlin', 'flutter', 'dart', 'firebase', 'expo', 'machine learning', 'deep learning', 'nlp', 'data science', 'data analysis',
  'ai', 'devops', 'ci/cd', 'agile', 'scrum', 'jira', 'postman', 'selenium', 'cypress', 'playwright', 'jest', 'figma', 'ui/ux', 'photoshop', 'illustrator',
  'prisma', 'supabase', 'excel', 'ms office', 'power bi', 'tableau', 'autocad', 'solidworks', 'catia', 'ansys', 'matlab', 'plc', 'scada',
  'sap', 'tally', 'tally prime', 'gst', 'tds', 'zoho books', 'quickbooks', 'salesforce', 'hubspot', 'seo', 'sem', 'google ads', 'digital marketing',
  'recruitment', 'talent acquisition', 'payroll', 'hris', 'supply chain', 'inventory management', 'procurement',
  'communication', 'leadership', 'teamwork', 'problem solving', 'time management',
  'adaptability', 'critical thinking', 'collaboration', 'project management',
  'stakeholder management', 'mentoring', 'presentation', 'negotiation', 'analytical',
];

const ACADEMIC_ONLY_REGEX =
  /\b(sslc|10th|hsc|12th|higher\s*secondary|secondary\s*school|high\s*school|hr\.?\s*sec\.?|matriculation|cbse|icse|state\s*board|diploma|iti|b\.?\s*tech|b\.?\s*e\.?|m\.?\s*tech|m\.?\s*e\.?|b\.?\s*sc|m\.?\s*sc|b\.?\s*com|m\.?\s*com|bba|mba|bca|mca|b\.?a\.?|m\.?a\.?|ph\.?\s*d|bachelor|master|doctorate|university|college|polytechnic|institute\s+of\s+technology|school|cgpa|sgpa|gpa|percentage|marks)\b/i;

const QUALIFICATION_PATTERNS: Array<{ regex: RegExp; level: string; label?: string }> = [
  { regex: /\b(SSLC|10th|Secondary\s+School|Matriculation)\b/i, level: '10th / Secondary', label: 'SSLC / 10th' },
  { regex: /\b(HSC|12th|Higher\s+Secondary|Intermediate|Plus\s+Two|\+2)\b/i, level: '12th / Higher Secondary', label: 'HSC' },
  { regex: /\b(Ph\.?\s*D|Doctorate)\b/i, level: 'Doctorate / PhD', label: 'PhD' },
  { regex: /\b(M\.?\s*Tech|M\.?\s*E\.?|M\.?\s*Sc|M\.?\s*Com|MBA|MCA|M\.?\s*A\.?|Master(?:'s)?(?:\s+of\s+\w+)?)\b/i, level: 'Postgraduate' },
  { regex: /\b(B\.?\s*Tech|B\.?\s*E\.?|B\.?\s*Sc|B\.?\s*Com|BBA|BCA|B\.?\s*A\.?|Bachelor(?:'s)?(?:\s+of\s+\w+)?)\b/i, level: 'Undergraduate' },
  { regex: /\b(Diploma|Polytechnic)\b/i, level: 'Diploma', label: 'Diploma' },
  { regex: /\b(ITI)\b/i, level: 'Certification', label: 'ITI' },
];

const DESIGNATION_REGEX =
  /\b(developer|engineer|programmer|architect|manager|lead|intern|trainee|analyst|designer|consultant|associate|executive|specialist|coordinator|administrator|technician|officer|supervisor|director|tester|qa|devops|scientist)\b/i;

const PROJECT_HINT_REGEX = /\b(project|capstone|mini\s*project|major\s*project|academic\s*project|github\.com)\b/i;

const MONTH_OR_YEAR =
  '(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?\\s*[\'’]?\\s*\\d{2,4}|\\d{1,2}/\\d{2,4}|\\d{4})';
const DATE_RANGE_REGEX = new RegExp(
  `(${MONTH_OR_YEAR})\\s*(?:[-–—]|to)\\s*(Present|Current|Till\\s*Date|Ongoing|Now|Currently\\s*Working|${MONTH_OR_YEAR})`,
  'i'
);

type SectionName =
  | 'header'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications';

function detectHeading(line: string): SectionName | null {
  const clean = line.replace(/[:\-–—|_*#•●▪➢]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length > 48 || /\d{4}/.test(clean)) return null;
  if (/^(work\s*experience|professional\s*experience|employment\s*history|experience(?:\s*(?:summary|&?\s*internships?))?|work\s*history|career\s*history|internships?)$/i.test(clean)) {
    return 'experience';
  }
  if (/^(education(?:al)?(?:\s*(?:qualifications?|background|details?|profile))?|academic\s*(?:background|qualifications?|details?|profile)|qualifications?)$/i.test(clean)) {
    return 'education';
  }
  if (/^(skills?|technical\s*skills?(?:\s*&?\s*tools?)?|core\s*(?:competencies|skills?)|key\s*skills?|skills?\s*(?:&|and)\s*(?:tools?|expertise)|areas\s*of\s*expertise|technologies|tools?\s*&?\s*technologies)$/i.test(clean)) {
    return 'skills';
  }
  if (/^(projects?|academic\s*projects?|personal\s*projects?|key\s*projects?)$/i.test(clean)) {
    return 'projects';
  }
  if (/^(certifications?|certificates?|courses?|training|licenses?\s*&?\s*certifications?|achievements?)$/i.test(clean)) {
    return 'certifications';
  }
  if (/^(summary|profile|objective|career\s*(?:objective|summary)|about\s*me|professional\s*(?:summary|profile))$/i.test(clean)) {
    return 'summary';
  }
  return null;
}

/** Minimal pure-Node DOCX XML extractor (reads word/document.xml from ZIP local file headers). */
function extractDocxText(buffer: Buffer): string {
  let offset = 0;
  const chunks: string[] = [];
  while (offset + 30 <= buffer.length) {
    const sig = buffer.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;
    const compression = buffer.readUInt16LE(offset + 8);
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const fileName = buffer.slice(nameStart, nameStart + nameLen).toString('utf8');
    const dataStart = nameStart + nameLen + extraLen;
    const dataEnd = compSize > 0 ? dataStart + compSize : dataStart;

    if (fileName === 'word/document.xml' && dataEnd <= buffer.length) {
      const raw = buffer.slice(dataStart, dataEnd);
      const xml =
        compression === 0
          ? raw.toString('utf8')
          : compression === 8
            ? zlib.inflateRawSync(raw).toString('utf8')
            : '';
      if (xml) {
        const text = xml
          .replace(/<\/w:p>/g, '\n')
          .replace(/<\/w:tc>/g, ' | ')
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"');
        chunks.push(text);
      }
      break;
    }

    if (compSize === 0) break;
    offset = dataEnd;
  }
  return chunks.join('\n');
}

export async function extractTextFromFile(
  buffer: Buffer,
  fileType: 'pdf' | 'doc' | 'docx'
): Promise<{ text: string; scanned: boolean }> {
  if (fileType === 'pdf') {
    const origInfo = console.info;
    const origWarn = console.warn;
    console.info = () => {};
    console.warn = () => {};
    try {
      const parsed = await pdfParse(buffer);
      const text = (parsed?.text || '').trim();
      const alphaChars = text.replace(/[^a-zA-Z0-9]/g, '').length;
      return { text, scanned: alphaChars < 40 };
    } finally {
      console.info = origInfo;
      console.warn = origWarn;
    }
  }

  if (fileType === 'docx') {
    try {
      const xmlText = extractDocxText(buffer);
      if (xmlText.trim().length > 20) return { text: xmlText, scanned: false };
    } catch {
      /* fallback below */
    }
  }

  // DOC / fallback text extraction
  const rough = buffer
    .toString('utf8')
    .replace(/[^\x20-\x7E\r\n]/g, ' ')
    .replace(/[ \t]{2,}/g, ' ');
  return { text: rough, scanned: rough.replace(/[^a-zA-Z0-9]/g, '').length < 40 };
}

function normalizeLines(text: string): string[] {
  return text
    .replace(/[\u2022\u25CF\u25AA\u27A2\u25BA\u25E6\u2714\u2713]/g, ' • ')
    .split(/\r?\n/)
    .map((l) => l.replace(/\t+/g, ' | ').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);
}

function formatSkillLabel(skill: string): string {
  const map: Record<string, string> = {
    'ui/ux': 'UI/UX',
    'ci/cd': 'CI/CD',
    ai: 'AI',
    aws: 'AWS',
    gcp: 'GCP',
    sql: 'SQL',
    html: 'HTML',
    css: 'CSS',
    php: 'PHP',
    sap: 'SAP',
  };
  if (map[skill]) return map[skill];
  return skill.replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractSkillsFromText(text: string, skillsSectionLines: string[] = []): string[] {
  const lower = text.toLowerCase();
  const found = new Map<string, string>();
  const addSkill = (raw: string) => {
    const clean = raw.replace(/^[-•*\s]+|[-•*\s]+$/g, '').trim();
    if (!clean || clean.length < 2 || clean.length > 36) return;
    const key = clean.toLowerCase();
    if (!found.has(key)) found.set(key, clean);
  };

  for (const skill of SKILL_KEYWORDS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      addSkill(formatSkillLabel(skill));
    }
  }

  for (const line of skillsSectionLines) {
    const stripped = line.replace(/^[A-Za-z\s/&]+:\s*/, '');
    const tokens = stripped.split(/[,|•;]/);
    for (const tok of tokens) {
      const clean = tok.trim();
      if (
        clean.length >= 2 &&
        clean.length <= 34 &&
        clean.split(/\s+/).length <= 4 &&
        !/\d{4}|@|http|years?|experience/i.test(clean)
      ) {
        addSkill(clean);
      }
    }
  }

  return Array.from(found.values());
}

function parseEducationBlock(lines: string[]): ParsedEducation[] {
  const results: ParsedEducation[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextLine = lines[i + 1] || '';
    const combined = `${line} ${nextLine}`;

    let matchedQual = '';
    let matchedLevel = '';
    for (const pat of QUALIFICATION_PATTERNS) {
      pat.regex.lastIndex = 0;
      const m = pat.regex.exec(line);
      if (m) {
        matchedQual = pat.label || m[1].replace(/\s+/g, '');
        matchedLevel = pat.level;
        break;
      }
    }
    if (!matchedQual) continue;

    // Extract years
    const rangeMatch = line.match(DATE_RANGE_REGEX) || combined.match(DATE_RANGE_REGEX);
    let startYear = '';
    let endYear = '';
    if (rangeMatch) {
      const sy = rangeMatch[1].match(/\d{4}/);
      const ey = rangeMatch[2].match(/\d{4}/);
      startYear = sy ? sy[0] : '';
      endYear = ey ? ey[0] : /present|current/i.test(rangeMatch[2]) ? 'Present' : '';
    } else {
      const singleYear = line.match(/\b(19\d{2}|20\d{2})\b/) || nextLine.match(/\b(19\d{2}|20\d{2})\b/);
      if (singleYear) endYear = singleYear[1];
    }

    // Extract percentage or CGPA
    let percentage = '';
    let gradingType: 'CGPA' | 'Percentage' | undefined;
    const pctMatch = combined.match(/(\d{2}(?:\.\d{1,2})?\s*%)/);
    const cgpaMatch = combined.match(/(\d(?:\.\d{1,2})?)\s*(?:\/\s*10)?\s*(?:cgpa|sgpa|gpa)/i);
    if (pctMatch) {
      percentage = pctMatch[1].replace(/\s+/g, '');
      gradingType = 'Percentage';
    } else if (cgpaMatch) {
      percentage = cgpaMatch[1];
      gradingType = 'CGPA';
    }

    // Extract institution (prefer parts separated by | or , or next line if not another degree)
    const parts = line
      .replace(DATE_RANGE_REGEX, '')
      .split(/[|–—]/)
      .map((p) => p.trim())
      .filter(Boolean);

    let institution = '';
    for (const p of parts) {
      if (/\b(school|college|university|institute|polytechnic|academy|vidyalaya)\b/i.test(p)) {
        institution = p;
        break;
      }
    }
    if (!institution && nextLine && /\b(school|college|university|institute|polytechnic)\b/i.test(nextLine)) {
      institution = nextLine.replace(DATE_RANGE_REGEX, '').trim();
    }
    if (!institution && parts.length > 1) {
      institution = parts[1];
    }

    // Extract location if comma-separated after institution
    let location = '';
    if (institution.includes(',')) {
      const instParts = institution.split(',').map((s) => s.trim());
      if (instParts.length >= 2) {
        const last = instParts[instParts.length - 1];
        if (last.length <= 30 && !/\d/.test(last)) {
          location = last;
          institution = instParts.slice(0, -1).join(', ');
        }
      }
    }

    // Extract specialization (e.g. "B.Tech in Computer Science", "B.E. (CSE)", "MBA Finance")
    let specialization = '';
    const specMatch =
      line.match(/\b(?:in|specialization\s*[:\-]?)\s+([A-Za-z&\s]{3,40}?)(?=\s*[|,(–—\d]|$)/i) ||
      line.match(/\(([^()\d]{2,40})\)/);
    if (specMatch) {
      const candidate = specMatch[1].trim();
      if (candidate && !/\b(19|20)\d{2}\b|cgpa|percentage/i.test(candidate)) {
        specialization = candidate;
      }
    }

    const dedupKey = `${matchedQual.toLowerCase()}|${institution.toLowerCase()}|${endYear}`;
    if (!seen.has(dedupKey)) {
      seen.add(dedupKey);
      results.push({
        qualification: matchedQual,
        education_level: matchedLevel,
        specialization: specialization || undefined,
        institution,
        location: location || undefined,
        start_year: startYear,
        end_year: endYear,
        percentage,
        grading_type: gradingType,
      });
    }
  }

  return results;
}

function parseExperienceBlock(lines: string[]): ParsedWorkExperience[] {
  const results: ParsedWorkExperience[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dateMatch = line.match(DATE_RANGE_REGEX);
    if (!dateMatch) continue;

    // Never classify academic/school/marks/project lines as experience
    const context = `${lines[i - 1] || ''} ${line} ${lines[i + 1] || ''}`;
    if (ACADEMIC_ONLY_REGEX.test(line)) {
      continue;
    }
    if (PROJECT_HINT_REGEX.test(lines[i - 1] || '') || PROJECT_HINT_REGEX.test(line)) {
      continue;
    }

    const startDate = dateMatch[1].trim();
    const rawEnd = dateMatch[2].trim();
    const isCurrent = /present|current|till\s*date|ongoing|now|currently\s*working/i.test(rawEnd);
    const endDate = isCurrent ? 'Present' : rawEnd;

    const beforeDate = line.slice(0, dateMatch.index).replace(/[|,\-–—]+$/, '').trim();
    const prevLine = i > 0 && !DATE_RANGE_REGEX.test(lines[i - 1]) && !detectHeading(lines[i - 1]) ? lines[i - 1] : '';
    const prevPrevLine =
      !beforeDate && i > 1 && !DATE_RANGE_REGEX.test(lines[i - 2]) && !detectHeading(lines[i - 2])
        ? lines[i - 2]
        : '';

    let designation = '';
    let companyName = '';

    const candidateText = beforeDate || prevLine;
    const splitParts = candidateText
      .split(/\s*[|@–—]\s*|\s+at\s+|\s+-\s+|\s*,\s*/i)
      .map((s) => s.trim())
      .filter(Boolean);

    if (splitParts.length >= 2) {
      if (DESIGNATION_REGEX.test(splitParts[0])) {
        designation = splitParts[0];
        companyName = splitParts[1];
      } else if (DESIGNATION_REGEX.test(splitParts[1])) {
        companyName = splitParts[0];
        designation = splitParts[1];
      } else {
        designation = splitParts[0];
        companyName = splitParts[1];
      }
    } else if (beforeDate && prevLine) {
      if (DESIGNATION_REGEX.test(prevLine) && !DESIGNATION_REGEX.test(beforeDate)) {
        designation = prevLine;
        companyName = beforeDate;
      } else {
        designation = beforeDate;
        companyName = prevLine;
      }
    } else if (!beforeDate && prevLine && prevPrevLine) {
      if (DESIGNATION_REGEX.test(prevPrevLine) && !DESIGNATION_REGEX.test(prevLine)) {
        designation = prevPrevLine;
        companyName = prevLine;
      } else {
        companyName = prevPrevLine;
        designation = prevLine;
      }
    } else if (candidateText) {
      if (DESIGNATION_REGEX.test(candidateText)) {
        designation = candidateText;
      } else {
        companyName = candidateText;
      }
    }

    // Double-check against academic keywords in extracted company/designation
    if (ACADEMIC_ONLY_REGEX.test(companyName) || ACADEMIC_ONLY_REGEX.test(designation)) {
      continue;
    }

    // Detect employment type
    let employmentType = 'Full-time';
    if (/\bintern(?:ship)?\b/i.test(context)) employmentType = 'Internship';
    else if (/\bpart[\s-]?time\b/i.test(context)) employmentType = 'Part-time';
    else if (/\bcontract(?:or)?\b/i.test(context)) employmentType = 'Contract';
    else if (/\bfreelance\b/i.test(context)) employmentType = 'Freelance';

    // Gather up to 4 description bullet lines and separate achievements
    const descLines: string[] = [];
    const achLines: string[] = [];
    for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
      if (DATE_RANGE_REGEX.test(lines[j])) break;
      if (detectHeading(lines[j])) break;
      const cleanLine = lines[j].replace(/^[•\-*]\s*/, '').trim();
      if (!cleanLine) continue;
      if (/\b(achieved|reduced|increased|improved|awarded|delivered|saved|grew|\d+%)\b/i.test(cleanLine)) {
        achLines.push(cleanLine);
      } else {
        descLines.push(cleanLine);
      }
    }

    // Require at least company or designation evidence
    if (!companyName && !designation) continue;
    if (!DESIGNATION_REGEX.test(context) && !companyName) continue;

    const key = `${companyName.toLowerCase()}|${designation.toLowerCase()}|${startDate.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      results.push({
        company_name: companyName,
        designation,
        employment_type: employmentType,
        start_date: startDate,
        end_date: endDate,
        is_current: isCurrent,
        description: descLines.join(' ').trim(),
        achievements: achLines.join(' ').trim() || undefined,
      });
    }
  }

  return results;
}

function normalizeAndValidateUrl(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/[.,;:!?)\]}>'"]+$/, '')
    .replace(/^[(\[{<'"]+/, '');
  if (!cleaned || cleaned.includes('@')) return null;
  const withProto = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(withProto);
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

function extractProfessionalLinks(text: string): {
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  otherLinks?: string[];
} {
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9._%-]+/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9._-]+/i);

  const linkedinUrl = linkedinMatch ? normalizeAndValidateUrl(linkedinMatch[0]) || undefined : undefined;
  const githubUrl = githubMatch ? normalizeAndValidateUrl(githubMatch[0]) || undefined : undefined;

  const urlCandidates = new Set<string>();
  const rawMatches = text.match(
    /(?:https?:\/\/[^\s<>()]+|(?<![@\w])(?:www\.)?[a-zA-Z0-9-]{2,}\.(?:com|in|io|dev|me|org|net|co|tech|app|ai|xyz)(?:\/[^\s<>()]*)?)/gi
  ) || [];

  for (const m of rawMatches) {
    const normalized = normalizeAndValidateUrl(m);
    if (!normalized) continue;
    const lower = normalized.toLowerCase();
    if (lower.includes('linkedin.com/') || lower.includes('github.com/')) continue;
    if (lower === linkedinUrl?.toLowerCase() || lower === githubUrl?.toLowerCase()) continue;
    urlCandidates.add(normalized);
  }

  const others = Array.from(urlCandidates);
  const portfolioUrl = others[0] || undefined;
  const otherLinks = others.length > 1 ? others.slice(1) : undefined;

  return { linkedinUrl, githubUrl, portfolioUrl, otherLinks };
}

function parseProjectsBlock(lines: string[]): ParsedProject[] {
  const projects: ParsedProject[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/^[•\-*]\s*/, '').trim();
    if (!line || line.length > 90) continue;
    const desc = lines[i + 1] && !detectHeading(lines[i + 1]) ? lines[i + 1].replace(/^[•\-*]\s*/, '') : '';
    projects.push({ title: line.replace(DATE_RANGE_REGEX, '').trim(), description: desc });
    if (desc) i++;
    if (projects.length >= 6) break;
  }
  return projects;
}

function parseCertificationsBlock(lines: string[]): ParsedCertification[] {
  return lines
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter((l) => l.length > 2 && l.length < 120)
    .slice(0, 8)
    .map((name) => ({ name }));
}

export function classifyResumeText(
  text: string,
  scanned = false
): StructuredResumeResult {
  const warnings: string[] = [];
  if (scanned || !text.trim()) {
    return {
      parsing_status: 'scanned',
      fullName: '',
      email: '',
      phone: '',
      work_experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      warnings: [
        'This document appears to be scanned or image-based with no selectable text. Please enter your details manually.',
      ],
    };
  }

  const lines = normalizeLines(text);
  const emailMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/i);
  const phoneMatch = text.match(
    /(?:(?:\+?91|0)[\s-]*)?(?:\d{5}[\s-]*\d{5}|\d{10}|\d{3}[\s-]*\d{3}[\s-]*\d{4})/
  );

  let fullName = '';
  for (const line of lines.slice(0, 6)) {
    const firstSegment = line.split(/\s*[|•–—]\s*/)[0]?.trim() || '';
    if (
      firstSegment.length >= 3 &&
      firstSegment.length <= 45 &&
      !/[@\d]|http|resume|curriculum|vitae/i.test(firstSegment) &&
      !detectHeading(firstSegment) &&
      /^[A-Za-z.'\-\s]+$/.test(firstSegment)
    ) {
      fullName = firstSegment;
      break;
    }
  }

  // Group lines into sections
  const sections: Record<SectionName, string[]> = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
  };

  let currentSection: SectionName = 'header';
  let foundExplicitHeadings = 0;

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 1 && colonIdx < 32) {
      const prefix = line.slice(0, colonIdx).trim();
      const rest = line.slice(colonIdx + 1).trim();
      const inlineHeading = detectHeading(prefix);
      if (inlineHeading) {
        currentSection = inlineHeading;
        foundExplicitHeadings++;
        if (rest) sections[currentSection].push(rest);
        continue;
      }
    }
    const heading = detectHeading(line);
    if (heading) {
      currentSection = heading;
      foundExplicitHeadings++;
      continue;
    }
    sections[currentSection].push(line);
  }

  let education: ParsedEducation[] = [];
  let workExperience: ParsedWorkExperience[] = [];

  if (foundExplicitHeadings > 0) {
    education = parseEducationBlock(sections.education);
    // Also check header/summary if education section was empty (e.g. two-column layout)
    if (education.length === 0) {
      education = parseEducationBlock(lines.filter((l) => ACADEMIC_ONLY_REGEX.test(l)));
    }
    workExperience = parseExperienceBlock(sections.experience);
  } else {
    // Headingless resume fallback: strictly separate academic lines from employment lines
    warnings.push('No clear section headings detected. Please review the classified sections carefully.');
    education = parseEducationBlock(lines);
    const nonAcademicLines = lines.filter(
      (l) => !ACADEMIC_ONLY_REGEX.test(l) && !PROJECT_HINT_REGEX.test(l)
    );
    workExperience = parseExperienceBlock(nonAcademicLines);
  }

  // Final cross-validation: ensure no education institution slipped into work_experience
  const eduInstitutions = new Set(
    education.map((e) => e.institution.toLowerCase()).filter(Boolean)
  );
  workExperience = workExperience.filter((exp) => {
    if (exp.company_name && eduInstitutions.has(exp.company_name.toLowerCase())) {
      return false;
    }
    if (ACADEMIC_ONLY_REGEX.test(exp.company_name) || ACADEMIC_ONLY_REGEX.test(exp.designation)) {
      return false;
    }
    return true;
  });

  // Warn if an experience entry has missing company or designation
  for (const exp of workExperience) {
    if (!exp.company_name || !exp.designation) {
      warnings.push('Some work experience entries are missing a company name or designation. Please review before saving.');
      break;
    }
  }

  const skills = extractSkillsFromText(
    sections.skills.length > 0 ? `${sections.skills.join('\n')}\n${text}` : text,
    sections.skills
  );
  const softSet = new Set(SOFT_SKILL_KEYWORDS.map((s) => formatSkillLabel(s).toLowerCase()));
  const softSkills = skills.filter((s) => softSet.has(s.toLowerCase()));
  const technicalSkills = skills.filter((s) => !softSet.has(s.toLowerCase()));

  const projects = parseProjectsBlock(sections.projects);
  const certifications = parseCertificationsBlock(sections.certifications);

  // Extract links (LinkedIn, GitHub, Portfolio, Other professional links)
  const { linkedinUrl, githubUrl, portfolioUrl, otherLinks } = extractProfessionalLinks(text);

  // Extract location from header lines (City, State / Country or Location: ...)
  let location = '';
  for (const line of lines.slice(0, 8)) {
    const locLabel = line.match(/(?:location|address|city)\s*[:\-]\s*(.+)/i);
    if (locLabel) {
      location = locLabel[1].split('|')[0].trim().slice(0, 60);
      break;
    }
    const cityMatch = line.match(
      /\b(Bengaluru|Bangalore|Chennai|Hyderabad|Mumbai|Pune|Delhi|Noida|Gurugram|Gurgaon|Kolkata|Coimbatore|Kochi|Ahmedabad|Jaipur|Indore|Chandigarh|Remote)\b(?:,\s*[A-Za-z\s]{2,20})?/i
    );
    if (cityMatch) {
      location = cityMatch[0].trim();
      break;
    }
  }

  // Headline: first non-name, non-contact line in header that looks like a role/title
  let headline = '';
  for (const line of sections.header.slice(0, 5)) {
    if (
      line !== fullName &&
      !/@|\d{6,}|http/i.test(line) &&
      line.length >= 4 &&
      line.length <= 80 &&
      DESIGNATION_REGEX.test(line)
    ) {
      headline = line;
      break;
    }
  }
  if (!headline && workExperience[0]?.designation) {
    headline = workExperience[0].designation;
  }

  // Summary from summary section
  const summary = sections.summary.slice(0, 4).join(' ').trim().slice(0, 600);

  // Languages
  const langKeywords = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati', 'French', 'German', 'Spanish'];
  const languages = langKeywords.filter((lang) => new RegExp(`\\b${lang}\\b`, 'i').test(text));

  // Total experience
  let totalExperience = '';
  const expYearsMatch = text.match(/\b(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b/i);
  if (expYearsMatch) {
    totalExperience = `${expYearsMatch[1]} Years`;
  } else if (workExperience.length > 0) {
    let minYear = 9999;
    let maxYear = 0;
    const nowYear = new Date().getFullYear();
    for (const w of workExperience) {
      const sy = w.start_date.match(/\d{4}/);
      const ey = w.is_current ? [String(nowYear)] : w.end_date.match(/\d{4}/);
      if (sy) minYear = Math.min(minYear, Number(sy[0]));
      if (ey) maxYear = Math.max(maxYear, Number(ey[0]));
    }
    if (minYear <= maxYear && minYear < 9999) {
      const yrs = Math.max(1, maxYear - minYear);
      totalExperience = `${yrs} Year${yrs > 1 ? 's' : ''}`;
    }
  } else if (/\bfresher\b/i.test(text)) {
    totalExperience = 'Fresher';
  }

  return {
    parsing_status: 'parsed',
    fullName,
    email: emailMatch?.[1] || '',
    phone: phoneMatch ? phoneMatch[0].replace(/[\s-]/g, '') : '',
    location: location || undefined,
    headline: headline || undefined,
    summary: summary || undefined,
    total_experience: totalExperience || undefined,
    languages: languages.length > 0 ? languages : undefined,
    linkedinUrl,
    githubUrl,
    portfolioUrl,
    otherLinks,
    work_experience: workExperience,
    education,
    skills,
    technicalSkills,
    softSkills,
    projects,
    certifications,
    warnings,
  };
}

