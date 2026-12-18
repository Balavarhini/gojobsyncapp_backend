"use client";

import React, { useEffect, useState, useMemo } from 'react';
import {
  Loader2, Bug, CheckSquare, Plus, X, AlertCircle, Trash2,
  Crown, Code, UserCheck, Calendar, Clock, Layers, Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';
import { isItTeamMember } from '@/lib/techTeam';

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
  priority?: string;
  teamMembers?: string | ProjectTeamMember[] | null;
}

interface EmployeeData {
  id: string;
  name: string;
  email?: string;
  role?: string;
  designation?: string;
}

interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  assigneeId?: string | null;
  project: { name: string };
  dueDate: string | null;
  createdAt?: string;
}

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

export default function SprintStatusPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [employees, setEmployees] = useState<EmployeeData[]>(FALLBACK_EMPLOYEES);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    projectId: '',
    assigneeId: '',
    dueDate: '',
    status: 'todo'
  });
  const [saving, setSaving] = useState(false);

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
    return projects.find(p => p.id === taskForm.projectId);
  }, [projects, taskForm.projectId]);

  const selectedHandlers = useMemo(() => {
    return getProjectHandlers(selectedProject);
  }, [selectedProject]);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/crm/tech');
      const data = await res.json();
      if (Array.isArray(data.tasks)) setTasks(data.tasks);
      if (Array.isArray(data.projects)) setProjects(data.projects);

      if (Array.isArray(data.users) && data.users.length > 0) {
        const map = new Map<string, EmployeeData>();
        for (const fe of FALLBACK_EMPLOYEES) map.set(fe.email?.toLowerCase() || fe.id, fe);
        for (const u of data.users) map.set(u.email?.toLowerCase() || u.id, u);
        setEmployees(Array.from(map.values()));
      }
    } catch {
      toast.error('Failed to load sprint data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // When project changes in the form, dynamically auto-select the assigned project developer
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

    setTaskForm(prev => ({
      ...prev,
      projectId: projId,
      assigneeId: suggestedAssigneeId
    }));
  };

  // Grouped members for assignee dropdown
  const groupedAssignees = useMemo(() => {
    if (!selectedHandlers) {
      const devs = employees.filter(e => e.role === 'developer' || (e.designation || '').toLowerCase().includes('dev'));
      const testers = employees.filter(e => e.role === 'tester' || (e.designation || '').toLowerCase().includes('qa'));
      const others = employees.filter(e => !devs.includes(e) && !testers.includes(e) && isItTeamMember(e, projects));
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
      } else if (isItTeamMember(emp, projects)) {
        others.push(emp);
      }
    }

    return { projectDevs, testers, others };
  }, [employees, selectedHandlers, projects]);

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return toast.error('Please enter a task title');
    if (!taskForm.projectId) return toast.error('Please select a project');

    setSaving(true);
    try {
      const res = await fetch('/api/crm/tech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'task', ...taskForm })
      });
      if (!res.ok) throw new Error();
      toast.success('Task created and assigned to developer!');
      setShowTaskModal(false);
      setTaskForm({
        title: '',
        description: '',
        priority: 'medium',
        projectId: '',
        assigneeId: '',
        dueDate: '',
        status: 'todo'
      });
      fetchData();
    } catch {
      toast.error('Failed to create task');
    } finally {
      setSaving(false);
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      const res = await fetch('/api/crm/tech', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, type: 'task', data: { status: newStatus } })
      });
      if (!res.ok) throw new Error();
      toast.success('Task updated');
    } catch {
      toast.error('Failed to update task');
      fetchData();
    }
  };

  const deleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      setTasks(prev => prev.filter(t => t.id !== taskId));
      const res = await fetch(`/api/crm/tech?id=${taskId}&type=task`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Task deleted');
    } catch {
      toast.error('Failed to delete task');
      fetchData();
    }
  };

  const getAssigneeDisplay = (assigneeId: string | null | undefined) => {
    if (!assigneeId) return null;
    const emp = employees.find(e => e.id === assigneeId || e.email === assigneeId || e.name === assigneeId);
    return emp ? emp.name : 'Assigned Dev';
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent': return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 uppercase">Urgent</span>;
      case 'high': return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200 uppercase">High</span>;
      case 'medium': return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 uppercase">Medium</span>;
      case 'low': return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">Low</span>;
      default: return null;
    }
  };

  const TASK_STAGES = ['todo', 'in_progress', 'review', 'done'];
  const tasksByStage = TASK_STAGES.reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s);
    return acc;
  }, {} as Record<string, Task[]>);

  const getStageName = (s: string) => ({
    todo: 'To Do',
    in_progress: 'In Progress',
    review: 'In Review',
    done: 'Done'
  }[s] ?? s);

  const getStageColor = (s: string) => ({
    todo: 'bg-slate-400',
    in_progress: 'bg-blue-500',
    review: 'bg-violet-500',
    done: 'bg-emerald-500'
  }[s] ?? 'bg-slate-400');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400">
        <Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading Sprint Board...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      {/* Header */}
      <div className="p-4 md:p-6 pb-4 border-b border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <CheckSquare className="text-blue-600" size={24} />
              Sprint Status &amp; Tasks
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Track development sprints, assign engineers, and monitor workflow stages in real time.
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
              setTaskForm({
                title: '',
                description: '',
                priority: 'medium',
                projectId: defaultProj,
                assigneeId: defAssignee,
                dueDate: '',
                status: 'todo'
              });
              setShowTaskModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus size={16} /> New Task
          </button>
        </div>
      </div>

      {/* Sprint Board Columns */}
      <div className="flex-1 overflow-hidden px-4 md:px-6 py-6">
        <div className="flex gap-5 h-full overflow-x-auto custom-scrollbar pb-2">
          {TASK_STAGES.map(stage => (
            <div key={stage} className="flex flex-col w-[300px] shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${getStageColor(stage)}`} />
                  <span className="font-extrabold text-slate-800 text-xs sm:text-sm">{getStageName(stage)}</span>
                </div>
                <span className="text-xs font-bold bg-white text-slate-600 border border-slate-200 px-2 py-0.5 rounded-full shadow-2xs">
                  {tasksByStage[stage]?.length ?? 0}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5">
                {tasksByStage[stage]?.map(task => {
                  const assigneeName = getAssigneeDisplay(task.assigneeId);
                  return (
                    <div key={task.id} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs hover:shadow-xs transition-all space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <p className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">{task.title}</p>
                        <select
                          value={task.status}
                          onChange={e => updateTaskStatus(task.id, e.target.value)}
                          className="text-[10px] font-bold bg-slate-50 border border-slate-200 rounded-md px-1.5 py-0.5 text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-100 shrink-0"
                        >
                          {TASK_STAGES.map(s => <option key={s} value={s}>{getStageName(s)}</option>)}
                        </select>
                      </div>

                      {task.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">{task.description}</p>
                      )}

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <span className="text-[11px] font-bold text-blue-700 truncate max-w-[140px]">
                          {task.project?.name || 'General Project'}
                        </span>
                        {getPriorityBadge(task.priority)}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                        <div className="flex items-center gap-1.5 truncate">
                          {assigneeName ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                              <UserCheck size={11} className="text-blue-600" />
                              {assigneeName}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {task.dueDate && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                              <Calendar size={10} />
                              {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                          <button
                            onClick={() => deleteTask(task.id)}
                            className="text-slate-300 hover:text-red-500 transition-colors p-1 cursor-pointer"
                            title="Delete Task"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {tasksByStage[stage]?.length === 0 && (
                  <div className="h-20 border-dashed border-2 border-slate-100 rounded-xl flex items-center justify-center text-xs text-slate-400">
                    No tasks in {getStageName(stage)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* UPGRADED PROFESSIONAL NEW TASK MODAL */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-scale-up">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <CheckSquare size={18} />
                </div>
                <div>
                  <h2 className="font-extrabold text-slate-900 text-base">New Sprint Task</h2>
                  <p className="text-[11px] text-slate-500">Create, assign developer, and schedule sprint deliverable</p>
                </div>
              </div>
              <button
                onClick={() => setShowTaskModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={createTask} className="p-6 space-y-4">
              {/* Project Selection */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Project *
                </label>
                <select
                  required
                  value={taskForm.projectId}
                  onChange={e => handleProjectChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-800"
                >
                  <option value="" disabled>-- Select Project --</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Dynamic Engineering Handlers Banner */}
              {selectedHandlers && (
                <div className="p-3 rounded-xl bg-blue-50/90 border border-blue-200 text-xs space-y-1.5 animate-fadeIn">
                  <div className="font-extrabold text-blue-950 flex items-center gap-1.5">
                    <Layers size={13} className="text-blue-700" />
                    Engineering Handlers for {selectedProject?.name}:
                  </div>
                  <div className="text-[11px] text-blue-900 flex flex-wrap gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1">
                      <Crown size={12} className="text-amber-600" />
                      Lead: <strong>{selectedHandlers.leadName}</strong> ({selectedHandlers.leadRole})
                    </span>
                    <span className="flex items-center gap-1">
                      <Code size={12} className="text-blue-600" />
                      Devs: <strong>{selectedHandlers.devs.map(d => d.name).join(', ')}</strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Task Title */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Task Title *
                </label>
                <input
                  required
                  value={taskForm.title}
                  onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Implement consignment airway bill tracking API"
                  className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>

              {/* Assignee (Developer to Assign) */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Assignee (Developer to Work on This) *
                </label>
                <select
                  required
                  value={taskForm.assigneeId}
                  onChange={e => setTaskForm(p => ({ ...p, assigneeId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-800"
                >
                  <option value="">-- Select Assignee --</option>
                  {groupedAssignees.projectDevs.length > 0 && (
                    <optgroup label="⭐ Assigned Developers for this Project (Fixers & Implementers)">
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
                    <optgroup label="👥 All Other Tech Team Members">
                      {groupedAssignees.others.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} — {emp.designation || emp.role || 'Tech'}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Task Description &amp; Requirements
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={e => setTaskForm(p => ({ ...p, description: e.target.value }))}
                  rows={3}
                  placeholder="Detail the technical requirements, acceptance criteria, or endpoints..."
                  className="w-full px-3.5 py-2.5 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-slate-800"
                />
              </div>

              {/* Priority, Status & Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={e => setTaskForm(p => ({ ...p, priority: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-800"
                  >
                    <option value="low">🔵 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🟠 High</option>
                    <option value="urgent">🔴 Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Status</label>
                  <select
                    value={taskForm.status}
                    onChange={e => setTaskForm(p => ({ ...p, status: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-800"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={e => setTaskForm(p => ({ ...p, dueDate: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-800"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2.5 text-xs font-bold border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition shadow-xs disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Creating &amp; Assigning...
                    </>
                  ) : (
                    'Create Task'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
