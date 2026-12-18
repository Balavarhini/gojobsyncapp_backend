'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  AlertCircle, Search, Filter, Bug, Plus, X, Trash2, Crown, Code, 
  UserCheck, Layers, ShieldAlert, Eye, Image as ImageIcon, ExternalLink,
  CheckCircle2, Clock, RotateCcw, Check, Sparkles, Tag, Download
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { 
  parseBugDetails, 
  serializeBugDetails, 
  RichBugDetails,
  downloadEvidenceImage
} from '@/lib/qaHelpers';

interface ProjectTeamMember {
  name: string;
  designation?: string;
  roleType?: 'lead' | 'employee' | 'intern' | string;
  id?: string;
  email?: string;
}

interface ProjectData {
  id: string;
  name: string;
  description?: string | null;
  status?: string;
  teamMembers?: string | ProjectTeamMember[] | null;
}

interface EmployeeData {
  id: string;
  name: string;
  email?: string;
  role?: string;
  designation?: string;
}

type BugData = {
  id: string;
  projectId: string | null;
  title: string;
  description: string;
  status: string;
  severity: string;
  createdAt: string;
  project: {
    name: string;
  } | null;
  assigneeId: string | null;
  reporterId: string | null;
};

const PROJECT_HANDLER_INFO: Record<string, {
  leadName: string;
  leadRole: string;
  leadEmail: string;
  devs: Array<{ name: string; designation: string; email: string }>;
}> = {
  'josan logistics': {
    leadName: 'BALA VARSHINI',
    leadRole: 'Project Lead',
    leadEmail: 'balavarshini0511@gmail.com',
    devs: [
      { name: 'DHARANI', designation: 'Software Developer', email: 'dharaniram319@gmail.com' },
      { name: 'BALA VARSHINI', designation: 'Project Lead & Architect', email: 'balavarshini0511@gmail.com' },
    ]
  },
  'the revival international': {
    leadName: 'KISHORE',
    leadRole: 'Project Lead',
    leadEmail: 'kishorekumaroffl@gmail.com',
    devs: [
      { name: 'JAYASURYA', designation: 'Application Developer', email: 'jayasurya@gmail.com' },
      { name: 'BALA VARSHINI', designation: 'Application Developer', email: 'balavarshini0511@gmail.com' },
    ]
  },
  'josh pets hub': {
    leadName: 'SOORYA',
    leadRole: 'Project Lead',
    leadEmail: 'soorya@gmail.com',
    devs: [
      { name: 'KISHORE', designation: 'Application Developer', email: 'kishorekumaroffl@gmail.com' },
    ]
  },
  'gojobsync': {
    leadName: 'KAMESH M R',
    leadRole: 'Project Lead',
    leadEmail: 'itleadthejobsync@gmail.com',
    devs: [
      { name: 'KAMESH M R', designation: 'Lead Systems Architect', email: 'itleadthejobsync@gmail.com' },
    ]
  }
};

const FALLBACK_EMPLOYEES: EmployeeData[] = [
  { id: 'cmw4y0dby000uw2dgw5a6ajba', name: 'DHARANI', email: 'dharaniram319@gmail.com', role: 'developer', designation: 'Software Developer' },
  { id: 'cmw5ynlst0006w2dohevozf1e', name: 'BALA VARSHINI', email: 'balavarshini0511@gmail.com', role: 'developer', designation: 'Project Lead' },
  { id: 'cmw4y0dbz000vw2dgw5a6ajbb', name: 'PAVITHRA', email: 'paviseetha2110@gmail.com', role: 'tester', designation: 'QA Tester' },
  { id: 'cmw4y0dc0000ww2dgw5a6ajbc', name: 'KISHORE', email: 'kishorekumaroffl@gmail.com', role: 'developer', designation: 'Application Developer' },
  { id: 'cmw4y0dc1000xw2dgw5a6ajbd', name: 'JAYASURYA', email: 'jayasurya@gmail.com', role: 'developer', designation: 'Application Developer' },
  { id: 'cmw4y0dc2000yw2dgw5a6ajbe', name: 'SOORYA', email: 'soorya@gmail.com', role: 'developer', designation: 'Project Lead' },
  { id: 'cmw4y0dc3000zw2dgw5a6ajbf', name: 'KAMESH M R', email: 'itleadthejobsync@gmail.com', role: 'admin', designation: 'Lead Systems Architect' },
];

