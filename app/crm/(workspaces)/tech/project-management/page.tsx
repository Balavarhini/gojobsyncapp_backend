"use client";

import React, { useEffect, useState } from 'react';
import {
  Loader2, FolderKanban, Plus, X, Search,
  Calendar, CheckSquare, Bug, ChevronRight, Trash2,
  Users, Crown, GraduationCap, Briefcase, Edit2, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface ProjectTeamMember {
  id?: string;
  email?: string;
  name: string;
  designation: string;
  roleType: 'lead' | 'employee' | 'intern';
}

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  progress: number;
  dueDate: string | null;
  teamMembers?: string | ProjectTeamMember[] | null;
  tasks: { id: string; status: string }[];
  bugs: { id: string; status: string }[];
}

export default function ProjectManagementPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);

  const [form, setForm] = useState({
    name: '',
    description: '',
    priority: 'medium',
    dueDate: '',
    status: 'active',
  });
  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/crm/tech');
      const data = await res.json();
      setProjects(data.projects || []);
      setUsers(data.users || []);
    } catch {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const parseTeamMembers = (raw: any): ProjectTeamMember[] => {
    if (!raw) return [];
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const openCreateModal = () => {
    setEditingProject(null);
    setForm({
      name: '',
      description: '',
      priority: 'medium',
      dueDate: '',
      status: 'active',
    });
    setTeamMembers([]);
    setShowModal(true);
  };

  const openEditModal = (p: Project) => {
    setEditingProject(p);
    setForm({
      name: p.name,
      description: p.description || '',
      priority: p.priority || 'medium',
      dueDate: p.dueDate ? new Date(p.dueDate).toISOString().slice(0, 10) : '',
      status: p.status || 'active',
    });
    setTeamMembers(parseTeamMembers(p.teamMembers));
    setShowModal(true);
  };

  const addMember = (roleType: 'lead' | 'employee' | 'intern' = 'intern') => {
    const defaultDesignation =
      roleType === 'lead'
        ? 'Project Lead'
        : roleType === 'intern'
          ? 'Full Stack Intern'
          : 'Software Engineer';
    setTeamMembers(prev => [
      ...prev,
      {
        name: '',
        designation: defaultDesignation,
        roleType,
      }
    ]);
  };

  const normalizeStr = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const findMatchingUser = (val: string) => {
    const valNorm = normalizeStr(val);
    if (!valNorm) return undefined;
    return users.find(u => {
      const uNorm = normalizeStr(u.name);
      if (uNorm === valNorm) return true;
      if (uNorm.length >= 4 && valNorm.includes(uNorm)) return true;
      if (valNorm.length >= 4 && uNorm.includes(valNorm)) return true;
      if (u.email && valNorm.length >= 4 && normalizeStr(u.email.split('@')[0]).includes(valNorm)) return true;
      return false;
    });
  };

  const updateMember = (index: number, field: keyof ProjectTeamMember, value: any) => {
    setTeamMembers(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      if (field === 'name') {
        const found = findMatchingUser(String(value));
        if (found) {
          copy[index].id = found.id;
          copy[index].email = found.email;
          if (found.designation && (!copy[index].designation || copy[index].designation.includes('Intern') || copy[index].designation === 'Software Engineer')) {
            copy[index].designation = found.designation;
          }
        }
      }
      return copy;
    });
  };

  const removeMember = (index: number) => {
    setTeamMembers(prev => prev.filter((_, i) => i !== index));
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const validMembers = teamMembers.filter(m => m.name.trim()).map(m => {
        const found = findMatchingUser(m.name);
        return {
          ...m,
          id: m.id || found?.id,
          email: m.email || found?.email,
          designation: m.designation || found?.designation || (m.roleType === 'lead' ? 'Project Lead' : 'Software Developer'),
        };
      });
      const payload = {
        name: form.name.trim(),
        description: form.description,
        priority: form.priority,
        status: form.status,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        teamMembers: validMembers,
      };

      if (editingProject) {
        const res = await fetch('/api/crm/tech', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingProject.id,
            type: 'project',
            data: payload,
          })
        });
        const resData = await res.json().catch(() => null);
        if (!res.ok) throw new Error(resData?.error || 'Failed to update project');
        toast.success('Project and team members updated!');
      } else {
        const res = await fetch('/api/crm/tech', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'project',
            ...payload,
          })
        });
        const resData = await res.json().catch(() => null);
        if (!res.ok) throw new Error(resData?.error || 'Failed to create project');
        toast.success('Project created with assigned team!');
      }

      setShowModal(false);
      setEditingProject(null);
      fetchProjects();
    } catch (err: any) {
      toast.error(err?.message || (editingProject ? 'Failed to update project' : 'Failed to create project'));
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this project? This will also delete all its tasks and bugs.')) return;
    try {
      setProjects(prev => prev.filter(p => p.id !== projectId));
      const res = await fetch(`/api/crm/tech?id=${projectId}&type=project`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Project deleted');
    } catch {
      toast.error('Failed to delete project');
      fetchProjects();
    }
  };

  const getPriorityColor = (p: string) => {
    const m: Record<string, string> = {
      urgent: 'bg-red-100 text-red-700',
      high: 'bg-orange-100 text-orange-700',
      medium: 'bg-blue-100 text-blue-700',
      low: 'bg-slate-100 text-slate-600'
    };
    return m[p] ?? 'bg-slate-100 text-slate-600';
  };

  const getStatusColor = (s: string) => {
    const m: Record<string, string> = {
      active: 'bg-blue-100 text-blue-700',
      planning: 'bg-amber-100 text-amber-700',
      completed: 'bg-emerald-100 text-emerald-700',
      on_hold: 'bg-slate-100 text-slate-700'
    };
    return m[s] ?? 'bg-slate-100 text-slate-600';
  };

  const filtered = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      {/* Top Header */}
      <div className="p-4 md:p-6 pb-4 border-b border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Project Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage all projects, oversee progress, and assign team leads, employees &amp; interns with designations.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 md:p-6 pb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 pb-6">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-slate-400">
            <Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading projects...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <FolderKanban size={44} className="text-slate-200 mb-3" />
            <p className="font-medium">No projects found</p>
            <button
              onClick={openCreateModal}
              className="mt-3 text-sm text-blue-600 hover:underline cursor-pointer"
            >
              Create your first project →
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map(p => {
              const doneTasks = p.tasks?.filter(t => t.status === 'done').length ?? 0;
              const totalTasks = p.tasks?.length ?? 0;
              const openBugs = p.bugs?.filter(b => b.status === 'open' || b.status === 'in_progress').length ?? 0;
              const members = parseTeamMembers(p.teamMembers);
              const lead = members.find(m => m.roleType === 'lead');
              const others = members.filter(m => m.roleType !== 'lead');

              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5 flex flex-col gap-4 group"
                >
                  {/* Top Bar */}
                  <div className="flex items-start justify-between gap-2">
                    <div
                      onClick={() => setViewingProject(p)}
                      className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 cursor-pointer hover:bg-blue-100 transition-colors"
                      title="Click to view details"
                    >
                      <FolderKanban size={20} />
                    </div>
                    <div className="flex gap-1.5 flex-wrap justify-end items-center">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase ${getStatusColor(p.status)}`}>
                        {p.status}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase ${getPriorityColor(p.priority)}`}>
                        {p.priority}
                      </span>
                      <button
                        onClick={() => openEditModal(p)}
                        className="text-slate-400 hover:text-blue-600 transition-colors p-1"
                        title="Edit Project & Team"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => deleteProject(p.id)}
                        className="text-slate-300 hover:text-red-500 transition-colors p-1"
                        title="Delete Project"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Description (Clickable to view details) */}
                  <div
                    onClick={() => setViewingProject(p)}
                    className="cursor-pointer group/title"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900 text-base group-hover/title:text-blue-600 transition-colors">
                        {p.name}
                      </h3>
                      <span className="text-[11px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                        Details <ChevronRight size={13} />
                      </span>
                    </div>
                    {p.description && <p className="text-sm text-slate-500 mt-1 line-clamp-2">{p.description}</p>}
                  </div>

                  {/* Tasks, Bugs & Due Date */}
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <CheckSquare size={12} /> {doneTasks}/{totalTasks} tasks
                    </span>
                    {openBugs > 0 && (
                      <span className="flex items-center gap-1 text-red-500">
                        <Bug size={12} /> {openBugs} bugs
                      </span>
                    )}
                    {p.dueDate && (
                      <span className="flex items-center gap-1">
                        <Calendar size={12} /> {new Date(p.dueDate).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                      <span>Progress</span>
                      <span>{p.progress}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${p.progress >= 100 ? 'bg-emerald-500' : 'bg-blue-500'}`}
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Assigned Team & Interns Showcase */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Users size={13} className="text-blue-500" />
                        Assigned Team {members.length > 0 ? `(${members.length})` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-700 transition cursor-pointer"
                      >
                        {members.length > 0 ? 'Edit Team' : '+ Assign Team'}
                      </button>
                    </div>

                    {members.length === 0 ? (
                      <div className="text-xs text-slate-400 italic flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                        <span>No members or interns assigned</span>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="text-[11px] font-bold text-blue-600 hover:underline not-italic cursor-pointer"
                        >
                          + Add Now
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {/* Project Lead */}
                        {lead && (
                          <div
                            onClick={() => setViewingProject(p)}
                            className="flex items-center justify-between px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100/70 transition text-amber-900 border border-amber-200/80 rounded-lg text-xs font-semibold cursor-pointer"
                            title="Click to view lead & team details"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Crown size={13} className="text-amber-600 shrink-0" />
                              <span className="font-black text-amber-950 truncate">{lead.name}</span>
                              <span className="text-amber-700 text-[10px] font-medium truncate">• {lead.designation || 'Project Lead'}</span>
                            </div>
                            <span className="text-[9px] uppercase font-black px-1.5 py-0.5 rounded bg-amber-200/60 text-amber-900 shrink-0">
                              Lead
                            </span>
                          </div>
                        )}

                        {/* Interns and other employees */}
                        {others.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {others.map((m, idx) => (
                              <span
                                key={idx}
                                onClick={() => setViewingProject(p)}
                                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-lg border cursor-pointer hover:shadow-2xs transition ${
                                  m.roleType === 'intern'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/60'
                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100/80'
                                }`}
                                title={`${m.name} (${m.designation}) - Click to view details`}
                              >
                                {m.roleType === 'intern' ? (
                                  <GraduationCap size={11} className="text-emerald-600 shrink-0" />
                                ) : (
                                  <Briefcase size={11} className="text-slate-400 shrink-0" />
                                )}
                                <span className="font-bold">{m.name}</span>
                                {m.designation && (
                                  <span className="text-[10px] opacity-75">
                                    • {m.designation}
                                  </span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =========================================================================
          VIEW PROJECT DETAILS MODAL (CLICK CARD TO VIEW DETAILS)
          ========================================================================= */}
      {viewingProject && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 bg-slate-50/80">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <FolderKanban size={24} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-extrabold text-slate-900 text-xl truncate">
                      {viewingProject.name}
                    </h2>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg uppercase ${getStatusColor(viewingProject.status)}`}>
                      {viewingProject.status}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg uppercase ${getPriorityColor(viewingProject.priority)}`}>
                      {viewingProject.priority}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    <Calendar size={13} className="text-slate-400" />
                    {viewingProject.dueDate ? `Due date: ${new Date(viewingProject.dueDate).toLocaleDateString()}` : 'No due date set'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingProject(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 custom-scrollbar flex-1">
              {/* Description */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">
                  Project Description
                </h4>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {viewingProject.description || 'No description provided.'}
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-2">
                  <span className="uppercase tracking-wider text-slate-400 text-[11px]">Overall Progress</span>
                  <span className="text-sm font-extrabold text-blue-600">{viewingProject.progress}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${viewingProject.progress >= 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                    style={{ width: `${viewingProject.progress}%` }}
                  />
                </div>
              </div>

              {/* Team Breakdown Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Users size={14} className="text-blue-600" />
                    Assigned Project Team &amp; Interns ({parseTeamMembers(viewingProject.teamMembers).length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      const proj = viewingProject;
                      setViewingProject(null);
                      openEditModal(proj);
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 size={12} /> Edit Team
                  </button>
                </div>

                {(() => {
                  const members = parseTeamMembers(viewingProject.teamMembers);
                  const lead = members.find(m => m.roleType === 'lead');
                  const interns = members.filter(m => m.roleType === 'intern');
                  const employees = members.filter(m => m.roleType === 'employee');

                  if (members.length === 0) {
                    return (
                      <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 space-y-2">
                        <p>No team members or interns have been assigned to this project yet.</p>
                        <button
                          type="button"
                          onClick={() => {
                            const proj = viewingProject;
                            setViewingProject(null);
                            openEditModal(proj);
                          }}
                          className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                        >
                          + Assign Project Lead &amp; Interns Now
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      {/* Project Lead */}
                      {lead && (
                        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-amber-100/40 border border-amber-200 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-sm shrink-0">
                              <Crown size={22} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900 text-sm sm:text-base">{lead.name}</span>
                                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 uppercase">
                                  👑 Project Lead
                                </span>
                              </div>
                              <p className="text-xs text-amber-900 font-semibold mt-0.5">
                                {lead.designation || 'Project Lead'}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1.5 rounded-xl shrink-0 hidden sm:inline-block">
                            Project In-Charge
                          </span>
                        </div>
                      )}

                      {/* Interns */}
                      {interns.length > 0 && (
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 mb-2 flex items-center gap-1.5">
                            <GraduationCap size={14} className="text-emerald-600" />
                            Assigned Interns ({interns.length})
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {interns.map((intern, i) => (
                              <div key={i} className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                                  <GraduationCap size={18} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-xs text-slate-900 truncate">{intern.name}</p>
                                  <p className="text-[11px] text-emerald-800 font-semibold truncate">{intern.designation || 'Intern'}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Employees */}
                      {employees.length > 0 && (
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                            <Briefcase size={14} className="text-slate-500" />
                            Assigned Team Employees ({employees.length})
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {employees.map((emp, i) => (
                              <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
                                  <Briefcase size={18} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-xs text-slate-900 truncate">{emp.name}</p>
                                  <p className="text-[11px] text-slate-600 font-semibold truncate">{emp.designation || 'Software Engineer'}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Tasks & Bugs Stats */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-2xl font-black text-slate-900">
                    {viewingProject.tasks?.filter(t => t.status === 'done').length ?? 0} / {viewingProject.tasks?.length ?? 0}
                  </span>
                  <p className="text-xs text-slate-500 font-medium mt-1">Tasks Completed</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-2xl font-black text-red-600">
                    {viewingProject.bugs?.filter(b => b.status === 'open' || b.status === 'in_progress').length ?? 0}
                  </span>
                  <p className="text-xs text-slate-500 font-medium mt-1">Active Bugs</p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const proj = viewingProject;
                  setViewingProject(null);
                  openEditModal(proj);
                }}
                className="px-4 py-2.5 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Edit2 size={14} /> Edit Project &amp; Team
              </button>
              <button
                type="button"
                onClick={() => setViewingProject(null)}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold border border-slate-200 rounded-xl text-slate-700 hover:bg-white transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          NEW / EDIT PROJECT MODAL WITH TEAM & INTERNS ASSIGNMENT
          ========================================================================= */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <FolderKanban size={20} />
                </div>
                <div>
                  <h2 className="font-extrabold text-slate-900 text-lg">
                    {editingProject ? 'Edit Project & Team' : 'New Project'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define project scope and assign Lead, Employees &amp; Interns with designations.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveProject} id="project-form" className="p-5 sm:p-6 overflow-y-auto space-y-5 custom-scrollbar flex-1">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Project Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. CRM v2.0 Upgrade"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 font-medium"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Description</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  rows={2}
                  placeholder="Project overview, goals, and key deliverable milestones..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-all text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Priority</label>
                  <select
                    value={form.priority}
                    onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white text-slate-800"
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                    <option value="urgent">Urgent Priority</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1.5">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white text-slate-800"
                  />
                </div>
              </div>

              {/* Team Members & Interns Section */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Users size={15} className="text-blue-600" />
                      Assigned Team &amp; Interns ({teamMembers.length})
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Mention everyone working on this project (Lead, Interns, or other Employees) and their designations.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => addMember('intern')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} /> Add Intern
                    </button>
                    <button
                      type="button"
                      onClick={() => addMember('employee')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} /> Add Employee
                    </button>
                    <button
                      type="button"
                      onClick={() => addMember('lead')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition flex items-center gap-1 cursor-pointer"
                    >
                      <Crown size={12} className="text-amber-600" /> Add Lead
                    </button>
                  </div>
                </div>

                {/* Team Members list */}
                {teamMembers.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
                    <p className="text-xs text-slate-500 font-medium">
                      No team members or interns added to this project yet.
                    </p>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => addMember('lead')}
                        className="text-xs px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 font-semibold hover:border-blue-400 hover:text-blue-600 shadow-2xs cursor-pointer"
                      >
                        👑 Add Lead (e.g. Kamesh)
                      </button>
                      <button
                        type="button"
                        onClick={() => addMember('intern')}
                        className="text-xs px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 font-semibold hover:border-emerald-400 hover:text-emerald-700 shadow-2xs cursor-pointer"
                      >
                        🎓 Add Intern (e.g. Full Stack Intern)
                      </button>
                      <button
                        type="button"
                        onClick={() => addMember('employee')}
                        className="text-xs px-3 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 font-semibold hover:border-blue-400 hover:text-blue-700 shadow-2xs cursor-pointer"
                      >
                        💼 Add Employee
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                    {teamMembers.map((member, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${
                          member.roleType === 'lead'
                            ? 'bg-amber-50/40 border-amber-200'
                            : member.roleType === 'intern'
                              ? 'bg-emerald-50/30 border-emerald-200'
                              : 'bg-slate-50/80 border-slate-200'
                        }`}
                      >
                        {/* Role Type Selector */}
                        <div className="shrink-0">
                          <select
                            value={member.roleType}
                            onChange={e => updateMember(idx, 'roleType', e.target.value as any)}
                            className="text-xs font-bold px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none"
                          >
                            <option value="lead">👑 Project Lead</option>
                            <option value="intern">🎓 Intern</option>
                            <option value="employee">💼 Employee</option>
                          </select>
                        </div>

                        {/* Name Input */}
                        <div className="flex-1">
                          <input
                            list="pm-company-users-list"
                            value={member.name}
                            onChange={e => updateMember(idx, 'name', e.target.value)}
                            placeholder="Name (e.g. Kamesh, Rahul...)"
                            className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold focus:outline-none focus:border-blue-500"
                            required
                          />
                        </div>

                        {/* Designation Input */}
                        <div className="flex-1">
                          <input
                            list="pm-tech-designations-list"
                            value={member.designation}
                            onChange={e => updateMember(idx, 'designation', e.target.value)}
                            placeholder="Designation (e.g. Full Stack Intern)"
                            className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-blue-500"
                            required
                          />
                        </div>

                        {/* Remove */}
                        <button
                          type="button"
                          onClick={() => removeMember(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition shrink-0 self-end sm:self-center cursor-pointer"
                          title="Remove Member"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Datalists for quick completion */}
              <datalist id="pm-company-users-list">
                {users.map(u => (
                  <option key={u.id} value={u.name}>
                    {u.designation || u.role}
                  </option>
                ))}
              </datalist>

              <datalist id="pm-tech-designations-list">
                <option value="Project Lead" />
                <option value="Tech Lead" />
                <option value="Full Stack Intern" />
                <option value="Frontend Developer Intern" />
                <option value="Backend Developer Intern" />
                <option value="QA Testing Intern" />
                <option value="UI/UX Designer Intern" />
                <option value="Senior Full Stack Developer" />
                <option value="React / Next.js Developer" />
                <option value="Node.js Backend Engineer" />
                <option value="QA & Automation Engineer" />
                <option value="DevOps & Cloud Engineer" />
                <option value="Mobile App Developer" />
              </datalist>
            </form>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2.5 text-xs sm:text-sm font-semibold border border-slate-200 rounded-xl text-slate-700 hover:bg-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="project-form"
                disabled={saving}
                className="px-5 py-2.5 text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors disabled:opacity-60 flex items-center gap-2 shadow-sm cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Saving...
                  </>
                ) : editingProject ? (
                  'Update Project & Team'
                ) : (
                  'Create Project'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
