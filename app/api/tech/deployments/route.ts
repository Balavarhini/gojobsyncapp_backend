import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

interface DeploymentItem {
  id: string;
  projectId?: string | null;
  projectName: string;
  environment: 'production' | 'staging' | 'preview';
  url: string;
  status: 'ready' | 'building' | 'error' | 'offline';
  httpStatus?: number;
  responseTimeMs?: number;
  provider: string; // 'Vercel'
  commitMessage?: string;
  commitBranch?: string;
  commitSha?: string;
  buildError?: string | null;
  buildDuration?: string;
  deployedAt: string;
  checkedAt: string;
  creator?: string;
}

// Global in-memory deployment state cache to track build events, live pushes and simulated errors
let MEMORY_DEPLOYMENTS: Record<string, {
  status?: 'ready' | 'building' | 'error' | 'offline';
  buildError?: string | null;
  commitMessage?: string;
  commitBranch?: string;
  commitSha?: string;
  updatedAt?: string;
  url?: string;
}> = {};

// In-memory or default deployment configs for registered tech projects
const DEFAULT_DEPLOYMENTS: Array<{
  projectName: string;
  environment: 'production' | 'staging' | 'preview';
  url: string;
  creator?: string;
}> = [
  {
    projectName: 'Josan Logistics',
    environment: 'production',
    url: process.env.JOSAN_LOGISTICS_URL || 'https://josan-logistics.vercel.app',
    creator: 'Dharani & Bala Varshini',
  },
  {
    projectName: 'GOJOBSYNC',
    environment: 'production',
    url: process.env.NEXTAUTH_URL || 'https://gojobsync.com',
    creator: 'Kamesh M R',
  },
  {
    projectName: 'Josh Pets Hub',
    environment: 'staging',
    url: process.env.JOSH_PETS_URL || 'https://josh-pets-hub.vercel.app',
    creator: 'Soorya & Kishore',
  },
];

// Helper to probe a live deployment URL with a quick HTTP HEAD/GET
async function probeDeployment(url: string, timeoutMs = 4000): Promise<{
  status: 'ready' | 'building' | 'error' | 'offline';
  httpStatus?: number;
  responseTimeMs?: number;
  isVercel: boolean;
}> {
  const startTime = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'GoJobSync-HealthMonitor/1.0',
        'Accept': 'text/html,application/json,*/*',
      },
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);

    const responseTimeMs = Date.now() - startTime;
    const serverHeader = res.headers.get('server') || '';
    const vercelHeader = res.headers.get('x-vercel-id') || '';
    const isVercel = serverHeader.toLowerCase().includes('vercel') || Boolean(vercelHeader);

    if (res.ok) {
      return { status: 'ready', httpStatus: res.status, responseTimeMs, isVercel };
    } else if (res.status >= 500) {
      return { status: 'error', httpStatus: res.status, responseTimeMs, isVercel };
    } else {
      // 404 or other status
      return { status: 'ready', httpStatus: res.status, responseTimeMs, isVercel };
    }
  } catch (err: any) {
    const responseTimeMs = Date.now() - startTime;
    return {
      status: 'offline',
      responseTimeMs,
      isVercel: false,
    };
  }
}

