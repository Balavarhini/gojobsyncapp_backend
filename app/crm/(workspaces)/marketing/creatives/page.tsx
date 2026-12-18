export const dynamic = 'force-dynamic';

import { prisma } from "@/lib/db";
import CreativesClient from "./CreativesClient";

export default async function CreativesPage() {
  const [creatives, users, postCount, reelCount, queueCount, taskCount] = await Promise.all([
    prisma.marketingCreative.findMany({
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, designation: true, role: true },
      orderBy: { name: 'asc' }
    }),
    prisma.marketingPost.count().catch(() => 0),
    prisma.marketingReel.count().catch(() => 0),
    prisma.publishingQueue.count().catch(() => 0),
    prisma.dailyTask.count().catch(() => 0),
  ]);

  const counts = {
    posts: postCount,
    reels: reelCount,
    creatives: creatives.length,
    publishing: queueCount,
    tasks: taskCount,
  };

  return <CreativesClient creatives={creatives} users={users} counts={counts} />;
}
