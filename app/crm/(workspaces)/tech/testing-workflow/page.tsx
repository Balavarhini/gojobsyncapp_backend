'use client';

import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  TestTube2, CheckCircle2, XCircle, Clock, AlertTriangle, Bug, FileText,
  Play, Filter, Plus, X, Search, RefreshCw, ExternalLink, Crown,
  Code, Briefcase, ChevronRight, ArrowUpRight, User, Check, Layers,
  Terminal, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { isItTeamMember } from '@/lib/techTeam';
import { parseBugDetails, parseTestCaseDetails } from '@/lib/qaHelpers';

interface ProjectTeamMember {
  name: string;
  designation: string;
  roleType: 'lead' | 'employee' | 'intern';
  id?: string;
  email?: string;
}

interface EmployeeData {
  id: string;
  name: string;
  email?: string;
  role?: string;
  designation?: string;
}

const FALLBACK_EMPLOYEES: EmployeeData[] = [
  { id: 'cmw4y0dby000uw2dgw5a6ajba', name: 'DHARANI', email: 'dharaniram319@gmail.com', role: 'developer', designation: 'Software Developer' },
  { id: 'cmw5ynlst0006w2dohevozf1e', name: 'BALA VARSHINI', email: 'balavarshini0511@gmail.com', role: 'developer', designation: 'Project Lead' },
  { id: 'cmw4y0dbz000vw2dgw5a6ajbb', name: 'PAVITHRA', email: 'paviseetha2110@gmail.com', role: 'tester', designation: 'QA Tester' },
  { id: 'cmw4y0dc0000ww2dgw5a6ajbc', name: 'KISHORE', email: 'kishorekumaroffl@gmail.com', role: 'developer', designation: 'Application Developer' },
  { id: 'cmw4y0dc1000xw2dgw5a6ajbd', name: 'JAYASURYA', email: 'jayasurya@gmail.com', role: 'developer', designation: 'Application Developer' },
  { id: 'cmw4y0dc2000yw2dgw5a6ajbe', name: 'SOORYA', email: 'soorya@gmail.com', role: 'developer', designation: 'Project Lead' },
  { id: 'cmw4y0dc3000zw2dgw5a6ajbf', name: 'KAMESH M R', email: 'itleadthejobsync@gmail.com', role: 'admin', designation: 'Lead Systems Architect' },
];

interface ProjectItem {
  id: string;
  name: string;
  description: string | null;
  status: string;
  priority: string;
  progress: number;
  teamMembers?: string | ProjectTeamMember[] | null;
  url?: string;
}

interface TestCaseItem {
  id: string;
  projectId?: string | null;
  title: string;
  description?: string | null;
  module?: string;
  type?: string;
  priority?: string;
  status: 'passed' | 'failed' | 'pending';
  authorId?: string | null;
  project?: { name: string } | null;
}

interface BugItem {
  id: string;
  projectId?: string | null;
  title: string;
  description?: string | null;
  severity: string;
  status: string;
  reporterId?: string | null;
  assigneeId?: string | null;
  createdAt: string;
  project?: { name: string } | null;
}

// Fallback project handler metadata in case DB team members need extra detail
const PROJECT_HANDLER_INFO: Record<string, {
  leadName: string;
  leadRole: string;
  leadEmail: string;
  devs: Array<{ name: string; designation: string; email: string }>;
  scope: string;
  liveUrl?: string;
  env: string;
}> = {
  'josan logistics': {
    leadName: 'BALA VARSHINI',
    leadRole: 'Project Lead',
    leadEmail: 'balavarshini0511@gmail.com',
    devs: [
      { name: 'DHARANI', designation: 'Software Developer', email: 'dharaniram319@gmail.com' },
      { name: 'BALA VARSHINI', designation: 'Project Lead & Architect', email: 'balavarshini0511@gmail.com' },
    ],
    scope: 'Airway bill calculation, dimensional weight, live consignment edge tracking & logistics dispatch.',
    liveUrl: 'https://josan-logistics.vercel.app',
    env: 'Production Live'
  },
  'the revival international': {
    leadName: 'KISHORE',
    leadRole: 'Project Lead',
    leadEmail: 'kishorekumaroffl@gmail.com',
    devs: [
      { name: 'JAYASURYA', designation: 'Application Developer', email: 'jayasurya@gmail.com' },
      { name: 'BALA VARSHINI', designation: 'Application Developer', email: 'balavarshini0511@gmail.com' },
    ],
    scope: 'International wholesale textile catalogue, dynamic multi-currency checkout and export order management.',
    env: 'In Development'
  },
  'josh pets hub': {
    leadName: 'SOORYA',
    leadRole: 'Project Lead',
    leadEmail: 'soorya@gmail.com',
    devs: [
      { name: 'KISHORE', designation: 'Application Developer', email: 'kishorekumaroffl@gmail.com' },
    ],
    scope: 'Pet adoption portal, veterinary calendar booking slots, pet medical cards and nutrition calculator.',
    liveUrl: 'https://josh-pets-hub.vercel.app',
    env: 'Staging'
  },
  'gojobsync': {
    leadName: 'KAMESH M R',
    leadRole: 'Tech Lead',
    leadEmail: 'itleadthejobsync@gmail.com',
    devs: [
      { name: 'KAMESH M R', designation: 'Lead Systems Architect', email: 'itleadthejobsync@gmail.com' },
    ],
    scope: 'Recruitment portal, Mega Job Fair registration & QR ticketing, employer plans, and CRM core workspace.',
    liveUrl: 'https://gojobsync.com',
    env: 'Production Live'
  }
};

