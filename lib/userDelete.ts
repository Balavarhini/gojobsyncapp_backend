import { prisma } from '@/lib/db';

/**
 * Permanently deletes a User and cleanly unlinks or cascades all foreign key dependencies.
 */
export async function deleteUserWithRelations(userId: string) {
  return await prisma.$transaction([
    // Decouple candidate assignments
    prisma.candidate.updateMany({ where: { assignedHrId: userId }, data: { assignedHrId: null } }),
    prisma.candidate.updateMany({ where: { assignedInterviewerId: userId }, data: { assignedInterviewerId: null } }),
    prisma.candidate.updateMany({ where: { assignedSupportId: userId }, data: { assignedSupportId: null } }),
    prisma.candidate.updateMany({ where: { assignedById: userId }, data: { assignedById: null } }),

    // Decouple lead coordinator assignments
    prisma.companyLead.updateMany({ where: { coordinatorId: userId }, data: { coordinatorId: null } }),

    // Delete user logs & notifications
    prisma.notification.deleteMany({ where: { userId } }),
    prisma.auditLog.deleteMany({ where: { userId } }),
    prisma.loginLog.deleteMany({ where: { userId } }),

    // Delete attendance records
    prisma.attendance.deleteMany({ where: { userId } }),

    // Delete interviews conducted
    prisma.interview.deleteMany({ where: { interviewerId: userId } }),

    // Delete HR follow-ups
    prisma.followUp.deleteMany({ where: { hrId: userId } }),

    // Delete tickets and ticket messages
    prisma.ticket.deleteMany({ where: { creatorId: userId } }),
    prisma.ticket.updateMany({ where: { assignedToId: userId }, data: { assignedToId: null } }),
    prisma.ticketMessage.deleteMany({ where: { senderId: userId } }),

    // Delete daily tasks
    prisma.dailyTask.deleteMany({ where: { OR: [{ creatorId: userId }, { assigneeId: userId }] } }),

    // Delete performance reviews
    prisma.performanceReview.deleteMany({ where: { OR: [{ employeeId: userId }, { managerId: userId }] } }),

    // Delete onboarding tasks
    prisma.onboardingTask.deleteMany({ where: { employeeId: userId } }),

    // Delete leave requests
    prisma.leaveRequest.deleteMany({ where: { userId } }),

    // Delete company leads created by DMS
    prisma.companyLead.deleteMany({ where: { dmsId: userId } }),

    // Decouple marketing content tasks
    prisma.contentTask.updateMany({ where: { assignedToId: userId }, data: { assignedToId: null } }),

    // Finally delete the user record
    prisma.user.delete({ where: { id: userId } }),
  ]);
}
