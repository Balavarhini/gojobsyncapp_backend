// GET /api/mobile/jobs?q=&location=&page=1&limit=20   (public)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { JOB_SELECT, toMobileJob } from '@/lib/mobileBridge';

export const dynamic = 'force-dynamic';

const CATEGORY_KEYWORDS: Record<string, { industries: string[]; terms: string[] }> = {
  it: {
    industries: ['information technology', 'it services', 'it &', 'software', 'tech', 'saas', 'fintech', 'edtech', 'internet'],
    terms: ['software', 'developer', 'react', 'node', 'python', 'java', 'full stack', 'frontend', 'backend', 'devops', 'cloud', 'it technician', 'it support', 'data analyst', 'qa engineer', 'ui/ux'],
  },
  sales: {
    industries: ['sales', 'retail', 'business development', 'marketing', 'e-commerce'],
    terms: ['sales', 'business development', 'account executive', 'bdm', 'bde', 'inside sales', 'retail', 'crm'],
  },
  engineering: {
    industries: ['engineering', 'manufacturing', 'mechanical', 'civil', 'electrical', 'construction', 'automotive'],
    terms: ['mechanical', 'civil', 'electrical', 'manufacturing', 'autocad', 'cad', 'production', 'quality engineer', 'site engineer'],
  },
  healthcare: {
    industries: ['healthcare', 'medical', 'pharma', 'hospital', 'biotech'],
    terms: ['healthcare', 'medical', 'nurse', 'pharma', 'clinical', 'hospital', 'doctor', 'lab'],
  },
  logistics: {
    industries: ['logistics', 'supply chain', 'transport', 'warehouse', 'shipping', 'operations'],
    terms: ['logistics', 'supply chain', 'warehouse', 'procurement', 'dispatch', 'fleet', 'inventory', 'operations'],
  },
  finance: {
    industries: ['finance', 'banking', 'accounting', 'fintech', 'insurance', 'audit'],
    terms: ['finance', 'accountant', 'accounts', 'audit', 'tax', 'gst', 'banking', 'financial', 'tally'],
  },
};

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim();
    const location = (sp.get('location') || '').trim();
    const category = (sp.get('category') || '').trim();
    const industry = (sp.get('industry') || '').trim();
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(sp.get('limit') || '20', 10) || 20));

    const and: any[] = [{ status: 'open' }];
    if (q) {
      and.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { skills: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { client: { companyName: { contains: q, mode: 'insensitive' } } },
          { client: { industry: { contains: q, mode: 'insensitive' } } },
        ],
      });
    }
    if (location) and.push({ location: { contains: location, mode: 'insensitive' } });
    if (industry && industry !== 'Any') {
      and.push({ client: { industry: { contains: industry, mode: 'insensitive' } } });
    }
    if (category) {
      const key = category.toLowerCase();
      if (key === 'remote') {
        and.push({
          OR: [
            { location: { contains: 'remote', mode: 'insensitive' } },
            { description: { contains: 'remote', mode: 'insensitive' } },
          ],
        });
      } else if (key === 'fresher') {
        and.push({
          OR: [
            { experience: { contains: 'fresher', mode: 'insensitive' } },
            { experience: { contains: '0', mode: 'insensitive' } },
            { title: { contains: 'fresher', mode: 'insensitive' } },
            { title: { contains: 'intern', mode: 'insensitive' } },
            { title: { contains: 'trainee', mode: 'insensitive' } },
          ],
        });
      } else {
        const cfg = CATEGORY_KEYWORDS[key];
        if (cfg) {
          and.push({
            OR: [
              ...cfg.industries.map((ind) => ({ client: { industry: { contains: ind, mode: 'insensitive' } } })),
              ...cfg.terms.map((term) => ({ title: { contains: term, mode: 'insensitive' } })),
              ...cfg.terms.map((term) => ({ skills: { contains: term, mode: 'insensitive' } })),
            ],
          });
        } else {
          and.push({ client: { industry: { contains: category, mode: 'insensitive' } } });
        }
      }
    }
    const where = { AND: and };

    const [rows, total] = await Promise.all([
      prisma.jobRequirement.findMany({
        where, select: JOB_SELECT, orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit, take: limit,
      }),
      prisma.jobRequirement.count({ where }),
    ]);

    return NextResponse.json({
      jobs: rows.map(toMobileJob),
      page, limit, total, hasMore: page * limit < total,
    });
  } catch (e) {
    console.error('mobile jobs list error', e);
    return NextResponse.json({ error: 'Failed to load jobs' }, { status: 500 });
  }
}
