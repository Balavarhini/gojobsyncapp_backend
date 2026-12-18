'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus, GripVertical, AlertCircle, Play, CheckCircle2, X, Trash2, Edit2,
  Crown, Code, UserCheck, Calendar, Layers
} from 'lucide-react';
import toast from 'react-hot-toast';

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
  teamMembers?: string | ProjectTeamMember[] | null;
}

interface EmployeeData {
  id: string;
  name: string;
  email?: string;
  role?: string;
  designation?: string;
}

type ProjectTask = {
  id: string;
  title: string;
  description: string;
  status: string;
  type: string;
  priority: string;
  sprint: {
    name: string;
  };
  assignedTo: {
    name: string;
    avatar: string | null;
    designation?: string;
  } | null;
  dueDate?: string | null;
  projectId?: string;
};

const STATUSES = [
  { id: 'todo', label: 'To Do', color: 'bg-gray-100 text-gray-800' },
  { id: 'in_progress', label: 'In Progress', color: 'bg-blue-100 text-blue-800' },
  { id: 'review', label: 'In Review', color: 'bg-yellow-100 text-yellow-800' },
  { id: 'done', label: 'Done', color: 'bg-emerald-100 text-emerald-800' }
];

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

export default function SprintBoard({ projectId }: { projectId?: string }) {
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [employees, setEmployees] = useState<EmployeeData[]>(FALLBACK_EMPLOYEES);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    id: '',
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    projectId: projectId || '',
    assigneeId: '',
    dueDate: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchTasks();
    fetchProjects();
    fetchEmployees();
  }, [projectId]);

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
    return projects.find(p => p.id === newTask.projectId);
  }, [projects, newTask.projectId]);

  const selectedHandlers = useMemo(() => {
    return getProjectHandlers(selectedProject);
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/tech/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(Array.isArray(data) ? data : []);
        if (data.length > 0 && !newTask.projectId) {
          handleProjectChange(data[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    }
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

  const fetchTasks = async () => {
    try {
      const url = projectId ? `/api/tech/tasks?sprintId=${projectId}` : `/api/tech/tasks`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (error) {
      toast.error('Failed to fetch sprint tasks');
    } finally {
      setLoading(false);
    }
  };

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

    setNewTask(prev => ({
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

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title) return toast.error('Task title is required');
    if (!newTask.projectId) return toast.error('Please select a project');

    setIsSubmitting(true);
    try {
      const isEditing = !!newTask.id;
      const url = isEditing ? `/api/tech/tasks/${newTask.id}` : '/api/tech/tasks';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newTask, sprintId: newTask.projectId })
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(isEditing ? 'Task updated' : 'Task created and assigned');
      setNewTask({
        id: '',
        title: '',
        description: '',
        status: 'todo',
        priority: 'medium',
        projectId: projects[0]?.id || '',
        assigneeId: '',
        dueDate: '',
      });
      setIsModalOpen(false);
      fetchTasks();
    } catch (error) {
      toast.error('Failed to save task');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      const res = await fetch(`/api/tech/tasks/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Task deleted');
      fetchTasks();
    } catch (error) {
      toast.error('Failed to delete task');
    }
  };

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));

    try {
      const res = await fetch(`/api/tech/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Failed');
      toast.success('Task status updated');
    } catch (error) {
      toast.error('Failed to update status');
      fetchTasks();
    }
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

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-xs font-bold text-slate-500">Loading Sprint Board...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-800">Sprint Board</h2>
          <p className="text-xs text-slate-500">Manage tasks across sprint lifecycle and assign team members</p>
        </div>
        <button
          onClick={() => {
            const defProj = projectId || projects[0]?.id || '';
            handleProjectChange(defProj);
            setNewTask({
              id: '',
              title: '',
              description: '',
              status: 'todo',
              priority: 'medium',
              projectId: defProj,
              assigneeId: '',
              dueDate: '',
            });
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
        >
          <Plus size={16} /> Add Task
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {STATUSES.map(status => {
          const columnTasks = tasks.filter(t => t.status === status.id);
          return (
            <div key={status.id} className="flex flex-col bg-slate-50/70 rounded-2xl border border-slate-200/80 p-4 min-h-[500px]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">{status.label}</span>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200/80 text-[10px] font-extrabold text-slate-700">
                    {columnTasks.length}
                  </span>
                </div>
              </div>

              <div className="space-y-3 flex-1">
                {columnTasks.map(task => (
                  <div
                    key={task.id}
                    className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:shadow-xs transition space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded-md">
                        {task.sprint?.name || 'Project'}
                      </span>
                      <div className="flex items-center gap-1">
                        {getPriorityBadge(task.priority)}
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-600 transition-opacity p-0.5"
                          title="Delete task"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">{task.description}</p>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        {task.assignedTo ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                            <UserCheck size={11} className="text-blue-600" />
                            {task.assignedTo.name}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                        )}
                      </div>

                      <select
                        value={task.status}
                        onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                        className="text-[10px] font-bold bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 focus:outline-none cursor-pointer"
                      >
                        {STATUSES.map(s => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}

                {columnTasks.length === 0 && (
                  <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                    No tasks in {status.label}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <CheckCircle2 size={18} className="text-blue-600" />
                {newTask.id ? 'Edit Task' : 'Add New Task'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              {projects.length === 0 ? (
                <div className="bg-amber-50 text-amber-900 p-4 rounded-xl text-xs mb-4 border border-amber-200">
                  <strong>Note:</strong> You must create a Project first before you can add tasks. Go to 'My Workspace' to create a project.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Project *</label>
                    <select
                      required
                      value={newTask.projectId}
                      onChange={(e) => handleProjectChange(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800"
                    >
                      <option value="" disabled>Select a project</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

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

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Task Title *</label>
                    <input
                      type="text"
                      required
                      value={newTask.title}
                      onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
                      placeholder="e.g. Implement consignment airway bill tracking API"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Assignee (Developer to Assign) *</label>
                    <select
                      required
                      value={newTask.assigneeId}
                      onChange={(e) => setNewTask({ ...newTask, assigneeId: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800"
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

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Description &amp; Requirements</label>
                    <textarea
                      rows={3}
                      value={newTask.description}
                      onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none resize-none text-slate-800"
                      placeholder="Task details, endpoints, acceptance criteria..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                      <select
                        value={newTask.priority}
                        onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800"
                      >
                        <option value="low">🔵 Low</option>
                        <option value="medium">🟡 Medium</option>
                        <option value="high">🟠 High</option>
                        <option value="urgent">🔴 Urgent</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Due Date</label>
                      <input
                        type="date"
                        value={newTask.dueDate}
                        onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800"
                      />
                    </div>
                  </div>
                </>
              )}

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
                  disabled={isSubmitting || projects.length === 0}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : (newTask.id ? 'Save Changes' : 'Create Task')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
