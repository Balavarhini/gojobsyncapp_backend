// Universal Data Cleaners & Formatters
// Prevents raw JSON strings from leaking into the UI across the application

const STATE_CODE_MAP: Record<string, string> = {
  TN: 'Tamil Nadu',
  KA: 'Karnataka',
  KL: 'Kerala',
  AP: 'Andhra Pradesh',
  TS: 'Telangana',
  TG: 'Telangana',
  MH: 'Maharashtra',
  DL: 'Delhi',
  UP: 'Uttar Pradesh',
  MP: 'Madhya Pradesh',
  WB: 'West Bengal',
  GJ: 'Gujarat',
  RJ: 'Rajasthan',
  HR: 'Haryana',
  PB: 'Punjab',
  BR: 'Bihar',
  OR: 'Odisha',
  OD: 'Odisha',
  JH: 'Jharkhand',
  AS: 'Assam',
  UT: 'Uttarakhand',
  UK: 'Uttarakhand',
  HP: 'Himachal Pradesh',
  JK: 'Jammu & Kashmir',
  GA: 'Goa',
  CH: 'Chandigarh',
  PY: 'Puducherry',
};

const COUNTRY_CODE_MAP: Record<string, string> = {
  IN: 'India',
  US: 'United States',
  UK: 'United Kingdom',
  UAE: 'United Arab Emirates',
  AE: 'United Arab Emirates',
  SG: 'Singapore',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
  MY: 'Malaysia',
};

/**
 * Format any location string or object safely. Never outputs raw JSON braces/brackets.
 */
export function cleanLocation(raw: any): string {
  if (!raw) return 'Not specified';
  
  if (typeof raw === 'object' && raw !== null) {
    return formatLocationObject(raw);
  }

  if (typeof raw !== 'string') return String(raw);

  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return formatLocationObject(parsed);
    } catch {
      // Fallback: strip JSON characters
      const stripped = trimmed.replace(/[{}\"\']/g, '').replace(/\w+:/g, '').trim();
      return stripped || 'Not specified';
    }
  }

  // Plain string cleanup
  return trimmed
    .replace(/^["'\[\]{}]+|["'\[\]{}]+$/g, '')
    .replace(/\s*,\s*/g, ', ')
    .trim() || 'Not specified';
}

function formatLocationObject(obj: Record<string, any>): string {
  let city = (obj.city || '').trim();
  let district = (obj.district || '').trim();
  let state = (obj.state || '').trim();
  let country = (obj.country || '').trim();

  // Expand state codes
  if (state && STATE_CODE_MAP[state.toUpperCase()]) {
    state = STATE_CODE_MAP[state.toUpperCase()];
  }

  // Expand country codes
  if (country && COUNTRY_CODE_MAP[country.toUpperCase()]) {
    country = COUNTRY_CODE_MAP[country.toUpperCase()];
  }

  // If city itself contains repeated state/country (e.g. "Budampeta , Kakinada, AP, IN")
  if (city.includes(',')) {
    const cityTokens = city.split(',').map((t: string) => t.trim()).filter(Boolean);
    city = cityTokens[0] || '';
  }

  // Remove redundant district if identical or variant of city
  if (district && (district.toLowerCase() === city.toLowerCase() || district.toLowerCase().startsWith(city.toLowerCase()))) {
    district = '';
  }

  const parts = [city, district, state, country].filter(Boolean);
  
  // Deduplicate
  const uniqueParts: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      uniqueParts.push(part);
    }
  }

  return uniqueParts.join(', ') || 'Not specified';
}

/**
 * Format candidate experience cleanly into human-readable text.
 * Never outputs raw JSON array brackets or empty objects.
 */
export function cleanExperience(raw: any): string {
  if (!raw) return 'Fresher';

  if (Array.isArray(raw)) {
    return formatExperienceArray(raw);
  }

  if (typeof raw !== 'string') return String(raw);

  const trimmed = raw.trim();

  // If already a clean text like "Fresher" or "2 years experience"
  if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) {
    if (trimmed.toLowerCase() === 'student' || trimmed.toLowerCase() === 'na' || trimmed.toLowerCase() === 'none') {
      return 'Fresher';
    }
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return `${trimmed} years experience`;
    }
    return trimmed;
  }

  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) {
        return formatExperienceArray(arr);
      }
    } catch {
      return 'Fresher';
    }
  }

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed);
      return formatSingleExp(obj) || 'Fresher';
    } catch {
      return 'Fresher';
    }
  }

  return 'Fresher';
}