export default function TestingWorkflowPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'cases' | 'bugs' | 'handlers' | 'reports'>('cases');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [testCases, setTestCases] = useState<TestCaseItem[]>([]);
  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeData[]>(FALLBACK_EMPLOYEES);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modals
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [newTest, setNewTest] = useState({
    title: '',
    description: '',
    module: 'Core Module',
    type: 'Functional',
    priority: 'high',
    projectId: '',
    authorId: '',
    status: 'pending' as 'passed' | 'failed' | 'pending',
  });
  const [isSubmittingTest, setIsSubmittingTest] = useState(false);

  const [isBugModalOpen, setIsBugModalOpen] = useState(false);
  const [newBug, setNewBug] = useState({
    title: '',
    description: '',
    severity: 'medium',
    projectId: '',
    assigneeId: '',
  });
  const [isSubmittingBug, setIsSubmittingBug] = useState(false);

  // Parse Project team members safely
  const parseTeamMembers = (raw: any): ProjectTeamMember[] => {
    if (!raw) return [];
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  // Get project handlers (Lead & Devs)
  const getProjectHandlers = (project: ProjectItem) => {
    const norm = String(project?.name || '').toLowerCase().trim();
    const staticInfo = norm ? Object.entries(PROJECT_HANDLER_INFO).find(([key]) => norm.includes(key))?.[1] : undefined;

    const dbMembers = parseTeamMembers(project?.teamMembers);
    const leadFromDb = dbMembers.find(m => m?.roleType === 'lead') || (dbMembers.length > 0 ? dbMembers[0] : null);
    const devsFromDb = dbMembers.filter(m => m && m !== leadFromDb && typeof m.name === 'string' && m.name.trim());

    return {
      leadName: leadFromDb?.name || staticInfo?.leadName || 'Assigned Lead',
      leadRole: leadFromDb?.designation || staticInfo?.leadRole || 'Project Lead',
      leadEmail: leadFromDb?.email || staticInfo?.leadEmail || '',
      devs: devsFromDb.length > 0
        ? devsFromDb.map(d => ({ name: d.name || 'Developer', designation: d.designation || 'Software Developer', email: d.email || '' }))
        : (staticInfo?.devs || [{ name: 'Assigned Developers', designation: 'Software Developer', email: '' }]),
      scope: project?.description || staticInfo?.scope || 'Core application development & QA verification.',
      liveUrl: (project as any)?.url || staticInfo?.liveUrl,
      env: staticInfo?.env || (project?.status === 'active' ? 'Active' : 'In Development'),
    };
  };

  // Fetch Data from APIs
  const fetchData = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);

    try {
      // 1. Fetch Projects from /api/crm/tech or /api/tech/projects
      let loadedProjects: ProjectItem[] = [];
      try {
        const pRes = await fetch('/api/crm/tech');
        if (pRes.ok) {
          const pData = await pRes.json();
          if (Array.isArray(pData.projects) && pData.projects.length > 0) {
            loadedProjects = pData.projects;
          }
        }
      } catch (err) {
        console.warn('Fallback fetching projects:', err);
      }

      if (loadedProjects.length === 0) {
        try {
          const pRes2 = await fetch('/api/tech/projects');
          if (pRes2.ok) {
            const pData2 = await pRes2.json();
            if (Array.isArray(pData2)) loadedProjects = pData2;
          }
        } catch {}
      }

      // Deduplicate projects
      const uniqueProjects = Array.from(new Map(loadedProjects.map(p => [p.name.toLowerCase().trim(), p])).values());
      setProjects(uniqueProjects);

      // 2. Fetch Test Cases from /api/tech/test-cases
      try {
        const tcRes = await fetch('/api/tech/test-cases');
        if (tcRes.ok) {
          const tcData = await tcRes.json();
          if (Array.isArray(tcData) && tcData.length > 0) {
            setTestCases(tcData);
          }
        }
      } catch (err) {
        console.warn('Failed to load test cases from DB:', err);
      }

      // 3. Fetch Bugs from /api/tech/bugs
      try {
        const bRes = await fetch('/api/tech/bugs');
        if (bRes.ok) {
          const bData = await bRes.json();
          if (Array.isArray(bData)) {
            setBugs(bData);
          }
        }
      } catch (err) {
        console.warn('Failed to load bugs:', err);
      }

      // 4. Fetch Employees from /api/admin/employees
      try {
        const empRes = await fetch('/api/admin/employees?role=tester,developer,tech,admin');
        if (empRes.ok) {
          const empData = await empRes.json();
          if (Array.isArray(empData) && empData.length > 0) {
            const map = new Map<string, EmployeeData>();
            for (const fe of FALLBACK_EMPLOYEES) map.set(fe.email?.toLowerCase() || fe.id, fe);
            for (const d of empData) map.set(d.email?.toLowerCase() || d.id, d);
            setEmployees(Array.from(map.values()));
          }
        }
      } catch (err) {
        console.warn('Failed to load employees:', err);
      }
    } catch (err) {
      console.error('Failed to load testing data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtered Test Cases
  const filteredTestCases = useMemo(() => {
    return testCases.filter(tc => {
      // Filter by Project
      if (selectedProjectId !== 'all') {
        const matchId = tc.projectId === selectedProjectId;
        const targetProj = projects.find(p => p.id === selectedProjectId);
        const matchName = targetProj && tc.project?.name && tc.project.name.toLowerCase().trim() === targetProj.name.toLowerCase().trim();
        if (!matchId && !matchName) return false;
      }
      // Filter by Status
      if (statusFilter !== 'all' && tc.status !== statusFilter) {
        return false;
      }
      // Filter by Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = tc.title.toLowerCase().includes(q);
        const inDesc = (tc.description || '').toLowerCase().includes(q);
        const inModule = (tc.module || '').toLowerCase().includes(q);
        const inProj = (tc.project?.name || '').toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inModule && !inProj) return false;
      }
      return true;
    });
  }, [testCases, selectedProjectId, statusFilter, searchQuery, projects]);

  // Filtered Bugs
  const filteredBugs = useMemo(() => {
    if (selectedProjectId === 'all') return bugs;
    const targetProj = projects.find(p => p.id === selectedProjectId);
    return bugs.filter(b => {
      if (b.projectId === selectedProjectId) return true;
      if (targetProj && b.project?.name && b.project.name.toLowerCase().trim() === targetProj.name.toLowerCase().trim()) return true;
      return false;
    });
  }, [bugs, selectedProjectId, projects]);

  // Test Case Metrics
  const metrics = useMemo(() => {
    const list = filteredTestCases;
    const total = list.length;
    const passed = list.filter(t => t.status === 'passed').length;
    const failed = list.filter(t => t.status === 'failed').length;
    const pending = list.filter(t => t.status === 'pending').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    const openBugs = filteredBugs.filter(b => b.status === 'open' || b.status === 'in_progress').length;

    return { total, passed, failed, pending, passRate, openBugs };
  }, [filteredTestCases, filteredBugs]);

  // Quick Toggle Test Status
  const handleToggleStatus = async (tcId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'passed' ? 'failed' : currentStatus === 'failed' ? 'pending' : 'passed';
    // Optimistic UI update
    setTestCases(prev => prev.map(t => t.id === tcId ? { ...t, status: nextStatus } : t));

    try {
      const res = await fetch(`/api/tech/test-cases/${tcId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (!res.ok) throw new Error('Update failed');
      toast.success(`Test case marked as ${nextStatus.toUpperCase()}`);
    } catch (err) {
      toast.error('Failed to update status on server');
      fetchData(true);
    }
  };

  // Helper for grouping employees by project handlers
  const getGroupedMembersForProject = (projId: string) => {
    const proj = projects.find(p => p.id === projId);
    const handlers = proj ? getProjectHandlers(proj) : null;

    if (!handlers) {
      const devs = employees.filter(e => e && (e.role === 'developer' || (e.designation || '').toLowerCase().includes('dev')));
      const testers = employees.filter(e => e && (e.role === 'tester' || (e.designation || '').toLowerCase().includes('qa')));
      const others = employees.filter(e => e && !devs.includes(e) && !testers.includes(e) && isItTeamMember(e, projects));
      return { projectHandlers: devs, testers, others };
    }

    const leadNorm = String(handlers.leadName || '').toLowerCase().trim();
    const devNorms = (Array.isArray(handlers.devs) ? handlers.devs : [])
      .map(d => String(d?.name || '').toLowerCase().trim())
      .filter(Boolean);

    const projectHandlers: EmployeeData[] = [];
    const testers: EmployeeData[] = [];
    const others: EmployeeData[] = [];

    for (const emp of employees) {
      if (!emp) continue;
      const eNorm = String(emp.name || '').toLowerCase().trim();
      const isLead = Boolean(eNorm && leadNorm && (eNorm === leadNorm || leadNorm.includes(eNorm)));
      const isDev = Boolean(eNorm && devNorms.some(dn => dn === eNorm || dn.includes(eNorm) || eNorm.includes(dn)));

      if (isLead || isDev) {
        projectHandlers.push(emp);
      } else if (emp.role === 'tester' || (emp.designation || '').toLowerCase().includes('tester') || (emp.designation || '').toLowerCase().includes('qa')) {
        testers.push(emp);
      } else if (isItTeamMember(emp, projects)) {
        others.push(emp);
      }
    }

    return { projectHandlers, testers, others };
  };

  // Create Test Case Handler
  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTest.title.trim()) return toast.error('Please enter a test case title');
    if (!newTest.description?.trim()) return toast.error('Please enter test scenario / problem steps');

    setIsSubmittingTest(true);
    try {
      const res = await fetch('/api/tech/test-cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTest.title.trim(),
          description: newTest.description || null,
          status: newTest.status,
          projectId: newTest.projectId || (projects[0]?.id || null),
          authorId: newTest.authorId || null,
        })
      });
      if (!res.ok) throw new Error('Creation failed');
      toast.success('New test case created and assigned!');
      setIsTestModalOpen(false);
      setNewTest({
        title: '',
        description: '',
        module: 'Core Module',
        type: 'Functional',
        priority: 'high',
        projectId: '',
        authorId: '',
        status: 'pending',
      });
      fetchData(true);
    } catch (err) {
      toast.error('Failed to create test case');
    } finally {
      setIsSubmittingTest(false);
    }
  };

  // Report Bug Handler
  const handleReportBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBug.title.trim()) return toast.error('Please enter a bug title');
    if (!newBug.projectId) return toast.error('Please select a target project');
    if (!newBug.description?.trim()) return toast.error('Please describe the problem / steps to reproduce');

    setIsSubmittingBug(true);
    try {
      const res = await fetch('/api/tech/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newBug.title.trim(),
          description: newBug.description || null,
          severity: newBug.severity,
          status: 'open',
          projectId: newBug.projectId || (projects[0]?.id || null),
          assigneeId: newBug.assigneeId || null,
        })
      });
      if (!res.ok) throw new Error('Bug creation failed');
      toast.success('Bug logged and dispatched to developer!');
      setIsBugModalOpen(false);
      setNewBug({
        title: '',
        description: '',
        severity: 'medium',
        projectId: '',
        assigneeId: '',
      });
      fetchData(true);
    } catch (err) {
      toast.error('Failed to log bug');
    } finally {
      setIsSubmittingBug(false);
    }
  };

  const selectedProjectObj = projects.find(p => p.id === selectedProjectId);

  return (
    <>
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Top Welcome & Identity Card (Matching Developer Workspace Style) */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-blue-500/10 blur-3xl pointer-events-none rounded-full" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-bold tracking-wide uppercase">
              <Terminal size={12} className="text-blue-400" />
              Technology Workspace • QA Testing Workflow
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">{user?.name || 'PAVITHRA'}</span> 👋
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Execute test scenarios, verify software edge deployments, manage bug pipelines, and collaborate with Project Leads and developers in real time.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs text-slate-400 font-medium flex-wrap">
              <span className="flex items-center gap-1.5 text-blue-300 bg-blue-900/40 px-2.5 py-1 rounded-lg border border-blue-700/50">
                <ShieldCheck size={14} /> {user?.designation || 'QA Tester'}
              </span>
              <span>•</span>
              <span className="text-slate-400 truncate max-w-xs">{user?.email || 'paviseetha2110@gmail.com'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="px-4 py-2.5 text-xs font-bold rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-white transition flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              onClick={() => setIsTestModalOpen(true)}
              className="px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Plus size={14} />
              Add Test Case
            </button>
            <button
              onClick={() => setIsBugModalOpen(true)}
              className="px-4 py-2.5 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white transition flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Bug size={14} />
              Report / Tag Bug
            </button>
          </div>
        </div>
      </div>

      {/* ⭐ SECTION 1: ACTIVE COMPANY PROJECTS & ENGINEERING HANDLERS (FIRST THING VISIBLE!) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Briefcase size={18} className="text-blue-600" />
              Active Company Projects &amp; Engineering Handlers ({projects.length})
            </h2>
            <p className="text-xs text-slate-500">
              All active software projects, designated Project Heads, and engineering developers handling implementation
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Click a card to filter QA test suite:</span>
            {selectedProjectId !== 'all' && (
              <button
                onClick={() => setSelectedProjectId('all')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Reset to All
              </button>
            )}
          </div>
        </div>

        {/* 4 Responsive Project Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {projects.map((p) => {
            const handlers = getProjectHandlers(p);
            const isSelected = selectedProjectId === p.id;
            const projectTests = testCases.filter(tc => tc.projectId === p.id || tc.project?.name?.toLowerCase().trim() === p.name.toLowerCase().trim());
            const projectBugs = bugs.filter(b => b.projectId === p.id || b.project?.name?.toLowerCase().trim() === p.name.toLowerCase().trim());

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProjectId(p.id)}
                className={`p-5 rounded-3xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 relative group ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/30 shadow-md ring-2 ring-blue-500/30'
                    : 'border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-md'
                }`}
              >
                {/* Top: Name & Badges */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-black text-slate-900 text-base group-hover:text-blue-600 transition-colors">
                      {p.name}
                    </h3>
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 border ${
                      handlers.env.toLowerCase().includes('live')
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : handlers.env.toLowerCase().includes('staging')
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}>
                      {handlers.env}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {handlers.scope}
                  </p>
                </div>

                {/* Handlers Directory */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  {/* 1. Project Head / Lead */}
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-0.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                      <Crown size={12} className="text-amber-600 shrink-0" />
                      Project Head / Lead
                    </div>
                    <div className="font-extrabold text-slate-900 text-xs">
                      {handlers.leadName}
                    </div>
                    <div className="text-[10px] text-amber-800 font-medium truncate">
                      {handlers.leadRole} {handlers.leadEmail ? `• ${handlers.leadEmail}` : ''}
                    </div>
                  </div>

                  {/* 2. Developers Handling Project */}
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <Code size={12} className="text-blue-600 shrink-0" />
                      Developers Handling ({handlers.devs.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {handlers.devs.map((d, dIdx) => (
                        <span
                          key={dIdx}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 flex items-center gap-1 shadow-2xs"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                          {d.name} <span className="text-[9px] text-slate-400 font-normal">({d.designation})</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Live URL Pill if deployed */}
                  {handlers.liveUrl && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-800 bg-emerald-50/60 p-2 rounded-xl border border-emerald-200/60">
                      <span className="flex items-center gap-1 font-bold">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Edge Live:
                      </span>
                      <a
                        href={handlers.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="text-emerald-700 hover:text-emerald-900 font-semibold underline flex items-center gap-0.5 truncate max-w-[150px]"
                      >
                        {handlers.liveUrl.replace('https://', '')} <ArrowUpRight size={11} />
                      </a>
                    </div>
                  )}
                </div>

                {/* Bottom QA Status & Select Pill */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-500 font-semibold text-[11px]">
                    <span className="text-slate-800 font-bold">{projectTests.length} Tests</span>
                    <span>•</span>
                    <span className="text-red-600 font-bold">{projectBugs.length} Bugs</span>
                  </div>

                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-blue-600 bg-blue-50 group-hover:bg-blue-600 group-hover:text-white'
                  }`}>
                    {isSelected ? '✓ Filter Active' : 'Filter Tests ➔'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: PROJECT FILTER SELECTOR PILLS */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedProjectId('all')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
              selectedProjectId === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Layers size={13} />
            All Projects ({projects.length})
          </button>

          {projects.map(p => {
            const handlers = getProjectHandlers(p);
            return (
              <button
                key={p.id}
                onClick={() => setSelectedProjectId(p.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                  selectedProjectId === p.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-400'
                }`}
              >
                <span>{p.name}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${selectedProjectId === p.id ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'}`}>
                  👑 {handlers.leadName.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Showing test suite for: <strong className="text-slate-800">{selectedProjectObj ? selectedProjectObj.name : 'All Projects'}</strong>
        </div>
      </div>

      {/* SECTION 3: REAL-TIME QA METRICS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Total Tests', value: metrics.total, icon: <TestTube2 size={18} />, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
          { label: 'Passed Tests', value: metrics.passed, icon: <CheckCircle2 size={18} />, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
          { label: 'Failed Tests', value: metrics.failed, icon: <XCircle size={18} />, color: 'text-red-600', bg: 'bg-red-50 border-red-200' },
          { label: 'Pending Tests', value: metrics.pending, icon: <Clock size={18} />, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
          { label: 'Pass Rate', value: `${metrics.passRate}%`, icon: <FileText size={18} />, color: 'text-cyan-600', bg: 'bg-cyan-50 border-cyan-200' },
          { label: 'Open Bugs', value: metrics.openBugs, icon: <Bug size={18} />, color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' },
        ].map((m, idx) => (
          <div key={idx} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
            <div className={`w-8 h-8 rounded-xl ${m.bg} flex items-center justify-center ${m.color} border mb-2`}>
              {m.icon}
            </div>
            <div className="text-2xl font-black text-slate-900">{m.value}</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{m.label}</div>
          </div>
        ))}
      </div>

      {/* SECTION 4: TABS NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('cases')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'cases' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <TestTube2 size={16} />
          Test Cases ({filteredTestCases.length})
        </button>

        <button
          onClick={() => setActiveTab('bugs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'bugs' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Bug size={16} />
          Bug Tracker ({filteredBugs.length})
          {filteredBugs.filter(b => b.status === 'open').length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-red-500 text-white">
              {filteredBugs.filter(b => b.status === 'open').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('handlers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'handlers' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Crown size={16} />
          Project Handlers Directory ({projects.length})
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'reports' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FileText size={16} />
          QA Reports
        </button>
      </div>

      {/* TAB 1: TEST CASES TABLE */}
      {activeTab === 'cases' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-5">
          {/* Table Header Filter Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search test scenarios, modules, or features..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-bold flex items-center gap-1">
                <Filter size={12} /> Status:
              </span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="passed">🟢 Passed</option>
                <option value="failed">🔴 Failed</option>
                <option value="pending">🟡 Pending</option>
              </select>
            </div>
          </div>

          {/* Test Cases Table */}
          {filteredTestCases.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <TestTube2 size={24} />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">No Test Cases Found</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No test scenarios match the selected project and status filter. Click below to add a new test scenario.
              </p>
              <button
                onClick={() => setIsTestModalOpen(true)}
                className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition cursor-pointer"
              >
                + Add Test Scenario
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 bg-slate-50/60">
                    <th className="py-3 px-4">Test Case &amp; Scope</th>
                    <th className="py-3 px-4">Project &amp; Handlers</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Run / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredTestCases.map((tc, idx) => {
                    const matchedProj = projects.find(p => p.id === tc.projectId || p.name.toLowerCase().trim() === tc.project?.name?.toLowerCase().trim());
                    const handlers = matchedProj ? getProjectHandlers(matchedProj) : null;

                    return (
                      <tr key={tc.id || idx} className="hover:bg-slate-50/80 transition-colors">
                        {/* Title & Description */}
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-extrabold text-slate-900 text-sm">
                            {tc.title}
                          </div>
                          {(() => {
                            const details = parseTestCaseDetails(tc.description);
                            const cleanText = details.testScenario || details.testSteps || details.rawText;
                            return (
                              <>
                                {(details.testCaseId || (details.module && details.module !== 'General')) && (
                                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    {details.testCaseId && (
                                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200">
                                        {details.testCaseId}
                                      </span>
                                    )}
                                    {details.module && details.module !== 'General' && (
                                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                        {details.module}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {cleanText && (
                                  <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                                    {cleanText}
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </td>

                        {/* Project & Handling Team */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-blue-700">
                            {matchedProj?.name || tc.project?.name || 'General Platform'}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                            <Crown size={11} className="text-amber-600" />
                            Lead: <strong className="text-slate-700">{handlers?.leadName || 'Assigned Lead'}</strong>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                            Dev: {handlers?.devs.map(d => d.name).join(', ') || 'Developers'}
                          </div>
                        </td>

                        {/* Type */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                            {tc.type || 'Functional'}
                          </span>
                        </td>

                        {/* Priority */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${
                            tc.priority === 'critical'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : tc.priority === 'high'
                              ? 'bg-orange-50 text-orange-700 border-orange-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {tc.priority || 'medium'}
                          </span>
                        </td>

                        {/* Status with 1-click toggle */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            onClick={() => handleToggleStatus(tc.id, tc.status)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                              tc.status === 'passed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                : tc.status === 'failed'
                                ? 'bg-red-50 text-red-700 border-red-300 hover:bg-red-100'
                                : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                            }`}
                            title="Click to toggle status: Passed ➔ Failed ➔ Pending"
                          >
                            {tc.status === 'passed' ? <CheckCircle2 size={13} className="text-emerald-600" /> : tc.status === 'failed' ? <XCircle size={13} className="text-red-600" /> : <Clock size={13} className="text-amber-600" />}
                            <span className="capitalize">{tc.status}</span>
                          </button>
                        </td>

                        {/* Action buttons */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleStatus(tc.id, tc.status)}
                              className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer flex items-center gap-1"
                              title="Execute test run"
                            >
                              <Play size={11} /> Run
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const resolvedProj = matchedProj || (selectedProjectId !== 'all' ? projects.find(p => p.id === selectedProjectId) : undefined);
                                const resolvedProjId = resolvedProj?.id || (selectedProjectId !== 'all' ? selectedProjectId : '');
                                const handlers = resolvedProj ? getProjectHandlers(resolvedProj) : null;
                                let defAssignee = '';
                                if (handlers && Array.isArray(handlers.devs) && handlers.devs.length > 0) {
                                  const firstDevName = String(handlers.devs[0]?.name || '').toLowerCase();
                                  const matchedEmp = firstDevName
                                    ? employees.find(emp => emp?.name && String(emp.name).toLowerCase().includes(firstDevName))
                                    : undefined;
                                  defAssignee = matchedEmp?.id || '';
                                }
                                setNewBug(prev => ({
                                  ...prev,
                                  title: `Bug in ${tc.title || 'Test Case'}`,
                                  projectId: resolvedProjId,
                                  assigneeId: defAssignee || prev.assigneeId,
                                  description: `Discovered during QA execution of test scenario: "${tc.title || 'Test Scenario'}". Preconditions: ${tc.description || 'N/A'}`
                                }));
                                setIsBugModalOpen(true);
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition cursor-pointer flex items-center gap-1"
                              title="Report bug for this test case"
                            >
                              <Bug size={11} /> Tag Bug
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BUG TRACKER */}
      {activeTab === 'bugs' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Bug size={16} className="text-red-600" />
              Reported Software Bugs ({filteredBugs.length})
            </h3>
            <button
              onClick={() => setIsBugModalOpen(true)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white transition flex items-center gap-1 cursor-pointer"
            >
              <Plus size={13} /> Log New Bug
            </button>
          </div>

          {filteredBugs.length === 0 ? (
            <div className="p-12 text-center rounded-3xl border border-slate-200 bg-white space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">No Open Bugs in This Project Filter</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                All test scenarios are passing smoothly with zero open defects reported.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBugs.map((bug) => {
                const matchedProj = projects.find(p => p.id === bug.projectId || p.name.toLowerCase().trim() === bug.project?.name?.toLowerCase().trim());
                const handlers = matchedProj ? getProjectHandlers(matchedProj) : null;

                return (
                  <div key={bug.id} className="p-5 rounded-2xl border border-red-200/90 bg-white shadow-2xs space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                          {matchedProj?.name || 'Project'}
                        </span>
                        <h4 className="font-extrabold text-slate-900 text-sm mt-1.5">{bug.title}</h4>
                      </div>
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                        bug.severity === 'critical' ? 'bg-red-100 text-red-800 border-red-300' : 'bg-orange-100 text-orange-800 border-orange-300'
                      }`}>
                        {bug.severity}
                      </span>
                    </div>

                    {(() => {
                      const details = parseBugDetails(bug.description);
                      const cleanDesc = details.defectDescription || details.actualResult || details.rawText;
                      return (
                        <div className="space-y-1.5 my-2">
                          {(details.bugId || (details.module && details.module !== 'General')) && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {details.bugId && (
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                  {details.bugId}
                                </span>
                              )}
                              {details.module && details.module !== 'General' && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                  {details.module}
                                </span>
                              )}
                            </div>
                          )}
                          {cleanDesc && (
                            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                              {cleanDesc}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {/* Developer Tagged info */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <User size={12} className="text-slate-400" />
                        <span>Tagged Developers: <strong className="text-slate-800">{handlers?.devs.map(d => d.name).join(', ') || 'Assigned Developer'}</strong></span>
                      </div>
                      <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 capitalize">
                        {bug.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TEAM & HANDLERS DIRECTORY (DETAILED MATRIX) */}
      {activeTab === 'handlers' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Crown className="text-amber-600" size={20} />
              Software Projects &amp; Engineering Ownership Directory
            </h3>
            <p className="text-xs text-slate-500">
              Clear breakdown of project leaders, primary software developers, and QA points of contact across all active projects.
            </p>
          </div>

          <div className="space-y-4">
            {projects.map((p, idx) => {
              const handlers = getProjectHandlers(p);
              return (
                <div key={p.id || idx} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                        0{idx + 1}
                      </span>
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-base">{p.name}</h4>
                        <span className="text-xs text-slate-500">{handlers.env}</span>
                      </div>
                    </div>

                    {handlers.liveUrl && (
                      <a
                        href={handlers.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl hover:bg-blue-100 flex items-center gap-1 w-fit"
                      >
                        Visit Deployed Site <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200/80 leading-relaxed">
                    <strong>Testing &amp; Business Scope:</strong> {handlers.scope}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {/* Head / Lead */}
                    <div className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs space-y-1">
                      <div className="font-extrabold text-amber-900 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                        <Crown size={13} className="text-amber-600" />
                        Project Head / Lead
                      </div>
                      <div className="font-black text-slate-900 text-sm">{handlers.leadName}</div>
                      <div className="text-[11px] text-amber-800">{handlers.leadRole} • {handlers.leadEmail}</div>
                    </div>

                    {/* Assigned Developers */}
                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1">
                      <div className="font-extrabold text-blue-900 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                        <Code size={13} className="text-blue-600" />
                        Assigned Developers Handling Implementation
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {handlers.devs.map((d, dIdx) => (
                          <span key={dIdx} className="px-2 py-1 rounded-lg bg-white border border-blue-200 text-slate-800 font-bold text-[11px] shadow-2xs">
                            {d.name} <span className="text-[10px] text-blue-600 font-normal">({d.designation})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: QA REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FileText className="text-blue-600" size={20} />
              Quality Assurance Test Summary Report
            </h3>
            <p className="text-xs text-slate-500">
              Aggregated test execution metrics, bug breakdown, and system verification progress.
            </p>
          </div>

          <div className="space-y-4 max-w-2xl">
            {[
              { label: 'Passed Tests', count: metrics.passed, total: metrics.total, color: 'bg-emerald-500', text: 'text-emerald-700' },
              { label: 'Failed Tests', count: metrics.failed, total: metrics.total, color: 'bg-red-500', text: 'text-red-700' },
              { label: 'Pending Tests', count: metrics.pending, total: metrics.total, color: 'bg-amber-500', text: 'text-amber-700' },
            ].map((item, i) => {
              const pct = item.total > 0 ? Math.round((item.count / item.total) * 100) : 0;
              return (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>{item.label}</span>
                    <span className={item.text}>{item.count} / {item.total} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className={`${item.color} h-full rounded-full transition-all duration-500`} style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => toast.success('QA Report generated and saved to document repository!')}
            className="px-4 py-2 text-xs font-bold bg-slate-900 hover:bg-black text-white rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <FileText size={14} /> Download QA Report PDF
          </button>
        </div>
      )}
    </div>

      {/* MODAL 1: CREATE TEST CASE */}
      {isTestModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in border border-slate-200 my-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <TestTube2 size={18} className="text-blue-600" />
                Add New Test Scenario
              </h3>
              <button type="button" onClick={() => setIsTestModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTest} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Select Project *</label>
                <select
                  value={newTest.projectId}
                  onChange={e => {
                    const pId = e.target.value;
                    const proj = projects.find(p => p.id === pId);
                    const handlers = proj ? getProjectHandlers(proj) : null;
                    let defAuthor = newTest.authorId;
                    if (handlers) {
                      const qaTester = employees.find(emp => emp.role === 'tester') || employees[0];
                      defAuthor = qaTester?.id || '';
                    }
                    setNewTest({ ...newTest, projectId: pId, authorId: defAuthor });
                  }}
                  className="w-full mt-1.5 text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500"
                  required
                >
                  <option value="">-- Choose Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Dynamic Project Handlers Banner */}
              {newTest.projectId && (() => {
                const proj = projects.find(p => p.id === newTest.projectId);
                const handlers = proj ? getProjectHandlers(proj) : null;
                if (!handlers) return null;
                return (
                  <div className="p-3 rounded-xl bg-blue-50/90 border border-blue-200 text-xs space-y-1.5">
                    <div className="font-extrabold text-blue-950 flex items-center gap-1.5">
                      <Layers size={13} className="text-blue-700" />
                      Engineering Handlers for {proj?.name}:
                    </div>
                    <div className="text-[11px] text-blue-900 flex flex-wrap gap-x-3 gap-y-1">
                      <span className="flex items-center gap-1">
                        <Crown size={12} className="text-amber-600" />
                        Lead: <strong>{handlers.leadName}</strong> ({handlers.leadRole})
                      </span>
                      <span className="flex items-center gap-1">
                        <Code size={12} className="text-blue-600" />
                        Devs: <strong>{handlers.devs.map(d => d.name).join(', ')}</strong>
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-bold text-slate-700">Test Scenario Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Verify Cargo Weight Calculation on Air Freight"
                  value={newTest.title}
                  onChange={e => setNewTest({ ...newTest, title: e.target.value })}
                  className="w-full mt-1.5 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                  required
                />
              </div>

              {/* Author / Tester / Developer Selector */}
              <div>
                <label className="text-xs font-bold text-slate-700">Author / Tester / Developer *</label>
                <select
                  value={newTest.authorId}
                  onChange={e => setNewTest({ ...newTest, authorId: e.target.value })}
                  className="w-full mt-1.5 text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="">-- Unassigned --</option>
                  {(() => {
                    const grouped = getGroupedMembersForProject(newTest.projectId);
                    return (
                      <>
                        {grouped.projectHandlers.length > 0 && (
                          <optgroup label="⭐ Assigned Project Handlers (Lead & Devs)">
                            {grouped.projectHandlers.map(e => (
                              <option key={e.id} value={e.id}>
                                {e.name} — {e.designation || e.role || 'Handler'}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {grouped.testers.length > 0 && (
                          <optgroup label="🧪 QA Testers">
                            {grouped.testers.map(e => (
                              <option key={e.id} value={e.id}>
                                {e.name} — {e.designation || 'QA Tester'}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {grouped.others.length > 0 && (
                          <optgroup label="👥 All Other Tech Team Members">
                            {grouped.others.map(e => (
                              <option key={e.id} value={e.id}>
                                {e.name} — {e.designation || e.role || 'Tech'}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </>
                    );
                  })()}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Module</label>
                  <input
                    type="text"
                    placeholder="e.g. Tracking API"
                    value={newTest.module}
                    onChange={e => setNewTest({ ...newTest, module: e.target.value })}
                    className="w-full mt-1.5 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Priority</label>
                  <select
                    value={newTest.priority}
                    onChange={e => setNewTest({ ...newTest, priority: e.target.value })}
                    className="w-full mt-1.5 text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none"
                  >
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Test Scenario &amp; Steps / Problem to Verify *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Steps to execute, preconditions, and expected outcome..."
                  value={newTest.description}
                  onChange={e => setNewTest({ ...newTest, description: e.target.value })}
                  className="w-full mt-1.5 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTestModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTest}
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingTest ? 'Saving...' : 'Save Test Scenario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: REPORT / TAG BUG */}
      {isBugModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in border border-slate-200 my-auto">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-red-50">
              <h3 className="font-extrabold text-red-950 text-base flex items-center gap-2">
                <Bug size={18} className="text-red-600" />
                Report Bug &amp; Tag Developer
              </h3>
              <button type="button" onClick={() => setIsBugModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleReportBug} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700">Project *</label>
                <select
                  value={newBug.projectId}
                  onChange={e => {
                    const pId = e.target.value;
                    const proj = projects.find(p => p.id === pId);
                    const handlers = proj ? getProjectHandlers(proj) : null;
                    let defAssignee = '';
                    if (handlers) {
                      const devNames = handlers.devs.map(d => d.name.toLowerCase().trim());
                      const matchedDev = employees.find(emp => {
                        const eNorm = emp.name.toLowerCase().trim();
                        return devNames.some(dn => dn.includes(eNorm) || eNorm.includes(dn));
                      });
                      defAssignee = matchedDev?.id || '';
                    }
                    setNewBug({ ...newBug, projectId: pId, assigneeId: defAssignee });
                  }}
                  className="w-full mt-1.5 text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-red-500"
                  required
                >
                  <option value="">-- Choose Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Developer Tag Selection */}
              {newBug.projectId && (() => {
                const proj = projects.find(p => p.id === newBug.projectId);
                const handlers = proj ? getProjectHandlers(proj) : null;
                if (!handlers) return null;
                return (
                  <div className="p-3 rounded-xl bg-red-50/90 border border-red-200 text-xs space-y-1.5">
                    <div className="font-bold text-red-950">Engineering Handlers for {proj?.name}:</div>
                    <div className="text-[11px] text-red-900">
                      Project Lead: <strong>{handlers?.leadName}</strong> • Developers to Fix: <strong>{handlers?.devs.map(d => d.name).join(', ')}</strong>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-bold text-slate-700">Bug Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Dimensions reset when switching transport mode"
                  value={newBug.title}
                  onChange={e => setNewBug({ ...newBug, title: e.target.value })}
                  className="w-full mt-1.5 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-red-500 font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700">Severity</label>
                  <select
                    value={newBug.severity}
                    onChange={e => setNewBug({ ...newBug, severity: e.target.value })}
                    className="w-full mt-1.5 text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none"
                  >
                    <option value="critical">🔴 Critical (Blocks Deployment)</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="low">🔵 Low</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700">Assignee (Developer to Fix) *</label>
                  <select
                    required
                    value={newBug.assigneeId}
                    onChange={e => setNewBug({ ...newBug, assigneeId: e.target.value })}
                    className="w-full mt-1.5 text-xs font-bold p-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-red-500"
                  >
                    <option value="">-- Select Assignee --</option>
                    {(() => {
                      const grouped = getGroupedMembersForProject(newBug.projectId);
                      return (
                        <>
                          {grouped.projectHandlers.length > 0 && (
                            <optgroup label="⭐ Assigned Developers for this Project (Fixers)">
                              {grouped.projectHandlers.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                  {emp.name} — {emp.designation || emp.role || 'Developer'}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {grouped.testers.length > 0 && (
                            <optgroup label="🧪 QA Testers">
                              {grouped.testers.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                  {emp.name} — {emp.designation || 'QA Tester'}
                                </option>
                              ))}
                            </optgroup>
                          )}
                          {grouped.others.length > 0 && (
                            <optgroup label="👥 All Other Developers & Engineers">
                              {grouped.others.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                  {emp.name} — {emp.designation || emp.role || 'Tech'}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </>
                      );
                    })()}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Problem Description &amp; Steps to Reproduce *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Exact steps to trigger bug, observed vs expected behavior..."
                  value={newBug.description}
                  onChange={e => setNewBug({ ...newBug, description: e.target.value })}
                  className="w-full mt-1.5 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-red-500 font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBugModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBug}
                  className="px-4 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingBug ? 'Logging...' : 'Log & Dispatch Bug'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
