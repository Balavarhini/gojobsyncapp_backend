'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  Code, GitBranch, Bug, Rocket, Clock, AlertTriangle, AlertCircle,
  Briefcase, CheckCircle2, Circle, Crown, Users, Plus, X,
  ExternalLink, Search, RefreshCw, ChevronRight, Eye, ShieldCheck,
  CheckSquare, Layers, User, ArrowUpRight, Terminal, Bell,
  GitCommit, Copy, Check, Download, Image as ImageIcon, TrendingUp, Sliders
} from 'lucide-react';
import toast from 'react-hot-toast';
import { isItTeamMember } from '@/lib/techTeam';
import { parseBugDetails, downloadEvidenceImage } from '@/lib/qaHelpers';

interface ProjectTeamMember {
  name: string;
  designation: string;
  roleType: 'lead' | 'employee' | 'intern';
  id?: string;
  email?: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  priority: string;
  progress: number;
  startDate?: string | null;
  dueDate?: string | null;
  teamMembers?: string | ProjectTeamMember[] | null;
  tasks?: { id: string; status: string; title?: string; priority?: string }[];
  bugs?: { id: string; status: string; title?: string; severity?: string }[];
  _count?: { tasks: number; bugs: number };
}

interface BugItem {
  id: string;
  projectId?: string | null;
  title: string;
  description?: string | null;
  severity: string; // low | medium | high | critical
  status: string;   // open | in_progress | resolved | closed
  reporterId?: string | null;
  assigneeId?: string | null;
  createdAt: string;
  project?: { name: string } | null;
}

interface DeploymentItem {
  id: string;
  projectId?: string | null;
  projectName: string;
  environment: 'production' | 'staging' | 'preview';
  url: string;
  status: 'ready' | 'building' | 'error' | 'offline';
  httpStatus?: number;
  responseTimeMs?: number;
  provider: string;
  commitMessage?: string;
  commitBranch?: string;
  commitSha?: string;
  buildError?: string | null;
  buildDuration?: string;
  deployedAt: string;
  checkedAt: string;
  creator?: string;
}

interface EmployeeOption {
  id: string;
  name: string;
  role: string;
  designation?: string | null;
  department?: string | null;
  email?: string | null;
}