function formatSingleExp(item: Record<string, any>): string {
  if (!item || typeof item !== 'object') return '';
  const role = (item.role || '').trim();
  const company = (item.company || '').trim();
  const isStudent = role.toLowerCase() === 'student' || company.toLowerCase() === 'student';
  const isNA = company.toLowerCase() === 'na' || role.toLowerCase() === 'na';

  if (isStudent && !role && !company) return 'Fresher';
  if (role && company && !isNA && !isStudent) {
    return `${role} at ${company}`;
  }
  if (role && !isStudent) return role;
  if (company && !isNA && !isStudent) return company;

  return '';
}

function calculateTotalYears(arr: any[]): number {
  let minYear = Infinity;
  let maxYear = -Infinity;
  let hasDates = false;
  const currentYear = new Date().getFullYear();

  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const fromStr = String(item.from || '');
    const toStr = String(item.to || '');
    const isCurrent = Boolean(item.current);

    const fromMatch = fromStr.match(/\b(19\d\d|20\d\d)\b/);
    if (fromMatch) {
      const yr = parseInt(fromMatch[1], 10);
      if (yr >= 1970 && yr <= currentYear + 1) {
        if (yr < minYear) minYear = yr;
        hasDates = true;
      }
    }

    if (isCurrent) {
      if (currentYear > maxYear) maxYear = currentYear;
      hasDates = true;
    } else {
      const toMatch = toStr.match(/\b(19\d\d|20\d\d)\b/);
      if (toMatch) {
        const yr = parseInt(toMatch[1], 10);
        if (yr >= 1970 && yr <= currentYear + 1) {
          if (yr > maxYear) maxYear = yr;
          hasDates = true;
        }
      }
    }
  }

  if (hasDates && minYear !== Infinity && maxYear !== -Infinity && maxYear >= minYear) {
    return Math.max(1, maxYear - minYear);
  }
  return 0;
}

function formatExperienceArray(arr: any[]): string {
  if (!arr || arr.length === 0) return 'Fresher';

  const validRoles = arr
    .map(formatSingleExp)
    .filter(Boolean);

  if (validRoles.length === 0) {
    const isStudent = arr.some(item => 
      (item.role || '').toLowerCase().includes('student') || 
      (item.company || '').toLowerCase().includes('student')
    );
    return isStudent ? 'Fresher (Student)' : 'Fresher';
  }

  const totalYears = calculateTotalYears(arr);
  const primary = validRoles[0];

  if (totalYears > 0) {
    if (primary) {
      return `${totalYears}+ Years Exp • ${primary}`;
    }
    return `${totalYears}+ Years Experience`;
  }

  if (validRoles.length > 1) {
    return `${primary} (+${validRoles.length - 1} more)`;
  }
  return primary;
}

export interface ExperienceHistoryItem {
  company: string;
  role: string;
  from?: string;
  to?: string;
  current?: boolean;
}

export function parseExperienceList(raw: any): ExperienceHistoryItem[] {
  if (!raw) return [];
  let arr: any[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) arr = parsed;
      } catch {}
    }
  }

  return arr
    .filter(item => item && typeof item === 'object')
    .map(item => ({
      company: String(item.company || '').trim(),
      role: String(item.role || '').trim(),
      from: item.from ? String(item.from).trim() : undefined,
      to: item.to ? String(item.to).trim() : undefined,
      current: Boolean(item.current),
    }))
    .filter(item => item.company || item.role);
}

/**
 * Format skills array safely. Never outputs raw stringified JSON arrays.
 */
export function cleanSkills(raw: any): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map(s => String(s).trim()).filter(Boolean);
  }
  if (typeof raw !== 'string') return [];

  const trimmed = raw.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map(s => String(s).trim())
          .filter(Boolean)
          .flatMap(s => s.includes(',') && !s.includes('(') ? s.split(',').map(x => x.trim()) : [s]);
      }
    } catch {
      // Fallback regex extraction
    }
  }

  return trimmed
    .split(',')
    .map(s => s.replace(/^["'\[\]{}]+|["'\[\]{}]+$/g, '').trim())
    .filter(Boolean);
}

/**
 * Format education safely. Never outputs raw JSON string.
 */
export function cleanEducation(raw: any): string {
  if (!raw) return 'Not specified';
  if (typeof raw !== 'string') {
    if (Array.isArray(raw) && raw.length > 0) {
      return formatEducationItem(raw[0]);
    }
    return String(raw);
  }

  const trimmed = raw.trim();
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr) && arr.length > 0) {
        return formatEducationItem(arr[0]);
      }
      return 'Not specified';
    } catch {
      return 'Not specified';
    }
  }

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed);
      return formatEducationItem(obj);
    } catch {
      return 'Not specified';
    }
  }

  return trimmed;
}

