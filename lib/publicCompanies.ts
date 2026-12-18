import { prisma } from '@/lib/db';
import { cleanLocation } from '@/lib/formatters';

export interface PublicCompanyJob {
  id: string;
  title: string;
  location: string;
  experience: string;
  salaryRange: string;
  jobType: string;
}

export interface PublicCompanyItem {
  id: string;
  name: string;
  initial: string;
  industry: string;
  location: string;
  website: string;
  logoUrl: string | null;
  jobsCount: number;
  isVerified: boolean;
  color: string;
}

export interface PublicCompanyDetail extends PublicCompanyItem {
  about: string;
  joinedYear: string;
  jobsList: PublicCompanyJob[];
}

const CARD_COLORS = [
  'from-blue-500 to-cyan-500',
  'from-indigo-500 to-purple-500',
  'from-emerald-500 to-teal-500',
  'from-orange-500 to-red-500',
  'from-pink-500 to-rose-500',
  'from-blue-600 to-indigo-600',
  'from-sky-500 to-blue-600',
  'from-violet-500 to-fuchsia-600',
];

function getInitial(name: string): string {
  const match = name.trim().match(/[A-Za-z0-9]/);
  return match ? match[0].toUpperCase() : 'C';
}

function getColorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return CARD_COLORS[hash % CARD_COLORS.length];
}

function cleanField(val: string | null | undefined, fallback: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed || /^(n\/?a|none|null|undefined|-+)$/i.test(trimmed)) {
    return fallback;
  }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const flat = parsed.map((v) => String(v || '').trim()).filter(Boolean).join(', ');
        return flat || fallback;
      }
      if (parsed && typeof parsed === 'object') {
        if ('city' in parsed || 'state' in parsed || 'country' in parsed || 'district' in parsed) {
          const loc = cleanLocation(parsed);
          return loc !== 'Not specified' ? loc : fallback;
        }
        if (parsed.min !== undefined || parsed.max !== undefined) {
          const unit = parsed.currency || parsed.unit || '';
          const range = [parsed.min, parsed.max].filter((v) => v !== undefined && v !== '').join(' - ');
          return range ? `${range}${unit ? ` ${unit}` : ''}` : fallback;
        }
        const vals = Object.values(parsed).map((v) => String(v || '').trim()).filter(Boolean);
        return vals.join(', ') || fallback;
      }
    } catch {
      const stripped = trimmed.replace(/[{}\[\]"']/g, '').trim();
      return stripped || fallback;
    }
  }
  return trimmed;
}

function cleanPlace(raw: string | null | undefined, fallback = ''): string {
  const res = cleanLocation(raw);
  if (!res || res === 'Not specified' || /^(n\/?a|none|null|undefined|-+)$/i.test(res)) {
    return fallback;
  }
  return res;
}

function cleanWebsite(val: string | null | undefined): string {
  const trimmed = cleanField(val, '');
  if (!trimmed) return '';
  return trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function summarizeLocation(address: string | null | undefined, jobLocations: string[]): string {
  const fromJobs = jobLocations.map((loc) => cleanPlace(loc, '')).find(Boolean);
  if (fromJobs) {
    if (fromJobs.length <= 42) return fromJobs;
    const jobParts = fromJobs.split(',').map((p) => p.trim()).filter(Boolean);
    return jobParts.length >= 2 ? jobParts.slice(-2).join(', ') : `${fromJobs.slice(0, 39)}...`;
  }
  const cleaned = cleanPlace(address, 'India');
  if (cleaned.length <= 42) return cleaned;
  const parts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return parts.slice(-2).join(', ');
  }
  return `${cleaned.slice(0, 39)}...`;
}

interface InternalMergedCompany {
  id: string;
  altIds: string[];
  name: string;
  industry: string;
  address: string;
  website: string;
  logoUrl: string | null;
  about: string;
  isVerified: boolean;
  createdAt: Date;
  jobsMap: Map<string, PublicCompanyJob>;
}