export default function MyWorkspacePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'workspace' | 'all_projects' | 'dev_console'>('workspace');
  const [bugFilter, setBugFilter] = useState<'tagged' | 'project' | 'all'>('tagged');

  const [projects, setProjects] = useState<Project[]>([]);
  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modals & Deployments
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [viewingBug, setViewingBug] = useState<BugItem | null>(null);
  const [isBugModalOpen, setIsBugModalOpen] = useState(false);
  const [newBug, setNewBug] = useState({
    title: '',
    description: '',
    severity: 'medium',
    projectId: '',
    assigneeId: '',
  });
  const [isSubmittingBug, setIsSubmittingBug] = useState(false);

  // Live Deployments State
  const [deployments, setDeployments] = useState<DeploymentItem[]>([]);
  const [deployFilter, setDeployFilter] = useState<'mine' | 'all'>('mine');
  const [deployActionLoading, setDeployActionLoading] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [editingDeploy, setEditingDeploy] = useState({
    projectName: 'Josan Logistics',
    url: 'https://josan-logistics.vercel.app',
    environment: 'production' as 'production' | 'staging' | 'preview',
  });

  // Project Progress Edit State
  const [isEditingProgress, setIsEditingProgress] = useState(false);
  const [progressValue, setProgressValue] = useState<number>(0);
  const [savingProgress, setSavingProgress] = useState(false);

  useEffect(() => {
    if (viewingProject) {
      setProgressValue(viewingProject.progress || 0);
      setIsEditingProgress(false);
    }
  }, [viewingProject?.id]);

  const handleSaveProjectProgress = async () => {
    if (!viewingProject?.id) return;
    setSavingProgress(true);
    try {
      const res = await fetch(`/api/tech/projects/${viewingProject.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ progress: progressValue }),
      });

      if (!res.ok) {
        // Fallback to /api/crm/tech PATCH
        const res2 = await fetch('/api/crm/tech', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: viewingProject.id,
            type: 'project',
            data: { progress: progressValue },
          }),
        });
        if (!res2.ok) throw new Error('Failed to update progress');
      }

      setProjects((prev) =>
        prev.map((p) => (p.id === viewingProject.id ? { ...p, progress: progressValue } : p))
      );
      setViewingProject((prev) => (prev ? { ...prev, progress: progressValue } : null));
      setIsEditingProgress(false);
      toast.success(`Project progress updated to ${progressValue}%!`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update progress');
    } finally {
      setSavingProgress(false);
    }
  };
  const [savingDeploy, setSavingDeploy] = useState(false);

  // Helpers
  const parseTeamMembers = (raw: any): ProjectTeamMember[] => {
    if (!raw) return [];
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const fetchData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      let loadedProjects: Project[] = [];
      let loadedBugs: BugItem[] = [];
      let loadedEmployees: EmployeeOption[] = [];

      // 1. Fetch from /api/crm/tech
      try {
        const techRes = await fetch('/api/crm/tech');
        if (techRes.ok) {
          const techData = await techRes.json();
          if (Array.isArray(techData.projects) && techData.projects.length > 0) {
            loadedProjects = techData.projects;
          }
          if (Array.isArray(techData.bugs)) {
            loadedBugs = techData.bugs;
          }
          if (Array.isArray(techData.users)) {
            loadedEmployees = techData.users;
          }
        }
      } catch (err) {
        console.warn('Could not fetch /api/crm/tech:', err);
      }

      // 2. Fallback to /api/tech/projects if projects still empty
      if (loadedProjects.length === 0) {
        try {
          const pRes = await fetch('/api/tech/projects');
          if (pRes.ok) {
            const pData = await pRes.json();
            if (Array.isArray(pData) && pData.length > 0) {
              loadedProjects = pData;
            }
          }
        } catch (err) {
          console.warn('Could not fetch /api/tech/projects fallback:', err);
        }
      }

      // 3. Fallback to /api/tech/bugs if bugs empty
      if (loadedBugs.length === 0) {
        try {
          const bRes = await fetch('/api/tech/bugs');
          if (bRes.ok) {
            const bData = await bRes.json();
            if (Array.isArray(bData)) {
              loadedBugs = bData;
            }
          }
        } catch (err) {
          console.warn('Could not fetch /api/tech/bugs fallback:', err);
        }
      }

      // Deduplicate projects by ID
      const uniqueProjectsMap = new Map<string, Project>();
      for (const p of loadedProjects) {
        if (p.id) uniqueProjectsMap.set(p.id, p);
      }
      const uniqueProjects = Array.from(uniqueProjectsMap.values());

      setProjects(uniqueProjects);
      setBugs(loadedBugs);
      if (loadedEmployees.length > 0) {
        setEmployees(loadedEmployees);
      }

      // 4. Fetch live deployments (Vercel & Project health)
      try {
        const depRes = await fetch('/api/tech/deployments');
        if (depRes.ok) {
          const depData = await depRes.json();
          if (Array.isArray(depData.deployments)) {
            setDeployments(depData.deployments);
          }
        }
      } catch (err) {
        console.warn('Could not fetch deployments:', err);
      }
    } catch (err) {
      console.error('Failed to load workspace data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSaveDeployUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeploy.url) return toast.error('Please enter a valid deployment URL');

    setSavingDeploy(true);
    try {
      const res = await fetch('/api/tech/deployments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingDeploy),
      });

      if (!res.ok) throw new Error('Verification failed');
      const data = await res.json();
      toast.success(`${editingDeploy.projectName} Vercel deployment verified! (HTTP ${data.probe?.httpStatus || 200})`);
      setIsDeployModalOpen(false);
      fetchData(true);
    } catch (err: any) {
      toast.error('Failed to verify deployment URL');
    } finally {
      setSavingDeploy(false);
    }
  };

  const handleDeploymentAction = async (
    action: 'simulate_push' | 'simulate_error' | 'simulate_success',
    projectName: string
  ) => {
    setDeployActionLoading(`${action}-${projectName}`);
    try {
      const res = await fetch('/api/tech/deployments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, projectName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');

      if (action === 'simulate_push') {
        toast.success(`Git push simulated! Vercel build started for ${projectName}.`);
      } else if (action === 'simulate_error') {
        toast.error(`Vercel build error triggered! Alert sent to assigned team members.`);
      } else {
        toast.success(`Vercel deployment marked LIVE for ${projectName}!`);
      }

      await fetchData(true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to trigger action');
    } finally {
      setDeployActionLoading(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Helper to normalize any string by stripping all non-alphanumeric characters and lowercase
  const normalizeText = (s: string): string => {
    return (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  };

  // Robust universal matcher: matches logged-in user against project team member
  // Handles spacing differences like "BALAVARSHINI" vs "BALA VARSHINI", "DHARANI" vs "DHARANI RAM",
  // user email matches, user ID matches, and token subsets.
  // Explicitly disambiguates different individuals like "KAMESH M R" vs "KAMESHWARAN INTERN".
  const isMemberMatchingUser = (member: any, userObj: any): boolean => {
    if (!userObj || !member) return false;

    const uName = (userObj.name || '').trim().toLowerCase();
    const uEmail = (userObj.email || '').trim().toLowerCase();
    const uId = (userObj.id || userObj.userId || '').trim();

    const mName = (member.name || '').trim().toLowerCase();
    const mEmail = (member.email || '').trim().toLowerCase();
    const mId = (member.id || member.userId || '').trim();

    // 1. Direct ID or Email match
    if (uId && mId && uId === mId) return true;
    if (uEmail && mEmail && uEmail === mEmail) return true;

    // Disambiguate KAMESHWARAN vs KAMESH M R:
    // "KAMESH M R" is Project Lead on GoJobSync; "KAMESHWARAN INTERN" is a distinct developer not in this project.
    const uStr = `${uName} ${uEmail}`;
    const mStr = `${mName} ${mEmail}`;
    if (
      (uStr.includes('kameshwaran') && !mStr.includes('kameshwaran')) ||
      (!uStr.includes('kameshwaran') && mStr.includes('kameshwaran'))
    ) {
      return false;
    }

    // 2. Direct string match
    if (uName && mName && uName === mName) return true;

    // 3. Alphanumeric normalized comparison (removes spaces, dots, hyphens)
    // E.g. "balavarshini" === "balavarshini", "kameshmr" === "kameshmr"
    const uNorm = normalizeText(uName);
    const mNorm = normalizeText(mName);
    if (uNorm && mNorm && uNorm === mNorm) return true;

    // 4. Token-based word overlap (only matching full words)
    // E.g. "Bala Varshini" words ["bala", "varshini"] matches "Bala Varshini S", "Dharani" matches "Dharani Ram"
    if (uName && mName) {
      const uTokens = uName.split(/[\s._-]+/).filter(Boolean);
      const mTokens = mName.split(/[\s._-]+/).filter(Boolean);

      if (uTokens.length > 0 && mTokens.length > 0) {
        const uFirst = uTokens[0];
        const mFirst = mTokens[0];

        // First name must match exactly (e.g. "dharani" === "dharani")
        if (uFirst === mFirst && uFirst.length >= 3) {
          const shorter = uTokens.length <= mTokens.length ? uTokens : mTokens;
          const longer = uTokens.length > mTokens.length ? uTokens : mTokens;
          const significant = shorter.filter((t: string) => t.length >= 3);
          if (significant.length > 0 && significant.every((t: string) => longer.includes(t))) {
            return true;
          }
        }
      }
    }

    // 5. Email local-part comparison with full normalized name (exact prefix match)
    // E.g. user email "balavarshini0511@gmail.com" matches "BALA VARSHINI"
    if (uEmail && mNorm && mNorm.length >= 6) {
      const emailPrefix = normalizeText(uEmail.split('@')[0]);
      if (emailPrefix.startsWith(mNorm) || emailPrefix === mNorm) return true;
    }

    return false;
  };

  // Check if current user is assigned to a project
  const isUserAssigned = (p: Project): boolean => {
    if (!user) return false;
    const members = parseTeamMembers(p.teamMembers);
    return members.some((m: any) => isMemberMatchingUser(m, user));
  };

  // Get user's specific role in the project
  const getUserRoleInProject = (p: Project) => {
    if (!user) return null;
    const members = parseTeamMembers(p.teamMembers);
    return members.find((m: any) => isMemberMatchingUser(m, user)) || null;
  };

  // Check if bug is assigned/tagged directly to user
  const isBugAssignedToMe = (b: BugItem): boolean => {
    if (!user) return false;
    const uId = user.id;
    const uName = (user.name || '').trim().toLowerCase();
    const uEmail = (user.email || '').trim().toLowerCase();

    const aId = (b.assigneeId || '').trim();
    const aIdLower = aId.toLowerCase();

    // Direct match on id, name, or email
    if (uId && aId === uId) return true;
    if (uEmail && aIdLower === uEmail) return true;

    // Disambiguate KAMESHWARAN vs KAMESH M R
    const uStr = `${uName} ${uEmail}`;
    if (
      (uStr.includes('kameshwaran') && !aIdLower.includes('kameshwaran')) ||
      (!uStr.includes('kameshwaran') && aIdLower.includes('kameshwaran'))
    ) {
      return false;
    }

    if (uName && (aIdLower === uName)) return true;

    // Normalized match on assigneeId if it contains a name
    const uNorm = normalizeText(user.name || '');
    const aNorm = normalizeText(aId);
    if (uNorm && aNorm && uNorm === aNorm) return true;

    // Check @mentions in title/description (space-agnostic)
    const titleClean = normalizeText(b.title || '');
    const descClean = normalizeText(b.description || '');
    if (uNorm && uNorm.length >= 5 && (titleClean.includes(uNorm) || descClean.includes(uNorm))) return true;

    return false;
  };

  // Filtered lists
  const myAssignedProjects = useMemo(() => {
    return projects.filter(isUserAssigned);
  }, [projects, user]);

  const otherProjects = useMemo(() => {
    return projects.filter(p => !isUserAssigned(p));
  }, [projects, user]);

  const myTaggedBugs = useMemo(() => {
    return bugs.filter(isBugAssignedToMe);
  }, [bugs, user]);

  const myProjectBugs = useMemo(() => {
    const assignedProjectIds = new Set(myAssignedProjects.map(p => p.id));
    return bugs.filter(b => b.projectId && assignedProjectIds.has(b.projectId));
  }, [bugs, myAssignedProjects]);

  // Filter employees strictly to IT / Technology / Engineering / QA team members
  const itTeamMembers = useMemo(() => {
    return employees.filter(emp => isItTeamMember(emp, projects));
  }, [employees, projects]);

  // Filter deployments: 'mine' (default - only user's assigned project) vs 'all'
  const isDeployAssignedToUser = (d: DeploymentItem): boolean => {
    const assignedNames = new Set(
      myAssignedProjects.map((p) => p.name.toLowerCase().trim())
    );
    const dName = d.projectName.toLowerCase().trim();

    // 1. Project name matches one of user's assigned projects
    if (assignedNames.has(dName)) return true;

    // 2. Creator matches user
    if (d.creator && user) {
      const dummyMember = { name: d.creator };
      if (isMemberMatchingUser(dummyMember, user)) return true;
    }

    return false;
  };

  const displayedDeployments = useMemo(() => {
    if (deployFilter === 'all') return deployments;
    return deployments.filter(isDeployAssignedToUser);
  }, [deployments, deployFilter, myAssignedProjects, user]);

  const myAssignedDeployCount = useMemo(() => {
    return deployments.filter(isDeployAssignedToUser).length;
  }, [deployments, myAssignedProjects, user]);

  // Handle Bug Status Update
  const handleUpdateBugStatus = async (bugId: string, newStatus: string) => {
    try {
      // Optimistic update
      setBugs(prev => prev.map(b => b.id === bugId ? { ...b, status: newStatus } : b));

      const res = await fetch(`/api/tech/bugs/${bugId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (!res.ok) throw new Error('Update failed');
      toast.success(`Bug marked as ${newStatus.replace('_', ' ')}`);
    } catch (err) {
      toast.error('Failed to update bug status');
      fetchData();
    }
  };

  // Handle Create Bug
  const handleCreateBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBug.title.trim()) {
      return toast.error('Bug title is required');
    }

    setIsSubmittingBug(true);
    try {
      const res = await fetch('/api/tech/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newBug,
          status: 'open',
          reporterId: user?.id || null,
        })
      });

      if (!res.ok) throw new Error('Creation failed');
      toast.success('Bug reported & tagged successfully!');
      setIsBugModalOpen(false);
      setNewBug({
        title: '',
        description: '',
        severity: 'medium',
        projectId: myAssignedProjects[0]?.id || '',
        assigneeId: '',
      });
      fetchData(true);
    } catch (err) {
      toast.error('Failed to report bug');
    } finally {
      setIsSubmittingBug(false);
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'urgent':
        return <span className="bg-red-100 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">Urgent</span>;
      case 'high':
        return <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">High</span>;
      case 'medium':
        return <span className="bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">Medium</span>;
      case 'low':
        return <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">Low</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">{priority || 'Normal'}</span>;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'critical':
        return <span className="bg-red-600 text-white px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 shadow-xs"><AlertTriangle size={11} /> Critical</span>;
      case 'high':
        return <span className="bg-red-100 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">High</span>;
      case 'medium':
        return <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">Medium</span>;
      case 'low':
        return <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">Low</span>;
      default:
        return <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{severity}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'open':
        return <span className="bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Open</span>;
      case 'in_progress':
        return <span className="bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1"><Clock size={12} /> In Progress</span>;
      case 'resolved':
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1"><CheckCircle2 size={12} /> Resolved</span>;
      case 'closed':
        return <span className="bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">Closed</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-xs font-semibold">{status}</span>;
    }
  };

  // Resolve Assignee display name
  const getAssigneeName = (assigneeId?: string | null) => {
    if (!assigneeId) return 'Unassigned';
    if (user && (assigneeId === user.id || assigneeId.toLowerCase() === user.name?.toLowerCase())) {
      return `${user.name} (You)`;
    }
    const matched = employees.find(e => e.id === assigneeId || e.name.toLowerCase() === assigneeId.toLowerCase());
    return matched ? matched.name : assigneeId;
  };

  return (
    <>
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Top Welcome & Identity Card */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-blue-500/10 blur-3xl pointer-events-none rounded-full" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-bold tracking-wide uppercase">
              <ShieldCheck size={12} className="text-blue-400" />
              Technology Workspace • Developer Console
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">{user?.name || 'Developer'}</span> 👋
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Track your assigned projects, manage tagged bugs and software issues, and collaborate with your project lead and engineering teammates in real time.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5 text-blue-300 bg-blue-900/40 px-2.5 py-1 rounded-lg border border-blue-700/50">
                <ShieldCheck size={14} /> {user?.designation || 'Software Developer'}
              </span>
              <span>•</span>
              <span className="text-slate-400 truncate max-w-xs">{user?.email}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/15 backdrop-blur-sm cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              onClick={() => {
                setNewBug({
                  title: '',
                  description: '',
                  severity: 'medium',
                  projectId: myAssignedProjects[0]?.id || '',
                  assigneeId: user?.id || '',
                });
                setIsBugModalOpen(true);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-bold shadow-lg shadow-red-600/30 transition-all cursor-pointer"
            >
              <Plus size={14} />
              Report / Tag Bug
            </button>
          </div>
        </div>
      </div>

      {/* Real-time Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between hover:border-blue-300 transition-all">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">My Assigned Projects</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{myAssignedProjects.length}</h3>
            <p className="text-[11px] text-blue-600 font-medium mt-0.5">
              {myAssignedProjects.length > 0 ? myAssignedProjects.map(p => p.name).join(', ') : 'No project assigned'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Briefcase size={22} />
          </div>
        </div>

        {/* Metric 2 */}
        {(() => {
          const leadProj = myAssignedProjects.find(p => getUserRoleInProject(p)?.roleType === 'lead');
          const primaryProj = leadProj || myAssignedProjects[0];
          const userRole = primaryProj ? getUserRoleInProject(primaryProj) : null;
          const roleTitle = userRole?.designation || (userRole?.roleType === 'lead' ? 'Project Lead' : user?.designation) || 'Software Developer';
          const roleSubtitle = primaryProj ? `on ${primaryProj.name}` : 'General Tech Pool';

          return (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between hover:border-amber-300 transition-all">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Your Project Role</p>
                <h3 className="text-lg font-bold text-slate-900 mt-1 truncate max-w-[170px]" title={roleTitle}>
                  {roleTitle}
                </h3>
                <p className="text-[11px] text-amber-700 font-medium mt-0.5 truncate max-w-[170px]" title={roleSubtitle}>
                  {roleSubtitle}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Crown size={22} />
              </div>
            </div>
          );
        })()}

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between hover:border-red-300 transition-all">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Bugs Tagged to You</p>
            <div className="flex items-baseline gap-2 mt-1">
              <h3 className="text-2xl font-black text-slate-900">{myTaggedBugs.length}</h3>
              {myTaggedBugs.filter(b => b.status === 'open').length > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-red-100 text-red-700 rounded-full">
                  {myTaggedBugs.filter(b => b.status === 'open').length} Open
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              {myTaggedBugs.filter(b => b.status === 'resolved').length} Resolved
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <Bug size={22} />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between hover:border-emerald-300 transition-all">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Project Open Issues</p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">
              {myProjectBugs.filter(b => b.status !== 'closed' && b.status !== 'resolved').length}
            </h3>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">
              Across your assigned projects
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Layers size={22} />
          </div>
        </div>
      </div>

      {/* Workspace Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('workspace')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${activeTab === 'workspace'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Briefcase size={16} />
          My Assigned Projects &amp; Bugs
          {myTaggedBugs.length > 0 && (
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${activeTab === 'workspace' ? 'bg-white text-blue-700' : 'bg-red-500 text-white'}`}>
              {myTaggedBugs.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('all_projects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${activeTab === 'all_projects'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Layers size={16} />
          All Company Projects ({projects.length})
        </button>

        <button
          onClick={() => setActiveTab('dev_console')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${activeTab === 'dev_console'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
        >
          <Code size={16} />
          Dev Console &amp; Deployments
        </button>
      </div>

      {/* TAB 1: MY WORKSPACE (ASSIGNED PROJECTS & BUGS) */}
      {activeTab === 'workspace' && (
        <div className="space-y-8">
          {/* SECTION 1: MY ASSIGNED PROJECTS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="text-blue-600" size={20} />
                  Projects You Are Working On
                </h2>
                <p className="text-xs text-slate-500">
                  Projects where you are assigned as Project Lead, Developer, or Team Member
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg border border-blue-200">
                {myAssignedProjects.length} Assigned Project{myAssignedProjects.length === 1 ? '' : 's'}
              </span>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
                <RefreshCw size={24} className="animate-spin mx-auto text-blue-600 mb-2" />
                Loading your assigned projects...
              </div>
            ) : myAssignedProjects.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center max-w-2xl mx-auto space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
                  <Briefcase size={28} />
                </div>
                <h3 className="text-base font-bold text-slate-800">No Projects Assigned to You Yet</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  When a Project Lead or Administrator adds you (<strong>{user?.name}</strong>) to a project in the Tech Workspace, it will appear here automatically.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => setActiveTab('all_projects')}
                    className="text-xs text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                  >
                    Browse All Company Projects <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {myAssignedProjects.map((project) => {
                  const members = parseTeamMembers(project.teamMembers);
                  const leadMember = members.find(m => m.roleType === 'lead');
                  const myRole = getUserRoleInProject(project);

                  return (
                    <div
                      key={project.id}
                      className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
                    >
                      <div className="p-5 sm:p-6 space-y-4">
                        {/* Card Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {project.status}
                              </span>
                              {getPriorityBadge(project.priority)}
                              {myRole && (
                                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                                  <User size={11} /> You: {myRole.designation}
                                </span>
                              )}
                            </div>
                            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight mt-1">
                              {project.name}
                            </h3>
                          </div>

                          <button
                            onClick={() => setViewingProject(project)}
                            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition cursor-pointer"
                            title="View Full Details"
                          >
                            <Eye size={18} />
                          </button>
                        </div>

                        {/* Description Preview */}
                        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                          {project.description || 'No detailed scope provided for this project.'}
                        </p>

                        {/* Progress Bar */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-600">Development Progress</span>
                            <span className="font-bold text-blue-600">{project.progress || 0}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-blue-600 to-cyan-500 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${Math.max(5, project.progress || 0)}%` }}
                            />
                          </div>
                        </div>

                        {/* Lead & Assigned Co-Workers */}
                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            Project Lead &amp; Assigned Team ({members.length})
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {leadMember && (
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${isMemberMatchingUser(leadMember, user)
                                  ? 'bg-amber-100 border-amber-300 text-amber-950 shadow-xs ring-1 ring-amber-400'
                                  : 'bg-amber-50 border-amber-200 text-amber-900'
                                }`}>
                                <Crown size={12} className="text-amber-600" />
                                {leadMember.name} <span className="text-[10px] text-amber-700 font-medium">({leadMember.designation || 'Lead'})</span>
                                {isMemberMatchingUser(leadMember, user) && (
                                  <span className="text-[9px] bg-amber-600 text-white px-1.5 py-0.2 rounded-md font-extrabold ml-1">You (Lead)</span>
                                )}
                              </span>
                            )}
                            {members.filter(m => m.roleType !== 'lead').map((m, idx) => {
                              const isMe = isMemberMatchingUser(m, user);
                              return (
                                <span
                                  key={idx}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${isMe
                                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs ring-1 ring-blue-400'
                                      : 'bg-slate-50 border-slate-200 text-slate-700'
                                    }`}
                                >
                                  {m.name}
                                  <span className={`text-[10px] ${isMe ? 'text-blue-100' : 'text-slate-500'}`}>
                                    ({m.designation})
                                  </span>
                                  {isMe && <span className="text-[9px] bg-white/20 px-1 rounded font-bold">You</span>}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* Live Vercel Status Badge if deployed */}
                        {(() => {
                          const projectDeploy = deployments.find(
                            d => d.projectName.toLowerCase().trim() === project.name.toLowerCase().trim()
                          );
                          if (!projectDeploy) return null;

                          if (projectDeploy.status === 'building') {
                            return (
                              <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/90 border border-amber-300 text-xs">
                                <div className="flex items-center gap-2">
                                  <RefreshCw size={13} className="animate-spin text-amber-600" />
                                  <span className="font-extrabold text-amber-950">Vercel Building:</span>
                                  <span className="text-amber-800 font-semibold truncate max-w-[180px]">
                                    {projectDeploy.commitMessage || 'Compiling git push...'}
                                  </span>
                                </div>
                                <button
                                  onClick={() => setActiveTab('dev_console')}
                                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 border border-amber-300 hover:bg-amber-300 transition cursor-pointer"
                                >
                                  Pipeline ➔
                                </button>
                              </div>
                            );
                          }

                          if (projectDeploy.status === 'error') {
                            return (
                              <div className="flex items-center justify-between p-2.5 rounded-xl bg-red-50/90 border border-red-300 text-xs">
                                <div className="flex items-center gap-2">
                                  <AlertTriangle size={13} className="text-red-600" />
                                  <span className="font-extrabold text-red-950">Vercel Build Error:</span>
                                  <span className="text-red-700 font-semibold truncate max-w-[180px]">
                                    Compilation Failed (Exit 1)
                                  </span>
                                </div>
                                <button
                                  onClick={() => setActiveTab('dev_console')}
                                  className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-200 text-red-900 border border-red-300 hover:bg-red-300 transition cursor-pointer"
                                >
                                  View Logs ➔
                                </button>
                              </div>
                            );
                          }

                          return (
                            <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                <span className="font-extrabold text-emerald-950">Vercel Live:</span>
                                <a
                                  href={projectDeploy.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-emerald-700 hover:text-emerald-900 font-bold hover:underline flex items-center gap-0.5"
                                >
                                  {projectDeploy.url.replace('https://', '')} <ArrowUpRight size={12} />
                                </a>
                              </div>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                                ⚡ {projectDeploy.responseTimeMs}ms • {projectDeploy.httpStatus || 200} OK
                              </span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3 text-slate-500 font-medium">
                          <span className="flex items-center gap-1">
                            <Bug size={13} className="text-red-500" />
                            {bugs.filter(b => b.projectId === project.id).length} Bugs
                          </span>
                          {project.dueDate && (
                            <span className="flex items-center gap-1 text-slate-600">
                              <Clock size={13} />
                              Due: {new Date(project.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setNewBug({
                                title: '',
                                description: '',
                                severity: 'medium',
                                projectId: project.id,
                                assigneeId: user?.id || '',
                              });
                              setIsBugModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition cursor-pointer"
                          >
                            + Tag Bug
                          </button>
                          <button
                            onClick={() => setViewingProject(project)}
                            className="px-3 py-1.5 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition flex items-center gap-1 cursor-pointer"
                          >
                            Details <ChevronRight size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECTION 2: BUGS ASSIGNED & TAGGED TO YOU */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Bug className="text-red-600" size={20} />
                  Software Bugs &amp; Issues Tagged to You
                </h2>
                <p className="text-xs text-slate-500">
                  Track issues assigned to you or reported within your active projects
                </p>
              </div>

              {/* Bug filter switcher */}
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setBugFilter('tagged')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${bugFilter === 'tagged'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                  Tagged to You ({myTaggedBugs.length})
                </button>
                <button
                  onClick={() => setBugFilter('project')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${bugFilter === 'project'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                  In Your Projects ({myProjectBugs.length})
                </button>
                <button
                  onClick={() => setBugFilter('all')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${bugFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                  All Bugs ({bugs.length})
                </button>
              </div>
            </div>

            {/* Bugs List */}
            {(() => {
              const currentBugs =
                bugFilter === 'tagged'
                  ? myTaggedBugs
                  : bugFilter === 'project'
                    ? myProjectBugs
                    : bugs;

              if (loading) {
                return (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-xs">
                    Loading bug tracker...
                  </div>
                );
              }

              if (currentBugs.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center max-w-xl mx-auto space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
                      <CheckCircle2 size={24} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800">
                      {bugFilter === 'tagged' ? 'No Pending Bugs Tagged to You 🎉' : 'No Bugs Found in this View'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {bugFilter === 'tagged'
                        ? 'You are all clear! Any bugs tagged or assigned to you by testers, leads, or coworkers will appear here with priority alerts.'
                        : 'No bugs have been logged under these criteria.'}
                    </p>
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          setNewBug({
                            title: '',
                            description: '',
                            severity: 'medium',
                            projectId: myAssignedProjects[0]?.id || '',
                            assigneeId: user?.id || '',
                          });
                          setIsBugModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                      >
                        + Report New Bug
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-600">
                      <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-3.5">Bug / Issue</th>
                          <th className="px-5 py-3.5">Project</th>
                          <th className="px-5 py-3.5">Severity</th>
                          <th className="px-5 py-3.5">Status</th>
                          <th className="px-5 py-3.5">Assignee</th>
                          <th className="px-5 py-3.5 text-right">Quick Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {currentBugs.map((b) => {
                          const isAssignedToMe = isBugAssignedToMe(b);
                          const projName = b.project?.name || projects.find(p => p.id === b.projectId)?.name || 'General';

                          return (
                            <tr
                              key={b.id}
                              className={`hover:bg-slate-50/70 transition-colors ${isAssignedToMe ? 'bg-blue-50/20' : ''
                                }`}
                            >
                              <td className="px-5 py-3.5">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 font-bold text-slate-900">
                                    {b.severity === 'critical' && <AlertTriangle size={14} className="text-red-600 shrink-0" />}
                                    <button
                                      type="button"
                                      onClick={() => setViewingBug(b)}
                                      className="text-left hover:text-blue-600 transition cursor-pointer font-bold"
                                    >
                                      {b.title}
                                    </button>
                                    {isAssignedToMe && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 shrink-0">
                                        Assigned to You
                                      </span>
                                    )}
                                  </div>

                                  {(() => {
                                    const details = parseBugDetails(b.description);
                                    const cleanDesc = details.defectDescription || details.actualResult || details.rawText;
                                    const bugCode = details.bugId;
                                    const moduleName = details.module && details.module !== 'General' ? details.module : null;

                                    return (
                                      <div className="space-y-1">
                                        {(bugCode || moduleName) && (
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            {bugCode && (
                                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                                {bugCode}
                                              </span>
                                            )}
                                            {moduleName && (
                                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                                {moduleName}
                                              </span>
                                            )}
                                          </div>
                                        )}
                                        {cleanDesc && (
                                          <p className="text-[11px] text-slate-500 line-clamp-1 max-w-md">
                                            {cleanDesc}
                                          </p>
                                        )}
                                      </div>
                                    );
                                  })()}

                                  <div className="flex items-center gap-2 pt-0.5">
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      ID: #{b.id.slice(-6).toUpperCase()}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setViewingBug(b)}
                                      className="text-[10px] text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                                    >
                                      View Details
                                    </button>
                                  </div>
                                </div>
                              </td>

                              <td className="px-5 py-3.5">
                                <span className="font-semibold text-slate-800 bg-slate-100 px-2 py-1 rounded-md text-[11px]">
                                  {projName}
                                </span>
                              </td>

                              <td className="px-5 py-3.5">
                                {getSeverityBadge(b.severity)}
                              </td>

                              <td className="px-5 py-3.5">
                                {getStatusBadge(b.status)}
                              </td>

                              <td className="px-5 py-3.5">
                                <span className={`font-semibold ${isAssignedToMe ? 'text-blue-700' : 'text-slate-700'}`}>
                                  {getAssigneeName(b.assigneeId)}
                                </span>
                              </td>

                              <td className="px-5 py-3.5 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {b.status === 'open' && (
                                    <button
                                      onClick={() => handleUpdateBugStatus(b.id, 'in_progress')}
                                      className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] border border-blue-200 transition cursor-pointer"
                                    >
                                      Start Working ➔
                                    </button>
                                  )}

                                  {b.status === 'in_progress' && (
                                    <button
                                      onClick={() => handleUpdateBugStatus(b.id, 'resolved')}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px] border border-emerald-200 transition cursor-pointer flex items-center gap-1"
                                    >
                                      <CheckCircle2 size={12} /> Mark Resolved
                                    </button>
                                  )}

                                  {b.status === 'resolved' && (
                                    <button
                                      onClick={() => handleUpdateBugStatus(b.id, 'in_progress')}
                                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold text-[11px] transition cursor-pointer"
                                    >
                                      Reopen
                                    </button>
                                  )}

                                  {b.status === 'closed' && (
                                    <span className="text-slate-400 text-[11px] italic">Completed</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB 2: ALL COMPANY PROJECTS */}
      {activeTab === 'all_projects' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Layers className="text-blue-600" size={20} />
                All Company Projects ({projects.length})
              </h2>
              <p className="text-xs text-slate-500">
                Complete catalog of all development and engineering projects created by tech leads
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg border border-blue-200">
                {myAssignedProjects.length} Assigned to You
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg">
                Total {projects.length} Active
              </span>
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-xs">
              <RefreshCw size={20} className="animate-spin mx-auto text-blue-600 mb-2" />
              Loading all projects...
            </div>
          ) : projects.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-sm font-semibold text-slate-600">No projects found in the system.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((p) => {
                const isAssigned = isUserAssigned(p);
                const members = parseTeamMembers(p.teamMembers);
                const leadMember = members.find(m => m.roleType === 'lead');
                const myRole = getUserRoleInProject(p);

                return (
                  <div
                    key={p.id}
                    className={`bg-white rounded-2xl border p-5 sm:p-6 transition-all shadow-xs space-y-4 flex flex-col justify-between ${isAssigned ? 'border-blue-400/80 ring-2 ring-blue-500/10' : 'border-slate-200 hover:border-slate-300'
                      }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {p.status}
                            </span>
                            {getPriorityBadge(p.priority)}
                            {isAssigned && (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white flex items-center gap-1 shadow-2xs">
                                ★ Your Project ({myRole?.designation || 'Assigned'})
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-extrabold text-slate-900 tracking-tight mt-1">
                            {p.name}
                          </h3>
                        </div>

                        <button
                          onClick={() => setViewingProject(p)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition cursor-pointer"
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {p.description || 'No detailed scope provided.'}
                      </p>

                      {/* Team Member Badges */}
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                          Project Team ({members.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {leadMember && (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${isMemberMatchingUser(leadMember, user)
                                ? 'bg-amber-100 border-amber-300 text-amber-950 ring-1 ring-amber-400'
                                : 'bg-amber-50 border-amber-200 text-amber-900'
                              }`}>
                              <Crown size={11} className="text-amber-600" />
                              {leadMember.name} ({leadMember.designation || 'Lead'})
                              {isMemberMatchingUser(leadMember, user) && (
                                <span className="text-[9px] bg-amber-600 text-white px-1 rounded font-bold ml-1">You (Lead)</span>
                              )}
                            </span>
                          )}
                          {members.filter(m => m.roleType !== 'lead').map((m, idx) => {
                            const isMe = isMemberMatchingUser(m, user);
                            return (
                              <span
                                key={idx}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${isMe
                                    ? 'bg-blue-600 text-white border-blue-600 ring-1 ring-blue-400'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                              >
                                {m.name} ({m.designation})
                                {isMe && <span className="text-[9px] bg-white/20 px-1 rounded font-bold">You</span>}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        Progress: <strong className="text-blue-600">{p.progress || 0}%</strong>
                      </span>
                      <button
                        onClick={() => setViewingProject(p)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200 transition cursor-pointer"
                      >
                        View Full Scope ➔
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DEVELOPER CONSOLE & DEPLOYMENTS */}
      {activeTab === 'dev_console' && (
        <div className="space-y-6">
          <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Rocket className="text-blue-600" size={20} />
                  Live Project Deployments &amp; Server Environments
                </h3>
                <p className="text-xs text-slate-500">
                  Continuous delivery, live Vercel deployments, and edge runtime health checks
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchData(true)}
                  disabled={refreshing}
                  className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
                  Ping All Deployments
                </button>
                <button
                  onClick={() => setIsDeployModalOpen(true)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus size={14} />
                  Configure Vercel URL
                </button>
              </div>
            </div>

            {/* View Filter Pill: My Assigned Projects vs All Projects */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setDeployFilter('mine')}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 ${deployFilter === 'mine'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                >
                  <Briefcase size={13} />
                  My Assigned Projects ({myAssignedDeployCount})
                </button>
                <button
                  onClick={() => setDeployFilter('all')}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 ${deployFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                >
                  <Layers size={13} />
                  All Deployments ({deployments.length})
                </button>
              </div>

              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Showing {deployFilter === 'mine' ? 'only projects assigned to you' : 'all company projects'}</span>
              </div>
            </div>

            {/* Deployments List */}
            <div className="space-y-4">
              {displayedDeployments.length === 0 ? (
                <div className="p-10 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <Rocket size={24} />
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm">No Active Deployments in This Filter</h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    You currently have no deployments linked under your assigned projects filter. Click below to view all deployments.
                  </p>
                  <button
                    onClick={() => setDeployFilter('all')}
                    className="px-4 py-2 text-xs font-bold bg-white border border-slate-200 text-blue-600 hover:bg-blue-50 rounded-xl transition cursor-pointer"
                  >
                    View All Deployments ({deployments.length})
                  </button>
                </div>
              ) : (
                displayedDeployments.map((d) => (
                  <div
                    key={d.id}
                    className={`p-5 rounded-2xl border transition-all space-y-4 ${d.status === 'building'
                        ? 'border-amber-300 bg-amber-50/20 shadow-xs'
                        : d.status === 'error'
                          ? 'border-red-300 bg-red-50/20 shadow-xs'
                          : 'border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-md'
                      }`}
                  >
                    {/* Top Row: Basic Info & Health Status */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start sm:items-center gap-3.5">
                        <div
                          className={`w-3.5 h-3.5 rounded-full shrink-0 mt-1 sm:mt-0 ${d.status === 'ready'
                              ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]'
                              : d.status === 'building'
                                ? 'bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                                : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]'
                            }`}
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-extrabold text-slate-900 text-base">{d.projectName}</h4>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              {d.environment}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                              {d.provider}
                            </span>

                            {/* Status Tag */}
                            {d.status === 'building' && (
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 animate-pulse">
                                <RefreshCw size={10} className="animate-spin text-amber-700" />
                                Building on Vercel...
                              </span>
                            )}
                            {d.status === 'error' && (
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-300 flex items-center gap-1">
                                <AlertTriangle size={10} className="text-red-600" />
                                Build Failed
                              </span>
                            )}
                            {d.status === 'ready' && (
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                                <CheckCircle2 size={10} className="text-emerald-600" />
                                Live &amp; Ready
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 mt-1 text-xs flex-wrap">
                            <a
                              href={d.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline font-semibold flex items-center gap-1"
                            >
                              {d.url} <ArrowUpRight size={12} />
                            </a>
                            <span className="text-slate-400">•</span>
                            <span className="text-slate-500 text-[11px]">
                              Assigned Team: <strong className="text-slate-700">{d.creator || 'Dharani & Bala Varshini'}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-3 text-right pt-2 md:pt-0 border-t md:border-t-0 border-slate-200/60">
                        <div>
                          <div className="flex items-center gap-1.5 md:justify-end">
                            {d.status === 'ready' && (
                              <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                HTTP {d.httpStatus || 200} OK
                              </span>
                            )}
                            {d.status === 'building' && (
                              <span className="text-xs font-black text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300">
                                🟡 In Build Pipeline
                              </span>
                            )}
                            {d.status === 'error' && (
                              <span className="text-xs font-black text-red-700 bg-red-100 px-2 py-0.5 rounded-md border border-red-300">
                                ❌ Build Exit 1
                              </span>
                            )}
                            <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                              ⚡ {d.responseTimeMs}ms
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 md:justify-end mt-1">
                            <Clock size={11} /> Checked: Just now (Live)
                          </div>
                        </div>

                        <a
                          href={d.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          Visit <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>

                    {/* Middle Section: Real-time Build Pipeline & Error Alerts */}
                    {d.status === 'building' && (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/90 text-xs text-amber-900 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold flex items-center gap-1.5 text-amber-950">
                            <RefreshCw size={13} className="animate-spin text-amber-600" />
                            Vercel Automated Build In Progress...
                          </span>
                          <span className="text-[11px] font-mono text-amber-800 font-semibold bg-amber-100 px-2 py-0.5 rounded">
                            Branch: {d.commitBranch || 'main'}
                          </span>
                        </div>
                        <p className="text-amber-800 text-[11px]">
                          GitHub Push Trigger: <strong className="font-semibold text-amber-950">&quot;{d.commitMessage}&quot;</strong> ({d.commitSha ? `#${d.commitSha}` : 'HEAD'}). Vercel is executing compile and bundle steps.
                        </p>
                        <div className="w-full bg-amber-200/80 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-amber-500 h-full w-3/4 rounded-full animate-pulse"></div>
                        </div>
                      </div>
                    )}

                    {d.status === 'error' && (
                      <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-xs text-red-900 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-extrabold text-red-800 text-sm">
                            <AlertTriangle size={16} className="text-red-600 shrink-0" />
                            Vercel Build Compilation Failure Detected
                          </div>
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-red-200 text-red-800 border border-red-300">
                            Exit Code 1
                          </span>
                        </div>
                        <p className="text-red-700 text-xs">
                          Deployment failed while building commit <strong className="font-mono text-red-950">&quot;{d.commitMessage}&quot;</strong>. Fix code and re-push to GitHub.
                        </p>
                        <div className="p-3 rounded-xl bg-slate-900 text-red-400 font-mono text-[11px] leading-relaxed border border-red-900/60 overflow-x-auto shadow-inner">
                          <div className="text-[10px] text-slate-400 border-b border-slate-800 pb-1 mb-1.5 flex items-center justify-between font-sans">
                            <span>Vercel Build Log Output</span>
                            <span className="text-red-400 font-mono">TS / Next.js Error</span>
                          </div>
                          <code>{d.buildError || "TypeScript Error TS2339: Property does not exist. Command 'npm run build' exited with status 1."}</code>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-red-800 pt-1">
                          <Bell size={13} className="text-red-600 shrink-0" />
                          <span>In-app alert notification dispatched to <strong>{d.creator || 'Dharani & Bala Varshini'}</strong> (Check top-right bell 🔔).</span>
                        </div>
                      </div>
                    )}

                    {d.status === 'ready' && (
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 text-slate-600 flex-wrap">
                          <GitBranch size={13} className="text-slate-400" />
                          <span>Branch: <code className="font-mono font-bold text-slate-800">{d.commitBranch || 'main'}</code></span>
                          <span className="text-slate-300">•</span>
                          <span>Commit: <strong className="text-slate-700">&quot;{d.commitMessage || 'Production deployment release on Vercel'}&quot;</strong></span>
                          <span className="text-slate-300">•</span>
                          <span className="font-mono text-[11px] text-slate-500">#{d.commitSha || 'latest'}</span>
                        </div>
                        <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                          <CheckCircle2 size={13} className="text-emerald-600" />
                          Live Edge Health Optimal
                        </div>
                      </div>
                    )}

                    {/* Developer Interactive Simulation & Pipeline Controls */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        <Terminal size={12} /> Test / Simulation Actions:
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* 1. Simulate Push */}
                        <button
                          onClick={() => handleDeploymentAction('simulate_push', d.projectName)}
                          disabled={deployActionLoading !== null}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          title="Simulate git push to GitHub - starts Vercel build"
                        >
                          <RefreshCw size={11} className={deployActionLoading === `simulate_push-${d.projectName}` ? 'animate-spin' : ''} />
                          Simulate Push &amp; Build
                        </button>

                        {/* 2. Test Build Error */}
                        <button
                          onClick={() => handleDeploymentAction('simulate_error', d.projectName)}
                          disabled={deployActionLoading !== null}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          title="Simulate build compilation failure and test in-app notification"
                        >
                          <AlertTriangle size={11} />
                          Test Build Error &amp; Notification
                        </button>

                        {/* 3. Mark Live */}
                        <button
                          onClick={() => handleDeploymentAction('simulate_success', d.projectName)}
                          disabled={deployActionLoading !== null}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          title="Mark deployment as live and ready"
                        >
                          <CheckCircle2 size={11} />
                          Mark Ready &amp; Live
                        </button>

                        {/* 4. Ping Edge */}
                        <button
                          onClick={() => fetchData(true)}
                          disabled={refreshing}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition flex items-center gap-1 cursor-pointer"
                          title="Ping deployment live health"
                        >
                          <RefreshCw size={11} className={refreshing ? 'animate-spin' : ''} />
                          Ping Edge
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Vercel Automated Webhook Integration Card */}
            <div className="p-5 rounded-2xl bg-slate-900 text-slate-100 space-y-3 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    ⚡ Vercel Automated Git Push &amp; Webhook Listener Active
                  </h4>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                  Ready for GitHub Pushes
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Whenever you push code changes to GitHub (<code>git push origin main</code>), Vercel automatically starts compiling and building your Next.js application, and updates the live domain (e.g. <code>https://josan-logistics.vercel.app</code>). Our CRM webhook listener captures each build in real-time. If any build error or TypeScript failure occurs, an instant alert notification is sent to the top-right bell icon 🔔 for <strong>Dharani &amp; Bala Varshini</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="text-[11px] font-mono bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 flex-1 min-w-[200px] truncate">
                  {typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/vercel` : '/api/webhooks/vercel'}
                </div>
                <button
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      navigator.clipboard.writeText(`${window.location.origin}/api/webhooks/vercel`);
                      setCopiedWebhook(true);
                      toast.success('Webhook URL copied!');
                      setTimeout(() => setCopiedWebhook(false), 2000);
                    }
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedWebhook ? <Check size={12} /> : <Copy size={12} />}
                  {copiedWebhook ? 'Copied' : 'Copy Webhook URL'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>

      {/* MODAL 1: VIEW PROJECT SCOPE & DETAILS */}
      {viewingProject && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-scale-in border border-slate-200 my-auto">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/80">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {viewingProject.status}
                  </span>
                  {getPriorityBadge(viewingProject.priority)}
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  {viewingProject.name}
                </h2>
              </div>
              <button
                onClick={() => setViewingProject(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/50 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
              {/* Scope */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Project Scope &amp; Purpose</h4>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {viewingProject.description || 'No detailed scope provided.'}
                </div>
              </div>

              {/* Progress */}
              <div className="space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp size={14} className="text-blue-600" />
                    Development Progress
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-blue-600">
                      {isEditingProgress ? progressValue : (viewingProject.progress || 0)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setProgressValue(viewingProject.progress || 0);
                        setIsEditingProgress(!isEditingProgress);
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-lg transition cursor-pointer flex items-center gap-1"
                    >
                      <Sliders size={12} />
                      <span>{isEditingProgress ? 'Cancel' : 'Update Progress'}</span>
                    </button>
                  </div>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(4, isEditingProgress ? progressValue : (viewingProject.progress || 0))}%` }}
                  />
                </div>

                {isEditingProgress && (
                  <div className="pt-2 space-y-3 border-t border-slate-200/80 animate-in fade-in-50">
                    {/* Quick Milestones */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Presets:</span>
                      {[
                        { label: '25% Setup', val: 25 },
                        { label: '50% Core APIs', val: 50 },
                        { label: '75% QA Testing', val: 75 },
                        { label: '100% Deployed', val: 100 },
                      ].map((m) => (
                        <button
                          key={m.val}
                          type="button"
                          onClick={() => setProgressValue(m.val)}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition cursor-pointer ${progressValue === m.val
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* Slider */}
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={progressValue}
                        onChange={(e) => setProgressValue(Number(e.target.value))}
                        className="flex-1 accent-blue-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                      />
                      <span className="text-xs font-mono font-bold text-slate-700 min-w-[38px] text-right">
                        {progressValue}%
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={savingProgress}
                        onClick={handleSaveProjectProgress}
                        className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Check size={13} />
                        <span>{savingProgress ? 'Saving...' : 'Save Progress'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Team Members List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Assigned Team &amp; Interns ({parseTeamMembers(viewingProject.teamMembers).length})
                </h4>
                <div className="space-y-2">
                  {parseTeamMembers(viewingProject.teamMembers).map((m, idx) => {
                    const isMe = isMemberMatchingUser(m, user);
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border flex items-center justify-between text-xs ${m.roleType === 'lead'
                            ? 'bg-amber-50/50 border-amber-200'
                            : isMe
                              ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-500/30'
                              : 'bg-white border-slate-200'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {m.roleType === 'lead' ? (
                            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-700 flex items-center justify-center font-bold">
                              <Crown size={14} />
                            </div>
                          ) : (
                            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                              <User size={14} />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {m.name}
                              {isMe && <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.2 rounded font-bold">You</span>}
                            </div>
                            <div className="text-[11px] text-slate-500 font-medium">{m.designation}</div>
                          </div>
                        </div>

                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/80 border border-slate-200 text-slate-600">
                          {m.roleType}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
              <button
                onClick={() => setViewingProject(null)}
                className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW BUG DETAILS */}
      {viewingBug && (() => {
        const details = parseBugDetails(viewingBug.description);
        const projName = viewingBug.project?.name || projects.find(p => p.id === viewingBug.projectId)?.name || 'General Platform';
        const isAssignedToMe = isBugAssignedToMe(viewingBug);

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-scale-up">
              {/* Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                    <Bug size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {details.bugId && (
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                          {details.bugId}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-mono">
                        #{viewingBug.id.slice(-6).toUpperCase()}
                      </span>
                      {getStatusBadge(viewingBug.status)}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1 line-clamp-2">
                      {viewingBug.title}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => setViewingBug(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar text-xs">
                {/* Meta details */}
                <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Project</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{projName}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Module</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{details.module || 'General'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Severity</span>
                    <div className="mt-0.5">{getSeverityBadge(viewingBug.severity)}</div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Assignee</span>
                    <p className={`font-semibold mt-0.5 ${isAssignedToMe ? 'text-blue-600' : 'text-slate-700'}`}>
                      {getAssigneeName(viewingBug.assigneeId)} {isAssignedToMe ? '(You)' : ''}
                    </p>
                  </div>
                </div>

                {/* Defect Description */}
                {(details.defectDescription || details.rawText) && (
                  <div className="space-y-1">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Defect Description / Steps</h4>
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {details.defectDescription || details.rawText}
                    </div>
                  </div>
                )}

                {/* Expected vs Actual */}
                {(details.expectedResult || details.actualResult) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {details.expectedResult && (
                      <div className="space-y-1">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Expected Result</h4>
                        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100 text-slate-700 leading-relaxed">
                          {details.expectedResult}
                        </div>
                      </div>
                    )}
                    {details.actualResult && (
                      <div className="space-y-1">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-rose-600">Actual Result</h4>
                        <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 text-slate-700 leading-relaxed">
                          {details.actualResult}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Attached Evidence / Screenshot */}
                {details.evidenceUrl && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <ImageIcon size={13} className="text-slate-400" /> Attached Evidence / Screenshot:
                      </h4>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            downloadEvidenceImage(
                              details.evidenceUrl,
                              `${details.bugId || viewingBug.id.slice(-6)}-evidence.png`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-[11px] font-bold transition cursor-pointer active:scale-95 shadow-2xs"
                          title="Download attached evidence image"
                        >
                          <Download size={12} />
                          Download Image
                        </button>
                        <a
                          href={details.evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 text-[11px] font-medium"
                          title="Open image in new tab"
                        >
                          <ExternalLink size={11} />
                          Open
                        </a>
                      </div>
                    </div>

                    <div className="relative group border border-slate-200 rounded-2xl overflow-hidden bg-slate-900 p-3 flex justify-center items-center shadow-inner">
                      <img
                        src={details.evidenceUrl}
                        alt="Defect Evidence"
                        className="max-h-64 w-auto object-contain rounded-xl"
                      />
                      <div className="absolute top-2.5 right-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            downloadEvidenceImage(
                              details.evidenceUrl,
                              `${details.bugId || viewingBug.id.slice(-6)}-evidence.png`
                            )
                          }
                          className="bg-slate-900/85 hover:bg-slate-900 text-white backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border border-white/20 shadow-md cursor-pointer transition active:scale-95"
                        >
                          <Download size={11} />
                          Download
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div>
                  {viewingBug.status === 'open' && (
                    <button
                      onClick={() => {
                        handleUpdateBugStatus(viewingBug.id, 'in_progress');
                        setViewingBug({ ...viewingBug, status: 'in_progress' });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-bold text-xs transition cursor-pointer"
                    >
                      Start Working ➔
                    </button>
                  )}
                  {viewingBug.status === 'in_progress' && (
                    <button
                      onClick={() => {
                        handleUpdateBugStatus(viewingBug.id, 'resolved');
                        setViewingBug({ ...viewingBug, status: 'resolved' });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={14} /> Mark Resolved
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setViewingBug(null)}
                  className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* MODAL 2: REPORT / TAG BUG */}
      {isBugModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-scale-up">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-red-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
                  <Bug size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Report &amp; Tag a Software Bug</h3>
                  <p className="text-xs text-slate-500">Log an issue and assign it to a team member</p>
                </div>
              </div>
              <button
                onClick={() => setIsBugModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateBug} className="p-6 space-y-4">
              {/* Project Select */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Project *
                </label>
                <select
                  required
                  value={newBug.projectId}
                  onChange={(e) => setNewBug({ ...newBug, projectId: e.target.value })}
                  className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-red-500"
                >
                  <option value="">Select Project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {isUserAssigned(p) ? '★ (Your Project)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Bug Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Bug / Issue Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Airway bill PDF generation fails on slow network"
                  value={newBug.title}
                  onChange={(e) => setNewBug({ ...newBug, title: e.target.value })}
                  className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Severity & Assignee */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Severity *
                  </label>
                  <select
                    value={newBug.severity}
                    onChange={(e) => setNewBug({ ...newBug, severity: e.target.value })}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-red-500"
                  >
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🟠 High</option>
                    <option value="critical">🔴 Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Tag Assignee
                  </label>
                  <select
                    value={newBug.assigneeId}
                    onChange={(e) => setNewBug({ ...newBug, assigneeId: e.target.value })}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-red-500"
                  >
                    <option value="">Unassigned</option>
                    {user && isItTeamMember(user as any, projects) && (
                      <option value={user.id}>
                        ★ {user.name} (Self Assign / You)
                      </option>
                    )}
                    {(() => {
                      const selectedProj = projects.find(p => p.id === newBug.projectId);
                      const parsedMembers = selectedProj ? parseTeamMembers(selectedProj.teamMembers) : [];

                      // Separate assigned project devs and other IT team members
                      const projectDevs: EmployeeOption[] = [];
                      const otherItTeam: EmployeeOption[] = [];

                      for (const emp of itTeamMembers) {
                        if (emp.id === user?.id) continue;
                        const isAssigned = parsedMembers.some(m => isMemberMatchingUser(m, emp));
                        if (isAssigned) {
                          projectDevs.push(emp);
                        } else {
                          otherItTeam.push(emp);
                        }
                      }

                      if (projectDevs.length > 0) {
                        return (
                          <>
                            <optgroup label="⭐ Assigned Project Developers & Leads">
                              {projectDevs.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                  {emp.name} ({emp.designation || emp.role || 'Developer'})
                                </option>
                              ))}
                            </optgroup>
                            {otherItTeam.length > 0 && (
                              <optgroup label="💻 Other IT / Tech Team Members">
                                {otherItTeam.map(emp => (
                                  <option key={emp.id} value={emp.id}>
                                    {emp.name} ({emp.designation || emp.role || 'IT Team'})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </>
                        );
                      }

                      return itTeamMembers
                        .filter(e => e.id !== user?.id)
                        .map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.designation || emp.role || 'IT Team'})
                          </option>
                        ));
                    })()}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Steps to Reproduce / Details
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe what went wrong, error logs, or steps to reproduce..."
                  value={newBug.description}
                  onChange={(e) => setNewBug({ ...newBug, description: e.target.value })}
                  className="w-full text-xs font-medium px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBugModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBug}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {isSubmittingBug ? 'Reporting...' : 'Submit & Tag Bug'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 3: CONFIGURE VERCEL DEPLOYMENT URL */}
      {isDeployModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-scale-up">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-blue-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Rocket size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Configure Vercel Deployment</h3>
                  <p className="text-xs text-slate-500">Connect Josan Logistics or any project to its live Vercel link</p>
                </div>
              </div>
              <button
                onClick={() => setIsDeployModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDeployUrl} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Project Name *
                </label>
                <select
                  value={editingDeploy.projectName}
                  onChange={(e) => setEditingDeploy({ ...editingDeploy, projectName: e.target.value })}
                  className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Josan Logistics">Josan Logistics (Dharani &amp; Bala Varshini)</option>
                  <option value="GOJOBSYNC">GOJOBSYNC (Platform)</option>
                  <option value="Josh Pets Hub">Josh Pets Hub</option>
                  <option value="The Revival International">The Revival International</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Live Vercel Deployment URL *
                </label>
                <div className="relative">
                  <input
                    type="url"
                    required
                    placeholder="https://josan-logistics.vercel.app"
                    value={editingDeploy.url}
                    onChange={(e) => setEditingDeploy({ ...editingDeploy, url: e.target.value })}
                    className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 pl-8"
                  />
                  <Rocket size={14} className="absolute left-2.5 top-3 text-slate-400" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Enter the deployed Vercel domain (e.g. <code>https://josan-logistics.vercel.app</code> or your custom domain).
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Environment
                </label>
                <select
                  value={editingDeploy.environment}
                  onChange={(e) => setEditingDeploy({ ...editingDeploy, environment: e.target.value as any })}
                  className="w-full text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                  <option value="preview">Preview Branch</option>
                </select>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-1">
                <div className="font-bold text-slate-700 flex items-center gap-1">
                  <ShieldCheck size={13} className="text-blue-500" /> Real-time Health Verification:
                </div>
                <p className="text-[11px] text-slate-500">
                  When you click &ldquo;Verify &amp; Save&rdquo;, the system sends an instant ping to the live URL to verify response latency, HTTP status code (200 OK), and Vercel edge presence.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDeployModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDeploy}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs disabled:opacity-60 flex items-center gap-2 cursor-pointer"
                >
                  {savingDeploy ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" /> Verifying Live Health...
                    </>
                  ) : (
                    'Verify & Connect Vercel'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