function formatEducationItem(item: any): string {
  if (!item || typeof item !== 'object') return 'Not specified';
  let degree = (item.degree || item.qualification || item.course || '').trim();
  let institute = (item.institution || item.college || item.school || item.university || '').trim();
  const year = item.year || item.passoutYear || item.to || '';

  // Avoid repeating college name if degree already mentions it
  if (institute && degree.toLowerCase().includes(institute.toLowerCase())) {
    institute = '';
  }

  const parts = [degree, institute].filter(Boolean);
  let res = parts.join(' • ');
  if (year) res += ` (${year})`;
  return res || 'Graduate';
}

export interface EducationHistoryItem {
  degree: string;
  institution: string;
  year?: string;
}

export function parseEducationList(raw: any): EducationHistoryItem[] {
  if (!raw) return [];
  let arr: any[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) arr = parsed;
      } catch {}
    }
  }

  return arr
    .filter(item => item && typeof item === 'object')
    .map(item => ({
      degree: String(item.degree || item.qualification || item.course || '').trim(),
      institution: String(item.institution || item.college || item.school || item.university || '').trim(),
      year: item.year || item.passoutYear || item.to ? String(item.year || item.passoutYear || item.to).trim() : undefined,
    }))
    .filter(item => item.degree || item.institution);
}

/**
 * Format languages safely.
 */
export function cleanLanguages(raw: any): { language: string; proficiency?: string }[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string') return [];

  const trimmed = raw.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map(item => {
          if (typeof item === 'string') return { language: item };
          return {
            language: item.language || item.name || 'Unknown',
            proficiency: item.proficiency || item.level || undefined
          };
        });
      }
    } catch {
      return [];
    }
  }

  return trimmed.split(',').map(s => ({ language: s.trim() })).filter(x => Boolean(x.language));
}

/**
 * Format languages into a clean comma-separated string like 'English (Fluent), Tamil (Fluent)'
 */
export function formatLanguagesString(raw: any): string {
  if (!raw) return 'English';
  
  const list = cleanLanguages(raw);
  if (list && list.length > 0) {
    const formatted = list
      .map(item => item.proficiency ? `${item.language} (${item.proficiency})` : item.language)
      .filter(Boolean)
      .join(', ');
    if (formatted) return formatted;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed.startsWith('[') && !trimmed.startsWith('{')) {
      return trimmed;
    }
  }

  return 'English';
}

/**
 * Format date cleanly into 'MMM D, YYYY'
 */
export function cleanDisplayDate(dateVal: string | Date | null | undefined): string {
  if (!dateVal) return 'Recently';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Parses a structured or plain job description into About, Responsibilities, and Requirements
 */
export function parseJobDescription(desc: string | null | undefined): {
  about: string;
  responsibilities: string[];
  requirements: string[];
} {
  if (!desc) return { about: '', responsibilities: [], requirements: [] };

  const respMarker = 'Responsibilities:';
  const reqMarker = 'Requirements:';

  const respIndex = desc.indexOf(respMarker);
  const reqIndex = desc.indexOf(reqMarker);

  let about = desc;
  let respSection = '';
  let reqSection = '';

  if (respIndex !== -1 && reqIndex !== -1) {
    if (respIndex < reqIndex) {
      about = desc.substring(0, respIndex).trim();
      respSection = desc.substring(respIndex + respMarker.length, reqIndex).trim();
      reqSection = desc.substring(reqIndex + reqMarker.length).trim();
    } else {
      about = desc.substring(0, reqIndex).trim();
      reqSection = desc.substring(reqIndex + reqMarker.length, respIndex).trim();
      respSection = desc.substring(respIndex + respMarker.length).trim();
    }
  } else if (respIndex !== -1) {
    about = desc.substring(0, respIndex).trim();
    respSection = desc.substring(respIndex + respMarker.length).trim();
  } else if (reqIndex !== -1) {
    about = desc.substring(0, reqIndex).trim();
    reqSection = desc.substring(reqIndex + reqMarker.length).trim();
  }

  const cleanList = (text: string) =>
    text
      .split('\n')
      .map(line => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

  return {
    about: about.trim(),
    responsibilities: cleanList(respSection),
    requirements: cleanList(reqSection),
  };
}
