import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const eventType = body.type || body.event;
    const deployment = body.payload?.deployment || body.deployment || body;

    const projectName = deployment.name || 'Josan Logistics';
    const deploymentUrl = deployment.url ? `https://${deployment.url}` : 'https://josan-logistics.vercel.app';
    const commitMessage = deployment.meta?.githubCommitMessage || deployment.commitMessage || 'Recent commit';
    const commitBranch = deployment.meta?.githubCommitRef || deployment.branch || 'main';
    const commitSha = (deployment.meta?.githubCommitSha || deployment.sha || 'latest').slice(0, 7);

    // 1. Identify which project this deployment belongs to
    let targetProject: any = null;
    try {
      const projects = await prisma.$queryRawUnsafe<any[]>(
        `SELECT id, name, "teamMembers" FROM "Project"`
      );
      targetProject = projects.find(
        p => p.name.toLowerCase().includes(projectName.toLowerCase()) ||
             projectName.toLowerCase().includes(p.name.toLowerCase())
      );
    } catch {
      targetProject = null;
    }

    // 2. Parse assigned team members to send notifications
    let recipientUserIds: string[] = [];
    if (targetProject?.teamMembers) {
      try {
        const members = typeof targetProject.teamMembers === 'string'
          ? JSON.parse(targetProject.teamMembers)
          : targetProject.teamMembers;

        if (Array.isArray(members)) {
          const normalizeStr = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const users = await prisma.user.findMany({
            where: { isActive: true },
            select: { id: true, name: true, email: true }
          });
          recipientUserIds = users
            .filter(u => {
              const uNorm = normalizeStr(u.name);
              return members.some((m: any) => {
                if (m.id && m.id === u.id) return true;
                if (m.email && u.email && m.email.toLowerCase() === u.email.toLowerCase()) return true;
                const mNorm = normalizeStr(m.name);
                if (uNorm === mNorm) return true;
                if (uNorm.length >= 4 && mNorm.includes(uNorm)) return true;
                if (mNorm.length >= 4 && uNorm.includes(mNorm)) return true;
                return false;
              });
            })
            .map(u => u.id);
        }
      } catch (err) {
        console.error('Failed to parse project team for Vercel notification:', err);
      }
    }

    // If specific team members not found, notify all active tech users
    if (recipientUserIds.length === 0) {
      const techUsers = await prisma.user.findMany({
        where: { role: { in: ['tech', 'developer'] }, isActive: true },
        select: { id: true }
      });
      recipientUserIds = techUsers.map(u => u.id);
    }

    // 3. Handle Build Error
    if (eventType === 'deployment.error' || eventType === 'deployment.failed' || body.status === 'error') {
      const errorMsg = body.error?.message || body.errorMessage || 'Build compilation or bundling failed on Vercel';

      // Create notification for assigned developers (Dharani, Bala Varshini, etc.)
      const notifData = recipientUserIds.map(uid => ({
        userId: uid,
        title: `🚨 Vercel Build Failed: ${targetProject?.name || projectName}`,
        message: `Commit "${commitMessage}" on branch ${commitBranch} failed to build: ${errorMsg}. Check logs immediately.`,
        type: 'error',
        link: '/crm/tech/my-workspace?tab=dev_console',
      }));

      if (notifData.length > 0) {
        await prisma.notification.createMany({ data: notifData });
      }

      return NextResponse.json({
        success: true,
        event: 'build_error_notified',
        notifiedUsersCount: notifData.length,
      });
    }

    // 4. Handle Build Success / Ready
    if (eventType === 'deployment.succeeded' || eventType === 'deployment.ready' || body.status === 'ready') {
      const notifData = recipientUserIds.map(uid => ({
        userId: uid,
        title: `🚀 Vercel Live: ${targetProject?.name || projectName} Deployed Successfully`,
        message: `Commit "${commitMessage}" on branch ${commitBranch} (#${commitSha}) is live on ${deploymentUrl}`,
        type: 'success',
        link: '/crm/tech/my-workspace?tab=dev_console',
      }));

      if (notifData.length > 0) {
        await prisma.notification.createMany({ data: notifData });
      }

      return NextResponse.json({
        success: true,
        event: 'build_ready_notified',
        notifiedUsersCount: notifData.length,
      });
    }

    return NextResponse.json({ success: true, event: eventType || 'acknowledged' });
  } catch (error: any) {
    console.error('Vercel Webhook error:', error);
    return NextResponse.json({ error: error.message || 'Webhook processing failed' }, { status: 500 });
  }
}

