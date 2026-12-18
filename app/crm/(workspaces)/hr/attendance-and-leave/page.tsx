export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import AttendanceClient from "./AttendanceClient";

export default async function AttendancePage() {
  const todayStr = new Date().toISOString().split("T")[0];

  const employees = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' }
  });

  const todayAttendance = await prisma.attendance.findMany({
    where: { date: todayStr }
  });

  const pendingLeaves = await prisma.leaveRequest.findMany({
    where: { status: "pending" },
    include: { user: true },
    orderBy: { createdAt: 'desc' }
  });

  return <AttendanceClient employees={employees} todayAttendance={todayAttendance} pendingLeaves={pendingLeaves} />;
}

