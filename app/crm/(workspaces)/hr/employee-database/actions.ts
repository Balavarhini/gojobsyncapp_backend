"use server";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { sendEmployeeWelcomeEmail } from "@/lib/employeeEmail";
import bcrypt from "bcryptjs";

import { CRM_HIERARCHY } from "@/lib/crmHierarchy";

export async function createEmployee(data: any) {
  const passwordStr = data.password && data.password.trim() !== "" ? data.password : "Password123!";
  const hashedPassword = await bcrypt.hash(passwordStr, 10);
  
  const departmentEntry = Object.entries(CRM_HIERARCHY).find(([key, val]) => val.label === data.department);
  const assignedRole = departmentEntry ? departmentEntry[0] : "employee";

  const newUser = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
      role: assignedRole,
      designation: data.designation,
      team: data.team,
      department: data.department,
      phone: data.phone || "",
      autoLogoutEnabled: data.autoLogoutEnabled || false,
      autoLogoutMinutes: data.autoLogoutMinutes !== undefined ? parseInt(data.autoLogoutMinutes, 10) || 2 : 2,
      shiftStartTime: data.shiftStartTime || '09:30',
      shiftEndTime: data.shiftEndTime || '18:30',
      gracePeriodMinutes: data.gracePeriodMinutes !== undefined ? parseInt(data.gracePeriodMinutes, 10) || 15 : 15,
    }
  });

  // Automatically queue for Onboarding (Assign basic tasks)
  const defaultTasks = [
    "Create Corporate Email ID",
    "Issue Laptop and ID Card",
    "Collect Bank Details for Payroll",
    "Sign NDA and Offer Letter"
  ];

  await (prisma as any).onboardingTask.createMany({
    data: defaultTasks.map(task => ({
      employeeId: newUser.id,
      taskName: task
    }))
  });

  // Send official employee welcome email with credentials & shift timings
  try {
    await sendEmployeeWelcomeEmail({
      name: newUser.name,
      email: newUser.email,
      password: passwordStr,
      role: newUser.role,
      designation: newUser.designation,
      department: newUser.department,
      team: newUser.team,
      shiftStartTime: newUser.shiftStartTime || '09:30',
      shiftEndTime: newUser.shiftEndTime || '18:30',
      gracePeriodMinutes: newUser.gracePeriodMinutes ?? 15,
      autoLogoutEnabled: newUser.autoLogoutEnabled ?? false,
      autoLogoutMinutes: newUser.autoLogoutMinutes ?? 2,
    });
  } catch (err) {
    console.error('Failed to dispatch employee welcome email from HR action:', err);
  }

  revalidatePath("/crm/hr/employee-database");
  revalidatePath("/crm/hr/onboarding");
  revalidatePath("/crm/hr/hr-dashboard");
}

export async function updateEmployeeStatus(userId: string, isActive: boolean) {
  await prisma.user.update({
    where: { id: userId },
    data: { isActive }
  });
  revalidatePath("/crm/hr/employee-database");
}