export default function BugTracker() {
  const { user } = useAuth();
  const [bugs, setBugs] = useState<BugData[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [employees, setEmployees] = useState<EmployeeData[]>(FALLBACK_EMPLOYEES);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [statusTab, setStatusTab] = useState<string>('all'); // all, open, in_progress, fixed, reopened, closed

  // Create Bug Modal Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBug, setNewBug] = useState({
    bugId: '',
    title: '',
    module: 'Authentication',
    defectDescription: '',
    expectedResult: '',
    actualResult: '',
    severity: 'high',
    priority: 'P2 - High',
    projectId: '',
    assigneeId: '',
    evidenceUrl: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Detailed Bug View Modal State
  const [activeBugDetail, setActiveBugDetail] = useState<{ bug: BugData; details: RichBugDetails } | null>(null);

  useEffect(() => {
    fetchBugs();
    fetchProjects();
    fetchEmployees();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/tech/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(Array.isArray(data) ? data : []);
      }
    } catch (e) {}
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/admin/employees?role=developer,tester,tech,admin');
      if (res.ok) {
        const data: EmployeeData[] = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const map = new Map<string, EmployeeData>();
          for (const fe of FALLBACK_EMPLOYEES) map.set(fe.email?.toLowerCase() || fe.id, fe);
          for (const d of data) map.set(d.email?.toLowerCase() || d.id, d);
          setEmployees(Array.from(map.values()));
        }
      }
    } catch (e) {}
  };

  const fetchBugs = async () => {
    try {
      const res = await fetch('/api/tech/bugs');
      if (res.ok) {
        const data = await res.json();
        setBugs(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      toast.error('Failed to fetch bugs');
    } finally {
      setLoading(false);
    }
  };

  const parseTeamMembers = (raw: any): ProjectTeamMember[] => {
    if (!raw) return [];
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const getProjectHandlers = (project: ProjectData | undefined) => {
    if (!project) return null;
    const norm = project.name.toLowerCase().trim();
    const staticInfo = Object.entries(PROJECT_HANDLER_INFO).find(([key]) => norm.includes(key))?.[1];

    const dbMembers = parseTeamMembers(project.teamMembers);
    const leadFromDb = dbMembers.find(m => m.roleType === 'lead') || (dbMembers.length > 0 ? dbMembers[0] : null);
    const devsFromDb = dbMembers.filter(m => m !== leadFromDb);

    return {
      leadName: leadFromDb?.name || staticInfo?.leadName || 'Assigned Lead',
      leadRole: leadFromDb?.designation || staticInfo?.leadRole || 'Project Lead',
      leadEmail: leadFromDb?.email || staticInfo?.leadEmail || '',
      devs: devsFromDb.length > 0
        ? devsFromDb.map(d => ({ name: d.name, designation: d.designation || 'Software Developer', email: d.email || '' }))
        : (staticInfo?.devs || [{ name: 'Assigned Developers', designation: 'Software Developer', email: '' }]),
    };
  };

  const selectedProject = useMemo(() => {
    return projects.find(p => p.id === newBug.projectId);
  }, [projects, newBug.projectId]);

  const selectedHandlers = useMemo(() => {
    return getProjectHandlers(selectedProject);
  }, [selectedProject]);

  const handleProjectChange = (projId: string) => {
    const proj = projects.find(p => p.id === projId);
    const handlers = getProjectHandlers(proj);

    let suggestedAssigneeId = '';
    if (proj && handlers) {
      const devNames = handlers.devs.map(d => d.name.toLowerCase().trim());
      const leadName = handlers.leadName.toLowerCase().trim();

      const matchedDev = employees.find(e => {
        const eNorm = e.name.toLowerCase().trim();
        return devNames.some(dn => dn.includes(eNorm) || eNorm.includes(dn));
      });

      const matchedLead = employees.find(e => {
        const eNorm = e.name.toLowerCase().trim();
        return leadName.includes(eNorm) || eNorm.includes(leadName);
      });

      suggestedAssigneeId = matchedDev?.id || matchedLead?.id || '';
    }

    setNewBug(prev => ({
      ...prev,
      projectId: projId,
      assigneeId: suggestedAssigneeId
    }));
  };

  const groupedAssignees = useMemo(() => {
    if (!selectedHandlers) {
      const devs = employees.filter(e => e.role === 'developer' || (e.designation || '').toLowerCase().includes('dev'));
      const testers = employees.filter(e => e.role === 'tester' || (e.designation || '').toLowerCase().includes('qa'));
      const others = employees.filter(e => !devs.includes(e) && !testers.includes(e));
      return { projectDevs: devs, testers, others };
    }

    const leadNorm = selectedHandlers.leadName.toLowerCase().trim();
    const devNorms = selectedHandlers.devs.map(d => d.name.toLowerCase().trim());

    const projectDevs: EmployeeData[] = [];
    const testers: EmployeeData[] = [];
    const others: EmployeeData[] = [];

    for (const emp of employees) {
      const eNorm = emp.name.toLowerCase().trim();
      const isLead = eNorm === leadNorm || leadNorm.includes(eNorm);
      const isDev = devNorms.some(dn => dn === eNorm || dn.includes(eNorm) || eNorm.includes(dn));

      if (isLead || isDev) {
        projectDevs.push(emp);
      } else if (emp.role === 'tester' || (emp.designation || '').toLowerCase().includes('tester') || (emp.designation || '').toLowerCase().includes('qa')) {
        testers.push(emp);
      } else {
        others.push(emp);
      }
    }

    return { projectDevs, testers, others };
  }, [employees, selectedHandlers]);

  // Handle image upload to Base64 string for preview & storage
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        return toast.error('Image size must be less than 2MB');
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewBug(prev => ({ ...prev, evidenceUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit New Bug
  const handleCreateBug = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBug.title) return toast.error('Bug title is required');
    if (!newBug.projectId) return toast.error('Please select a project');
    if (!newBug.defectDescription) return toast.error('Defect description / reproduction steps are required');

    setIsSubmitting(true);
    try {
      const generatedBugId = newBug.bugId || `BUG-${Date.now().toString().slice(-4)}`;
      
      const richDetails: RichBugDetails = {
        bugId: generatedBugId,
        module: newBug.module || 'General',
        defectDescription: newBug.defectDescription,
        expectedResult: newBug.expectedResult,
        actualResult: newBug.actualResult,
        priority: newBug.priority,
        evidenceUrl: newBug.evidenceUrl || null,
        rawText: newBug.defectDescription
      };

      const res = await fetch('/api/tech/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newBug.title,
          description: serializeBugDetails(richDetails),
          severity: newBug.severity,
          projectId: newBug.projectId,
          assigneeId: newBug.assigneeId || null,
          reporterId: user?.id || null,
          status: 'open'
        })
      });

      if (!res.ok) throw new Error('Failed to create bug');
      toast.success('Bug reported and assigned to developer');
      setNewBug({
        bugId: '',
        title: '',
        module: 'Authentication',
        defectDescription: '',
        expectedResult: '',
        actualResult: '',
        severity: 'high',
        priority: 'P2 - High',
        projectId: '',
        assigneeId: '',
        evidenceUrl: ''
      });
      setIsModalOpen(false);
      fetchBugs();
    } catch (error) {
      toast.error('Failed to report bug');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick Status Updater
  const updateBugStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tech/bugs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(`Bug marked as ${newStatus}`);
      fetchBugs();
      if (activeBugDetail && activeBugDetail.bug.id === id) {
        setActiveBugDetail(prev => prev ? { ...prev, bug: { ...prev.bug, status: newStatus } } : null);
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteBug = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this bug?')) return;
    try {
      const res = await fetch(`/api/tech/bugs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Bug deleted');
      fetchBugs();
    } catch (error) {
      toast.error('Failed to delete bug');
    }
  };

  const getAssigneeDisplay = (assigneeId: string | null) => {
    if (!assigneeId) return 'Unassigned';
    const emp = employees.find(e => e.id === assigneeId || e.email === assigneeId || e.name === assigneeId);
    if (!emp) return 'Assigned Developer';
    return `${emp.name} (${emp.designation || emp.role || 'Developer'})`;
  };

  // Unique modules list
  const moduleList = useMemo(() => {
    const set = new Set<string>();
    bugs.forEach(b => {
      const d = parseBugDetails(b.description);
      if (d.module) set.add(d.module);
    });
    return Array.from(set).sort();
  }, [bugs]);

  // Counts by status
  const counts = useMemo(() => {
    let open = 0, in_progress = 0, fixed = 0, reopened = 0, closed = 0;
    bugs.forEach(b => {
      const s = b.status.toLowerCase();
      if (s === 'open') open++;
      else if (s === 'in_progress') in_progress++;
      else if (s === 'fixed' || s === 'resolved') fixed++;
      else if (s === 'reopened') reopened++;
      else if (s === 'closed') closed++;
    });
    return { total: bugs.length, open, in_progress, fixed, reopened, closed };
  }, [bugs]);

  // Filtered bugs
  const filteredBugs = useMemo(() => {
    return bugs.filter(b => {
      const d = parseBugDetails(b.description);
      const matchesSearch = 
        b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (b.project?.name && b.project.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (d.bugId && d.bugId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (d.module && d.module.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (d.defectDescription && d.defectDescription.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesProject = selectedProjectId === 'all' || b.projectId === selectedProjectId;
      const matchesModule = selectedModule === 'all' || d.module === selectedModule;

      const s = b.status.toLowerCase();
      let matchesStatus = true;
      if (statusTab === 'open') matchesStatus = s === 'open';
      else if (statusTab === 'in_progress') matchesStatus = s === 'in_progress';
      else if (statusTab === 'fixed') matchesStatus = s === 'fixed' || s === 'resolved';
      else if (statusTab === 'reopened') matchesStatus = s === 'reopened';
      else if (statusTab === 'closed') matchesStatus = s === 'closed';

      return matchesSearch && matchesProject && matchesModule && matchesStatus;
    });
  }, [bugs, searchTerm, selectedProjectId, selectedModule, statusTab]);

  const getPriorityBadge = (priority: string | undefined) => {
    const p = (priority || '').toLowerCase();
    if (p.includes('p1') || p.includes('urgent') || p.includes('critical')) {
      return <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded text-[11px] font-extrabold uppercase">P1 - Urgent</span>;
    }
    if (p.includes('p2') || p.includes('high')) {
      return <span className="bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded text-[11px] font-bold uppercase">P2 - High</span>;
    }
    if (p.includes('p4') || p.includes('low')) {
      return <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[11px] font-semibold uppercase">P4 - Low</span>;
    }
    return <span className="bg-yellow-50 text-yellow-800 border border-yellow-200 px-2 py-0.5 rounded text-[11px] font-semibold uppercase">P3 - Medium</span>;
  };

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    switch(s) {
      case 'open': 
        return <span className="bg-red-50 text-red-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-red-200">🔴 Open</span>;
      case 'in_progress': 
        return <span className="bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-blue-200">⏳ In Progress</span>;
      case 'fixed':
      case 'resolved': 
        return <span className="bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-purple-200">🟣 Fixed (Verify)</span>;
      case 'reopened': 
        return <span className="bg-orange-50 text-orange-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-orange-200">🔄 Reopened</span>;
      case 'closed': 
        return <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-emerald-200">🟢 Closed</span>;
      default: 
        return <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-slate-200">{status}</span>;
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-xs font-bold text-slate-500">Loading Bug Tracker...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Bug className="text-red-600" size={24} />
              <h1 className="text-lg font-extrabold text-slate-900">Bug Tracker &amp; Defect Management</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Log, track, and assign defects to developers with complete reproduction steps and evidence.
            </p>
          </div>

          <button
            onClick={() => {
              const defaultProj = projects[0]?.id || '';
              const handlers = getProjectHandlers(projects[0]);
              let defAssignee = '';
              if (handlers) {
                const devNames = handlers.devs.map(d => d.name.toLowerCase().trim());
                const matchedDev = employees.find(e => {
                  const eNorm = e.name.toLowerCase().trim();
                  return devNames.some(dn => dn.includes(eNorm) || eNorm.includes(dn));
                });
                defAssignee = matchedDev?.id || '';
              }
              setNewBug({
                bugId: `BUG-${Date.now().toString().slice(-4)}`,
                title: '',
                module: 'Authentication',
                defectDescription: '',
                expectedResult: '',
                actualResult: '',
                severity: 'high',
                priority: 'P2 - High',
                projectId: defaultProj,
                assigneeId: defAssignee,
                evidenceUrl: ''
              });
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-700 transition shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Report a Bug
          </button>
        </div>

        {/* Filter Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input
              type="text"
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none focus:ring-1 focus:ring-red-500"
              placeholder="Search by bug ID, title, module, or steps..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:bg-white outline-none"
            >
              <option value="all">📁 All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:bg-white outline-none"
            >
              <option value="all">🧩 All Modules</option>
              {moduleList.map(mod => (
                <option key={mod} value={mod}>{mod}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Filter Tabs with Counts */}
        <div className="mt-4 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {[
            { id: 'all', label: `All (${counts.total})` },
            { id: 'open', label: `🔴 Open (${counts.open})` },
            { id: 'in_progress', label: `⏳ In Progress (${counts.in_progress})` },
            { id: 'fixed', label: `🟣 Fixed / Pending Retest (${counts.fixed})` },
            { id: 'reopened', label: `🔄 Reopened (${counts.reopened})` },
            { id: 'closed', label: `🟢 Closed (${counts.closed})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusTab === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bugs Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {filteredBugs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs font-medium space-y-2">
            <Bug className="mx-auto h-10 w-10 text-slate-300" />
            <p className="text-sm font-bold text-slate-800">No bugs found in this view</p>
            <p className="text-slate-400">All caught up or try resetting your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-extrabold uppercase text-slate-500 border-b border-slate-200 tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Defect ID &amp; Title</th>
                  <th className="px-5 py-3.5">Module &amp; Project</th>
                  <th className="px-5 py-3.5">Severity / Priority</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Assignee</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBugs.map((bug) => {
                  const details = parseBugDetails(bug.description);
                  const bugCode = details.bugId || `BUG-${bug.id.slice(-4).toUpperCase()}`;

                  return (
                    <tr key={bug.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-start gap-2">
                          <span className="font-mono text-[11px] font-extrabold bg-red-100 text-red-800 px-2 py-0.5 rounded shrink-0">
                            {bugCode}
                          </span>
                          <div>
                            <button
                              onClick={() => setActiveBugDetail({ bug, details })}
                              className="font-bold text-slate-900 text-xs text-left hover:text-red-600 hover:underline transition cursor-pointer"
                            >
                              {bug.title}
                            </button>
                            {details.defectDescription && (
                              <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 max-w-sm">
                                {details.defectDescription}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                          {details.module || 'General'}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {bug.project?.name || 'General Platform'}
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="text-[11px] font-extrabold uppercase text-slate-700">
                            {bug.severity}
                          </span>
                          {getPriorityBadge(details.priority)}
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {getStatusBadge(bug.status)}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-xs font-medium text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <UserCheck size={13} className="text-red-600" />
                          <span>{getAssigneeDisplay(bug.assigneeId)}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setActiveBugDetail({ bug, details })}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                            title="View Full Defect Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteBug(bug.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                            title="Delete Bug"
                          >
                            <Trash2 size={16} />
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

      {/* Full Defect Details Modal */}
      {activeBugDetail && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold bg-red-100 text-red-800 px-2.5 py-1 rounded-lg">
                  {activeBugDetail.details.bugId || `BUG-${activeBugDetail.bug.id.slice(-4).toUpperCase()}`}
                </span>
                <span className="text-xs font-bold bg-slate-200 text-slate-800 px-2.5 py-1 rounded-lg">
                  {activeBugDetail.details.module || 'General'}
                </span>
                <h2 className="text-sm font-extrabold text-slate-900 truncate max-w-xs">
                  {activeBugDetail.bug.title}
                </h2>
              </div>
              <button
                onClick={() => setActiveBugDetail(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Meta row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Project</span>
                  <span className="font-bold text-slate-800">{activeBugDetail.bug.project?.name || 'General'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Severity</span>
                  <span className="font-bold text-red-700 capitalize">{activeBugDetail.bug.severity}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Priority</span>
                  <span className="font-bold text-slate-800">{activeBugDetail.details.priority || 'P3 - Medium'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Status</span>
                  <span className="font-bold text-slate-800 capitalize">{activeBugDetail.bug.status}</span>
                </div>
              </div>

              {/* Problem Description / Steps */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-1">Problem Description / Steps to Reproduce:</h4>
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-800 whitespace-pre-line font-mono">
                  {activeBugDetail.details.defectDescription || activeBugDetail.details.rawText || 'No description provided.'}
                </div>
              </div>

              {/* Expected vs Actual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                  <h4 className="text-xs font-bold text-blue-900 mb-1 flex items-center gap-1">
                    <CheckCircle2 size={13} className="text-blue-600" /> Expected Result:
                  </h4>
                  <p className="text-xs text-blue-800">
                    {activeBugDetail.details.expectedResult || 'Expected standard functional outcome.'}
                  </p>
                </div>

                <div className="p-3 bg-red-50/50 border border-red-100 rounded-xl">
                  <h4 className="text-xs font-bold text-red-900 mb-1 flex items-center gap-1">
                    <AlertCircle size={13} className="text-red-600" /> Actual Result (Defect):
                  </h4>
                  <p className="text-xs text-red-800">
                    {activeBugDetail.details.actualResult || 'Defect observed as reported.'}
                  </p>
                </div>
              </div>

              {/* Evidence Screenshot if present */}
              {activeBugDetail.details.evidenceUrl && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <ImageIcon size={14} className="text-slate-500" /> Attached Evidence / Screenshot:
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          downloadEvidenceImage(
                            activeBugDetail.details.evidenceUrl,
                            `${activeBugDetail.details.bugId || 'bug'}-evidence.png`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-bold transition shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
                        title="Download attached evidence image"
                      >
                        <Download size={13} />
                        Download Image
                      </button>
                      <a
                        href={activeBugDetail.details.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 text-xs font-medium transition cursor-pointer"
                        title="Open image in new tab"
                      >
                        <ExternalLink size={12} />
                        Open Full
                      </a>
                    </div>
                  </div>

                  <div className="relative group border border-slate-200 rounded-2xl overflow-hidden bg-slate-900 p-3 flex justify-center items-center shadow-inner">
                    <img 
                      src={activeBugDetail.details.evidenceUrl} 
                      alt="Defect Evidence" 
                      className="max-h-64 sm:max-h-80 w-auto object-contain rounded-xl transition duration-200 group-hover:scale-[1.01]"
                    />

                    {/* Quick hover download button */}
                    <div className="absolute top-3 right-3 opacity-90 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={() =>
                          downloadEvidenceImage(
                            activeBugDetail.details.evidenceUrl,
                            `${activeBugDetail.details.bugId || 'bug'}-evidence.png`
                          )
                        }
                        className="bg-slate-900/85 hover:bg-slate-900 text-white backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-white/20 shadow-lg cursor-pointer transition active:scale-95"
                      >
                        <Download size={13} />
                        Download
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Retest status info */}
              {activeBugDetail.details.retestNotes && (
                <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs">
                  <span className="font-bold text-purple-900 block mb-0.5">QA Retest Verification Remarks:</span>
                  <p className="text-purple-800">{activeBugDetail.details.retestNotes}</p>
                  {activeBugDetail.details.retestedBy && (
                    <span className="text-[10px] text-purple-600 block mt-1">
                      Retested by {activeBugDetail.details.retestedBy} on {activeBugDetail.details.retestDate ? new Date(activeBugDetail.details.retestDate).toLocaleDateString() : 'N/A'}
                    </span>
                  )}
                </div>
              )}

              {/* Quick Status Change Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Quick Change Status:</span>
                <div className="flex flex-wrap gap-1.5">
                  {['open', 'in_progress', 'fixed', 'reopened', 'closed'].map(st => (
                    <button
                      key={st}
                      onClick={() => updateBugStatus(activeBugDetail.bug.id, st)}
                      className={`px-2.5 py-1 text-xs font-bold rounded-lg transition capitalize cursor-pointer ${
                        activeBugDetail.bug.status === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report a Bug Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-red-100 bg-red-50">
              <div className="flex items-center gap-2">
                <Bug size={20} className="text-red-600" />
                <h2 className="text-base font-extrabold text-slate-900">Report a Bug &amp; Tag Developer</h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateBug} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Project & Module */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Project *
                  </label>
                  <select
                    required
                    value={newBug.projectId}
                    onChange={(e) => handleProjectChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-red-500 outline-none bg-white text-slate-800"
                  >
                    <option value="">-- Choose Project --</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Module / Feature *
                  </label>
                  <input
                    type="text"
                    required
                    value={newBug.module}
                    onChange={(e) => setNewBug({ ...newBug, module: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-red-500 outline-none text-slate-800"
                    placeholder="e.g. Authentication, Booking, Reports"
                  />
                </div>
              </div>

              {/* Dynamic Handlers Banner */}
              {selectedHandlers && (
                <div className="p-3 rounded-xl bg-red-50/90 border border-red-200 text-xs space-y-1.5 animate-fadeIn">
                  <div className="font-extrabold text-red-950 flex items-center gap-1.5">
                    <ShieldAlert size={13} className="text-red-700" />
                    Engineering Handlers for {selectedProject?.name}:
                  </div>
                  <div className="text-[11px] text-red-900 flex flex-wrap gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1">
                      <Crown size={12} className="text-amber-600" />
                      Lead: <strong>{selectedHandlers.leadName}</strong> ({selectedHandlers.leadRole})
                    </span>
                    <span className="flex items-center gap-1">
                      <Code size={12} className="text-red-700" />
                      Developers to Fix: <strong>{selectedHandlers.devs.map(d => d.name).join(', ')}</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Bug Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Bug Title *
                </label>
                <input
                  type="text"
                  required
                  value={newBug.title}
                  onChange={(e) => setNewBug({ ...newBug, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-red-500 outline-none text-slate-800"
                  placeholder="e.g. Rate calculation NaN error when exceeding 25kg weight"
                />
              </div>

              {/* Problem Description / Steps to Reproduce */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Problem Description / Steps to Reproduce *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newBug.defectDescription}
                  onChange={(e) => setNewBug({ ...newBug, defectDescription: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-red-500 outline-none text-slate-800 font-mono"
                  placeholder="1. Go to consignment booking&#10;2. Enter dimensions and weight&#10;3. Observe calculation crash or unexpected error..."
                />
              </div>

              {/* Expected vs Actual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expected Result *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newBug.expectedResult}
                    onChange={(e) => setNewBug({ ...newBug, expectedResult: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-medium focus:ring-1 focus:ring-red-500"
                    placeholder="Should calculate exact tier tariff without crashing"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Actual Result (Observed) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={newBug.actualResult}
                    onChange={(e) => setNewBug({ ...newBug, actualResult: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2 text-xs font-medium focus:ring-1 focus:ring-red-500 text-red-700"
                    placeholder="Displays NaN and Submit button is disabled"
                  />
                </div>
              </div>

              {/* Severity & Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Severity</label>
                  <select
                    value={newBug.severity}
                    onChange={(e) => setNewBug({ ...newBug, severity: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold focus:ring-2 focus:ring-red-500 bg-white"
                  >
                    <option value="low">🔵 Low (Cosmetic)</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🟠 High</option>
                    <option value="critical">🔴 Critical (Blocks Deployment)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={newBug.priority}
                    onChange={(e) => setNewBug({ ...newBug, priority: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold focus:ring-2 focus:ring-red-500 bg-white"
                  >
                    <option value="P1 - Urgent">🔴 P1 - Urgent (Immediate Fix)</option>
                    <option value="P2 - High">🟠 P2 - High</option>
                    <option value="P3 - Medium">🟡 P3 - Medium</option>
                    <option value="P4 - Low">🔵 P4 - Low</option>
                  </select>
                </div>
              </div>

              {/* Assignee */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Assignee (Developer to Fix) *
                </label>
                <select
                  required
                  value={newBug.assigneeId}
                  onChange={(e) => setNewBug({ ...newBug, assigneeId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-red-500 outline-none bg-white text-slate-800"
                >
                  <option value="">-- Select Assignee --</option>
                  {groupedAssignees.projectDevs.length > 0 && (
                    <optgroup label="⭐ Assigned Developers for this Project (Fixers)">
                      {groupedAssignees.projectDevs.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} — {emp.designation || emp.role || 'Developer'}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {groupedAssignees.testers.length > 0 && (
                    <optgroup label="🧪 QA Testers">
                      {groupedAssignees.testers.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} — {emp.designation || 'QA Tester'}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {groupedAssignees.others.length > 0 && (
                    <optgroup label="👥 All Other Developers &amp; Engineers">
                      {groupedAssignees.others.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} — {emp.designation || emp.role || 'Tech'}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              {/* Evidence / Screenshot upload */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Evidence / Screenshot (Optional)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                  />
                  {newBug.evidenceUrl && (
                    <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 size={13} /> Screenshot attached
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Reporting...' : 'Report Bug & Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
