export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import PerformanceReviewsClient from "./PerformanceReviewsClient";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { redirect } from "next/navigation";

export default async function PerformanceReviewsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) redirect("/crm");

  let currentManagerId = "";
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "gojobsync_jwt_secret_2024_secure");
    const { payload } = await jwtVerify(token, secret);
    currentManagerId = (payload.userId || payload.id) as string;
  } catch (err) {
    redirect("/crm");
  }

  const employees = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  });

  // @ts-nocheck
  const reviews = await (prisma as any).performanceReview.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      manager: true
    }
  });

  return <PerformanceReviewsClient employees={employees} reviews={reviews} currentManagerId={currentManagerId} />;
}

