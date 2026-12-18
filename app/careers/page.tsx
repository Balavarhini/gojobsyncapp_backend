import { prisma } from '@/lib/db';
import CareersClient from './CareersClient';

export const dynamic = 'force-dynamic';

export default async function CareersPage() {
  // Fetch open jobs with client relation included in a single fast indexed query
  const [reqs, adBanner] = await Promise.all([
    prisma.jobRequirement.findMany({ 
      where: { status: 'open' },
      include: { client: true },
      orderBy: { createdAt: 'desc' },
      take: 120,
    }),
    prisma.adBanner.findFirst({ where: { isActive: true } }),
  ]);

  const enrichedJobs = reqs.map((r: any) => {
    let parsedSkills: string[] = [];
    if (Array.isArray(r.skills)) {
      parsedSkills = r.skills;
    } else if (typeof r.skills === 'string') {
      const trimmed = r.skills.trim();
      if (trimmed.startsWith('[')) {
        try {
          parsedSkills = JSON.parse(trimmed);
        } catch {
          parsedSkills = trimmed.replace(/[\[\]"]/g, '').split(',').map((s: string) => s.trim()).filter(Boolean);
        }
      } else {
        parsedSkills = trimmed.replace(/[\[\]"]/g, '').split(',').map((s: string) => s.trim()).filter(Boolean);
      }
    }

    return {
      ...r,
      skills: parsedSkills,
      client: r.client || null,
    };
  });

  const catCount: Record<string, number> = {};
  enrichedJobs.forEach((j: any) => {
    const ind = j.client?.industry || 'Other';
    catCount[ind] = (catCount[ind] || 0) + 1;
  });
  
  const categories = Object.entries(catCount).map(([industry, count]) => ({ industry, count }));

  // Convert dates and complex objects to simple JSON objects to pass safely to Client Component
  const safeJobs = JSON.parse(JSON.stringify(enrichedJobs));
  const safeCategories = JSON.parse(JSON.stringify(categories));
  const safeAdBanner = JSON.parse(JSON.stringify(adBanner));

  return (
    <CareersClient 
      initialJobs={safeJobs} 
      initialCategories={safeCategories} 
      initialAd={safeAdBanner} 
    />
  );
}
