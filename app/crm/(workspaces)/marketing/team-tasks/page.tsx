export const dynamic = 'force-dynamic';

import { prisma } from "@/lib/db";
import TeamTasksClient from "./TeamTasksClient";

export default async function TeamTasksPage() {
  const [tasks, users, postCount, reelCount, creativeCount, queueCount] = await Promise.all([
    prisma.dailyTask.findMany({
      include: {
        creator: {
          select: { id: true, name: true, email: true, designation: true, role: true }
        },
        assignee: {
          select: { id: true, name: true, email: true, designation: true, role: true }
        }
      },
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
    prisma.publishingQueue.count().catch(() => 0),
  ]);

  const counts = {
    posts: postCount,
    reels: reelCount,
    creatives: creativeCount,
    publishing: queueCount,
    tasks: tasks.length,
  };

  return <TeamTasksClient initialTasks={tasks} users={users} counts={counts} />;
}