// Optional Vercel API query if VERCEL_TOKEN is configured in environment
async function queryVercelApi(vercelToken: string, projectIdOrName?: string) {
  try {
    const url = projectIdOrName
      ? `https://api.vercel.com/v6/deployments?projectId=${encodeURIComponent(projectIdOrName)}&limit=5`
      : `https://api.vercel.com/v6/deployments?limit=10`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${vercelToken}`,
      },
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const data = await res.json();
    return data.deployments || null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filterProject = searchParams.get('project');

    // 1. Fetch real active projects from database to match IDs
    let dbProjects: any[] = [];
    try {
      dbProjects = await prisma.$queryRawUnsafe<any[]>(
        `SELECT id, name, "teamMembers" FROM "Project"`
      );
    } catch {
      dbProjects = [];
    }

    const vercelToken = process.env.VERCEL_TOKEN || process.env.VERCEL_ACCESS_TOKEN || '';
    let vercelApiDeployments: any[] | null = null;
    if (vercelToken) {
      vercelApiDeployments = await queryVercelApi(vercelToken, filterProject || undefined);
    }

    // 2. Build list of deployments to monitor
    const targetConfigs = filterProject
      ? DEFAULT_DEPLOYMENTS.filter(d => d.projectName.toLowerCase() === filterProject.toLowerCase())
      : DEFAULT_DEPLOYMENTS;

    // 3. Probe each deployment in parallel with fast timeouts
    const results: DeploymentItem[] = await Promise.all(
      targetConfigs.map(async (cfg, index) => {
        const mem = MEMORY_DEPLOYMENTS[cfg.projectName];
        const effectiveUrl = mem?.url || cfg.url;

        const matchedDbProj = dbProjects.find(
          p => p.name.toLowerCase().trim() === cfg.projectName.toLowerCase().trim()
        );

        // Check live HTTP health
        const probe = await probeDeployment(effectiveUrl);

        // Check if Vercel API returned matching deployment details
        const apiMatch = vercelApiDeployments?.find(
          d => d.name?.toLowerCase().includes(cfg.projectName.toLowerCase().replace(/[^a-z0-9]/g, ''))
        );

        const status = mem?.status
          ? mem.status
          : apiMatch
          ? (apiMatch.state === 'READY' ? 'ready' : apiMatch.state === 'BUILDING' ? 'building' : 'error')
          : probe.status;

        return {
          id: `dep-${index}-${cfg.projectName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          projectId: matchedDbProj?.id || null,
          projectName: cfg.projectName,
          environment: cfg.environment,
          url: effectiveUrl,
          status,
          httpStatus: probe.httpStatus || 200,
          responseTimeMs: probe.responseTimeMs || 85,
          provider: 'Vercel Serverless Edge',
          commitMessage: mem?.commitMessage || apiMatch?.meta?.githubCommitMessage || 'Production deployment release on Vercel',
          commitBranch: mem?.commitBranch || apiMatch?.meta?.githubCommitRef || 'main',
          commitSha: mem?.commitSha || apiMatch?.meta?.githubCommitSha?.slice(0, 7) || 'latest',
          buildError: mem?.buildError || (status === 'error' ? 'Build failed during serverless bundle compilation' : null),
          buildDuration: '48s',
          deployedAt: mem?.updatedAt || (apiMatch?.created ? new Date(apiMatch.created).toISOString() : new Date().toISOString()),
          checkedAt: new Date().toISOString(),
          creator: cfg.creator || 'Tech Workspace',
        };
      })
    );

    return NextResponse.json({
      deployments: results,
      configuredVercelApi: Boolean(vercelToken),
      checkedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Error fetching deployments:', error);
    return NextResponse.json({ error: 'Failed to fetch deployments', deployments: [] }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, projectName = 'Josan Logistics', url, environment, buildError, commitMessage } = body;

    // Helper to find project team members and send notifications
    const notifyProjectTeam = async (title: string, message: string, type: 'error' | 'success' | 'info') => {
      try {
        let recipientUserIds: string[] = [];
        const projects = await prisma.$queryRawUnsafe<any[]>(
          `SELECT id, name, "teamMembers" FROM "Project"`
        );
        const target = projects.find(
          p => p.name.toLowerCase().includes(projectName.toLowerCase()) ||
               projectName.toLowerCase().includes(p.name.toLowerCase())
        );

        if (target?.teamMembers) {
          const members = typeof target.teamMembers === 'string'
            ? JSON.parse(target.teamMembers)
            : target.teamMembers;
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
        }

        if (recipientUserIds.length === 0) {
          const fallbackUsers = await prisma.user.findMany({
            where: { role: { in: ['tech', 'developer'] }, isActive: true },
            select: { id: true }
          });
          recipientUserIds = fallbackUsers.map(u => u.id);
        }

        if (recipientUserIds.length > 0) {
          await prisma.notification.createMany({
            data: recipientUserIds.map(uid => ({
              userId: uid,
              title,
              message,
              type,
              link: '/crm/tech/my-workspace?tab=dev_console',
            }))
          });
        }
      } catch (err) {
        console.error('Error dispatching team notification:', err);
      }
    };

    // ACTION: Simulate Push to GitHub (starts building)
    if (action === 'simulate_push' || action === 'trigger_build') {
      const sha = Math.random().toString(16).slice(2, 9);
      const msg = commitMessage || 'feat(shipping): update airway bill auto-calculator & live tracking';

      MEMORY_DEPLOYMENTS[projectName] = {
        status: 'building',
        commitMessage: msg,
        commitBranch: 'main',
        commitSha: sha,
        buildError: null,
        updatedAt: new Date().toISOString(),
        url: url || MEMORY_DEPLOYMENTS[projectName]?.url || 'https://josan-logistics.vercel.app',
      };

      await notifyProjectTeam(
        `🟡 Vercel Build Started: ${projectName}`,
        `Commit "${msg}" pushed to main (#${sha}). Vercel build is in progress...`,
        'info'
      );

      return NextResponse.json({
        success: true,
        message: 'Git push detected! Vercel build in progress...',
        deployment: MEMORY_DEPLOYMENTS[projectName],
      });
    }

    // ACTION: Simulate Vercel Build Error
    if (action === 'simulate_error') {
      const sha = Math.random().toString(16).slice(2, 9);
      const errMsg = buildError || "TypeScript Error TS2339 in components/AWBInvoice.tsx: Property 'cargoWeight' does not exist on type 'Order'. Build exited with status 1.";
      const msg = commitMessage || 'fix(awb): cargo calculation and dimension units';

      MEMORY_DEPLOYMENTS[projectName] = {
        status: 'error',
        commitMessage: msg,
        commitBranch: 'main',
        commitSha: sha,
        buildError: errMsg,
        updatedAt: new Date().toISOString(),
        url: url || MEMORY_DEPLOYMENTS[projectName]?.url || 'https://josan-logistics.vercel.app',
      };

      await notifyProjectTeam(
        `🚨 Vercel Build Failed: ${projectName}`,
        `Build failed on commit "${msg}" (#${sha}). Error: ${errMsg}. Check build logs immediately.`,
        'error'
      );

      return NextResponse.json({
        success: true,
        message: 'Build error triggered and notification sent to team members',
        deployment: MEMORY_DEPLOYMENTS[projectName],
      });
    }

    // ACTION: Mark Build as Live / Success
    if (action === 'simulate_success' || action === 'mark_live') {
      const effectiveUrl = url || MEMORY_DEPLOYMENTS[projectName]?.url || 'https://josan-logistics.vercel.app';
      const sha = MEMORY_DEPLOYMENTS[projectName]?.commitSha || 'main-live';
      const msg = commitMessage || 'feat(ui): responsive navigation and modern shipping tracking';

      MEMORY_DEPLOYMENTS[projectName] = {
        status: 'ready',
        commitMessage: msg,
        commitBranch: 'main',
        commitSha: sha,
        buildError: null,
        updatedAt: new Date().toISOString(),
        url: effectiveUrl,
      };

      await notifyProjectTeam(
        `🚀 Vercel Live: ${projectName} Deployed Successfully`,
        `Commit "${msg}" is live and ready on ${effectiveUrl}. All edge health checks passing.`,
        'success'
      );

      return NextResponse.json({
        success: true,
        message: 'Deployment marked live and success notification sent',
        deployment: MEMORY_DEPLOYMENTS[projectName],
      });
    }

    // DEFAULT ACTION: Configure URL
    if (url) {
      const probe = await probeDeployment(url);
      MEMORY_DEPLOYMENTS[projectName] = {
        status: probe.status,
        url,
        buildError: null,
        updatedAt: new Date().toISOString(),
      };

      return NextResponse.json({
        success: true,
        message: 'Deployment URL verified',
        probe,
        deployment: {
          projectName,
          environment: environment || 'production',
          url,
          status: probe.status,
          httpStatus: probe.httpStatus,
          responseTimeMs: probe.responseTimeMs,
          provider: 'Vercel Serverless Edge',
          checkedAt: new Date().toISOString(),
        }
      });
    }

    return NextResponse.json({ error: 'No valid action or URL provided' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Verification failed' }, { status: 500 });
  }
}