async function fetchMergedCompanies(): Promise<InternalMergedCompany[]> {
  const [employers, clients] = await Promise.all([
    prisma.employer.findMany({
      select: {
        id: true,
        companyName: true,
        industry: true,
        address: true,
        about: true,
        logoUrl: true,
        website: true,
        isVerified: true,
        createdAt: true,
        jobs: {
          where: { status: 'active' },
          select: {
            id: true,
            title: true,
            location: true,
            experience: true,
            salaryRange: true,
            jobType: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.client.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        companyName: true,
        industry: true,
        address: true,
        website: true,
        notes: true,
        createdAt: true,
        requirements: {
          where: { status: 'open' },
          select: {
            id: true,
            title: true,
            location: true,
            experience: true,
            salaryRange: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
  ]);

  const byName = new Map<string, InternalMergedCompany>();

  for (const emp of employers) {
    const name = cleanField(emp.companyName, '');
    if (!name) continue;
    const key = name.toLowerCase();
    const jobsMap = new Map<string, PublicCompanyJob>();
    for (const j of emp.jobs) {
      const jobKey = `${j.title.trim().toLowerCase()}::${j.location.trim().toLowerCase()}`;
      jobsMap.set(jobKey, {
        id: j.id,
        title: j.title,
        location: cleanPlace(j.location, 'India'),
        experience: cleanField(j.experience, 'Any Experience'),
        salaryRange: cleanField(j.salaryRange, 'Competitive'),
        jobType: cleanField(j.jobType, 'Full-time'),
      });
    }

    byName.set(key, {
      id: emp.id,
      altIds: [emp.id],
      name,
      industry: cleanField(emp.industry, 'Corporate & Services'),
      address: cleanField(emp.address, ''),
      website: cleanWebsite(emp.website),
      logoUrl: cleanField(emp.logoUrl, '') || null,
      about: cleanField(emp.about, ''),
      isVerified: emp.isVerified,
      createdAt: emp.createdAt,
      jobsMap,
    });
  }

  for (const cli of clients) {
    const name = cleanField(cli.companyName, '');
    if (!name) continue;
    const key = name.toLowerCase();
    const existing = byName.get(key);

    if (existing) {
      existing.altIds.push(cli.id);
      if (!existing.website) existing.website = cleanWebsite(cli.website);
      if (!existing.address) existing.address = cleanField(cli.address, '');
      if (existing.industry === 'Corporate & Services') {
        existing.industry = cleanField(cli.industry, existing.industry);
      }
      for (const req of cli.requirements) {
        const jobKey = `${req.title.trim().toLowerCase()}::${req.location.trim().toLowerCase()}`;
        if (!existing.jobsMap.has(jobKey)) {
          existing.jobsMap.set(jobKey, {
            id: req.id,
            title: req.title,
            location: cleanPlace(req.location, 'India'),
            experience: cleanField(req.experience, 'Any Experience'),
            salaryRange: cleanField(req.salaryRange, 'Competitive'),
            jobType: 'Full-time',
          });
        }
      }
      continue;
    }

    const jobsMap = new Map<string, PublicCompanyJob>();
    for (const req of cli.requirements) {
      const jobKey = `${req.title.trim().toLowerCase()}::${req.location.trim().toLowerCase()}`;
      jobsMap.set(jobKey, {
        id: req.id,
        title: req.title,
        location: cleanPlace(req.location, 'India'),
        experience: cleanField(req.experience, 'Any Experience'),
        salaryRange: cleanField(req.salaryRange, 'Competitive'),
        jobType: 'Full-time',
      });
    }

    byName.set(key, {
      id: cli.id,
      altIds: [cli.id],
      name,
      industry: cleanField(cli.industry, 'Corporate & Services'),
      address: cleanField(cli.address, ''),
      website: cleanWebsite(cli.website),
      logoUrl: null,
      about: cleanField(cli.notes, ''),
      isVerified: true,
      createdAt: cli.createdAt,
      jobsMap,
    });
  }

  return Array.from(byName.values()).sort((a, b) => {
    if (b.jobsMap.size !== a.jobsMap.size) {
      return b.jobsMap.size - a.jobsMap.size;
    }
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

function toPublicItem(c: InternalMergedCompany): PublicCompanyItem {
  const jobs = Array.from(c.jobsMap.values());
  return {
    id: c.id,
    name: c.name,
    initial: getInitial(c.name),
    industry: c.industry,
    location: summarizeLocation(c.address, jobs.map((j) => j.location)),
    website: c.website,
    logoUrl: c.logoUrl,
    jobsCount: jobs.length,
    isVerified: c.isVerified,
    color: getColorForName(c.name),
  };
}

export async function getPublicCompanies(): Promise<PublicCompanyItem[]> {
  const merged = await fetchMergedCompanies();
  return merged.map(toPublicItem);
}

export async function getPublicCompanyById(idOrSlug: string): Promise<PublicCompanyDetail | null> {
  const merged = await fetchMergedCompanies();
  const decoded = decodeURIComponent(idOrSlug).trim().toLowerCase();

  const match = merged.find(
    (c) =>
      c.id.toLowerCase() === decoded ||
      c.altIds.some((alt) => alt.toLowerCase() === decoded) ||
      c.name.toLowerCase() === decoded
  );

  if (!match) return null;

  const base = toPublicItem(match);
  const jobsList = Array.from(match.jobsMap.values());
  const defaultAbout = `${match.name} is a registered hiring partner on GoJobSync operating in the ${match.industry} sector.`;

  return {
    ...base,
    about: match.about || defaultAbout,
    joinedYear: String(match.createdAt.getFullYear()),
    jobsList,
  };
}
