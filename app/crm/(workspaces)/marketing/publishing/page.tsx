export const dynamic = 'force-dynamic';

import { prisma } from "@/lib/db";
import PublishingClient from "./PublishingClient";

export default async function PublishingPage() {
  const [queue, users, postCount, reelCount, creativeCount, taskCount] = await Promise.all([
    prisma.publishingQueue.findMany({
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, designation: true, role: true },
      orderBy: { name: 'asc' }
    }),
    prisma.marketingPost.count().catch(() => 0),
    prisma.marketingReel.count().catch(() => 0),
    prisma.marketingCreative.count().catch(() => 0),
    prisma.dailyTask.count().catch(() => 0),
  ]);

  const counts = {
    posts: postCount,
    reels: reelCount,
    creatives: creativeCount,
    publishing: queue.length,
    tasks: taskCount,
  };

  return <PublishingClient queue={queue} users={users} counts={counts} />;
}
