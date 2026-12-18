export const dynamic = 'force-dynamic';

import { prisma } from "@/lib/db";
import ReelsClient from "./ReelsClient";

export default async function ReelsPage() {
  const [reels, users, postCount, creativeCount, queueCount, taskCount] = await Promise.all([
    prisma.marketingReel.findMany({
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, designation: true, role: true },
      orderBy: { name: 'asc' }
    }),
    prisma.marketingPost.count().catch(() => 0),
    prisma.marketingCreative.count().catch(() => 0),
    prisma.publishingQueue.count().catch(() => 0),
    prisma.dailyTask.count().catch(() => 0),
  ]);

  const counts = {
    posts: postCount,
    reels: reels.length,
    creatives: creativeCount,
    publishing: queueCount,
    tasks: taskCount,
  };

  return <ReelsClient reels={reels} users={users} counts={counts} />;
}
