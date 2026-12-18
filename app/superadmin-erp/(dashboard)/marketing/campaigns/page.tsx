export const dynamic = 'force-dynamic';

import React from 'react';
import { prisma } from '@/lib/db';
import SuperAdminMarketingHub from '@/components/marketing/SuperAdminMarketingHub';

export const metadata = {
  title: 'Marketing Operations & Campaigns | GoJobSync SuperAdmin',
  description: 'Track SEO, Social Media, Creatives, Reels, and Marketing Campaigns created by team members.',
};

export default async function MarketingCampaignsPage() {
  const [
    posts,
    creatives,
    reels,
    publishing,
    campaigns,
    tasks,
    users
  ] = await Promise.all([
    prisma.marketingPost.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    }).catch(() => []),

    prisma.marketingCreative.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    }).catch(() => []),

    prisma.marketingReel.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    }).catch(() => []),

    prisma.publishingQueue.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    }).catch(() => []),

    prisma.marketingCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100
    }).catch(() => []),

    prisma.dailyTask.findMany({
      include: {
        creator: {
          select: { id: true, name: true, email: true, designation: true, role: true }
        },
        assignee: {
          select: { id: true, name: true, email: true, designation: true, role: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    }).catch(() => []),

    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, designation: true, role: true },
      orderBy: { name: 'asc' }
    }).catch(() => [])
  ]);

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 max-w-7xl mx-auto w-full">
      <SuperAdminMarketingHub
        initialPosts={JSON.parse(JSON.stringify(posts))}
        initialCreatives={JSON.parse(JSON.stringify(creatives))}
        initialReels={JSON.parse(JSON.stringify(reels))}
        initialPublishing={JSON.parse(JSON.stringify(publishing))}
        initialCampaigns={JSON.parse(JSON.stringify(campaigns))}
        initialTasks={JSON.parse(JSON.stringify(tasks))}
        users={JSON.parse(JSON.stringify(users))}
      />
    </div>
  );
}
