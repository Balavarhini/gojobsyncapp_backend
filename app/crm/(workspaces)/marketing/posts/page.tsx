export const dynamic = 'force-dynamic';

import { prisma } from "@/lib/db";
import PostsClient from "./PostsClient";

export default async function PostsPage() {
  const [posts, users, reelCount, creativeCount, queueCount, taskCount] = await Promise.all([
    prisma.marketingPost.findMany({
      orderBy: { createdAt: 'desc' }
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, designation: true, role: true },
      orderBy: { name: 'asc' }
    }),
    prisma.marketingReel.count().catch(() => 0),
    prisma.marketingCreative.count().catch(() => 0),
    prisma.publishingQueue.count().catch(() => 0),
    prisma.dailyTask.count().catch(() => 0),
  ]);

  const counts = {
    posts: posts.length,
    reels: reelCount,
    creatives: creativeCount,
    publishing: queueCount,
    tasks: taskCount,
  };

  return <PostsClient posts={posts} users={users} counts={counts} />;
}
