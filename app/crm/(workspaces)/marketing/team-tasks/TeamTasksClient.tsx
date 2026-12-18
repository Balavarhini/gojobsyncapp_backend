'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MarketingNav from '../components/MarketingNav';
import {
  CheckSquare, Plus, Search, Filter, Calendar, Clock,
  User, ArrowRight, ArrowLeft, Trash2, Edit3, ExternalLink,
  AlertCircle, CheckCircle2, MoreVertical, LayoutGrid, List,
  Flame, ChevronRight, X, Sparkles
} from 'lucide-react';
import { createTeamTask, updateTeamTaskStatus, deleteTeamTask, updateTeamTask, TeamTaskInput } from './actions';

interface UserItem {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
  role?: string | null;
}

interface RawTaskItem {
  id: string;
  text: string;
  priority: string;
  completed: boolean;
  creatorId: string;
  assigneeId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  creator?: UserItem | null;
  assignee?: UserItem | null;
}

interface ParsedTask {
  id: string;
  title: string;
  description: string;
  category: 'Posts' | 'Reels' | 'Creatives' | 'Publishing' | 'General' | 'Campaigns';
  status: 'To Do' | 'In Progress' | 'In Review' | 'Completed';
  priority: 'urgent' | 'high' | 'medium' | 'low';
  completed: boolean;
  dueDate: string;
  assetLink: string;
  assigneeId: string;
  assigneeName: string;
  assigneeDesignation: string;
  creatorId: string;
  creatorName: string;
  createdAt: string;
}

function parseTask(t: RawTaskItem): ParsedTask {
  let details: any = {
    title: t.text,
    description: '',
    category: 'General',
    status: t.completed ? 'Completed' : 'To Do',
    dueDate: '',
    assetLink: '',
    assigneeName: t.assignee?.name || '',
    creatorName: t.creator?.name || '',
  };

  try {
    if (t.text && t.text.startsWith('{')) {
      const parsed = JSON.parse(t.text);
      details = { ...details, ...parsed };
    }
  } catch (e) {}

  let normalizedStatus: 'To Do' | 'In Progress' | 'In Review' | 'Completed' = 'To Do';
  if (t.completed || details.status === 'Completed') normalizedStatus = 'Completed';
  else if (details.status === 'In Progress') normalizedStatus = 'In Progress';
  else if (details.status === 'In Review') normalizedStatus = 'In Review';

  return {
    id: t.id,
    title: details.title || 'Untitled Task',
    description: details.description || '',
    category: (details.category as any) || 'General',
    status: normalizedStatus,
    priority: (t.priority?.toLowerCase() as any) || 'medium',
    completed: t.completed || normalizedStatus === 'Completed',
    dueDate: details.dueDate || '',
    assetLink: details.assetLink || '',
    assigneeId: t.assigneeId,
    assigneeName: details.assigneeName || t.assignee?.name || 'Unassigned',
    assigneeDesignation: t.assignee?.designation || t.assignee?.role || 'Team Member',
    creatorId: t.creatorId,
    creatorName: details.creatorName || t.creator?.name || 'Team Lead',
    createdAt: new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  };
}

const CATEGORY_COLORS: Record<string, string> = {
  Posts: 'bg-pink-100 text-pink-700 border-pink-200',
  Reels: 'bg-purple-100 text-purple-700 border-purple-200',
  Creatives: 'bg-amber-100 text-amber-700 border-amber-200',
  Publishing: 'bg-blue-100 text-blue-700 border-blue-200',
  Campaigns: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  General: 'bg-slate-100 text-slate-700 border-slate-200',
};

const PRIORITY_BADGES: Record<string, { label: string; class: string; icon?: boolean }> = {
  urgent: { label: 'Urgent', class: 'bg-rose-100 text-rose-700 border-rose-200', icon: true },
  high: { label: 'High', class: 'bg-orange-100 text-orange-700 border-orange-200' },
  medium: { label: 'Medium', class: 'bg-blue-50 text-blue-700 border-blue-200' },
  low: { label: 'Low', class: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export default function TeamTasksClient({
  initialTasks,
  users,
  counts,
}: {
  initialTasks: RawTaskItem[];
  users: UserItem[];
  counts: any;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState<RawTaskItem[]>(initialTasks);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedAssignee, setSelectedAssignee] = useState('All');
  const [selectedPriority, setSelectedPriority] = useState('All');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState<ParsedTask | null>(null);
  const [viewingTask, setViewingTask] = useState<ParsedTask | null>(null);
  const [loading, setLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState<TeamTaskInput>({
    title: '',
    description: '',
    category: 'Posts',
    priority: 'medium',
    status: 'To Do',
    dueDate: '',
    assetLink: '',
    assigneeId: users[0]?.id || '',
    assigneeName: users[0]?.name || '',
  });

  const parsedTasks = useMemo(() => tasks.map(parseTask), [tasks]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return parsedTasks.filter((t) => {
      const matchSearch =
        searchTerm === '' ||
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.assigneeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.creatorName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchCategory = selectedCategory === 'All' || t.category === selectedCategory;
      const matchAssignee = selectedAssignee === 'All' || t.assigneeId === selectedAssignee;
      const matchPriority = selectedPriority === 'All' || t.priority === selectedPriority;

      return matchSearch && matchCategory && matchAssignee && matchPriority;
    });
  }, [parsedTasks, searchTerm, selectedCategory, selectedAssignee, selectedPriority]);

  // Metrics
  const stats = useMemo(() => {
    return {
      total: parsedTasks.length,
      todo: parsedTasks.filter((t) => t.status === 'To Do').length,
      inProgress: parsedTasks.filter((t) => t.status === 'In Progress').length,
      inReview: parsedTasks.filter((t) => t.status === 'In Review').length,
      completed: parsedTasks.filter((t) => t.status === 'Completed').length,
    };
  }, [parsedTasks]);

  // Handle Add
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setLoading(true);

    try {
      const res = await createTeamTask(formData);
      if (res.success && res.task) {
        setTasks((prev) => [res.task as any, ...prev.filter((t) => t.id !== res.task?.id)]);
        setShowAddModal(false);
        setFormData({
          title: '',
          description: '',
          category: 'Posts',
          priority: 'medium',
          status: 'To Do',
          dueDate: '',
          assetLink: '',
          assigneeId: users[0]?.id || '',
          assigneeName: users[0]?.name || '',
        });
        router.refresh();
      }
    } catch (err) {
      console.error("Error creating team task:", err);
    } finally {
      setLoading(false);
    }
  };

  // Handle Edit Submit
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editingTask.title.trim()) return;
    setLoading(true);

    try {
      const res = await updateTeamTask(editingTask.id, {
        title: editingTask.title,
        description: editingTask.description,
        category: editingTask.category,
        priority: editingTask.priority,
        status: editingTask.status,
        dueDate: editingTask.dueDate,
        assetLink: editingTask.assetLink,
        assigneeId: editingTask.assigneeId,
        assigneeName: editingTask.assigneeName,
      });

      if (res.success) {
        setTasks((prev) =>
          prev.map((t) => {
            if (t.id === editingTask.id) {
              const payload = JSON.stringify({
                title: editingTask.title,
                description: editingTask.description,
                category: editingTask.category,
                status: editingTask.status,
                dueDate: editingTask.dueDate,
                assetLink: editingTask.assetLink,
                assigneeName: editingTask.assigneeName,
              });
              return {
                ...t,
                text: payload,
                priority: editingTask.priority,
                completed: editingTask.status === 'Completed',
                assigneeId: editingTask.assigneeId,
              };
            }
            return t;
          })
        );
        setEditingTask(null);
        router.refresh();
      }
    } catch (err) {
      console.error("Error updating team task:", err);
    } finally {
      setLoading(false);
    }
  };

  // Quick Status Transition
  const handleStatusChange = async (task: ParsedTask, newStatus: 'To Do' | 'In Progress' | 'In Review' | 'Completed') => {
    // Optimistic
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === task.id) {
          let p: any = {};
          try {
            p = JSON.parse(t.text);
          } catch {
            p = { title: t.text };
          }
          p.status = newStatus;
          return {
            ...t,
            text: JSON.stringify(p),
            completed: newStatus === 'Completed',
          };
        }
        return t;
      })
    );

    try {
      await updateTeamTaskStatus(task.id, newStatus);
      router.refresh();
    } catch (err) {
      console.error("Error updating task status:", err);
    }
  };

  // Delete
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (viewingTask?.id === id) setViewingTask(null);
    try {
      await deleteTeamTask(id);
      router.refresh();
    } catch (err) {
      console.error("Error deleting task:", err);
    }
  };

  const columns: Array<{ status: 'To Do' | 'In Progress' | 'In Review' | 'Completed'; label: string; color: string; dotColor: string }> = [
    { status: 'To Do', label: 'To Do', color: 'bg-slate-50 border-slate-200 text-slate-800', dotColor: 'bg-slate-400' },
    { status: 'In Progress', label: 'In Progress', color: 'bg-blue-50/50 border-blue-200 text-blue-900', dotColor: 'bg-blue-500' },
    { status: 'In Review', label: 'In Review', color: 'bg-amber-50/50 border-amber-200 text-amber-900', dotColor: 'bg-amber-500' },
    { status: 'Completed', label: 'Completed', color: 'bg-emerald-50/50 border-emerald-200 text-emerald-900', dotColor: 'bg-emerald-500' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Workspace Navigation Bar */}
      <MarketingNav currentTab="team-tasks" counts={counts} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Marketing Team Tasks</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
              Team Collaboration
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Assign, manage, and track content creation tasks among team members.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('board')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                viewMode === 'board' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Kanban Board View"
            >
              <LayoutGrid size={16} />
              <span className="hidden md:inline">Board</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="List View"
            >
              <List size={16} />
              <span className="hidden md:inline">List</span>
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:shadow transition"
          >
            <Plus size={18} />
            <span>Assign New Task</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Tasks</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
            <CheckSquare size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">In Progress</p>
            <p className="text-2xl font-bold text-blue-600 mt-0.5">{stats.inProgress}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">In Review</p>
            <p className="text-2xl font-bold text-amber-600 mt-0.5">{stats.inReview}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <AlertCircle size={20} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-0.5">{stats.completed}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tasks by title, instructions, or colleague name..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Categories</option>
            <option value="Posts">Posts</option>
            <option value="Reels">Reels</option>
            <option value="Creatives">Creatives</option>
            <option value="Publishing">Publishing</option>
            <option value="Campaigns">Campaigns</option>
            <option value="General">General</option>
          </select>

          {/* Assignee Filter */}
          <select
            value={selectedAssignee}
            onChange={(e) => setSelectedAssignee(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Assignees</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {(searchTerm || selectedCategory !== 'All' || selectedAssignee !== 'All' || selectedPriority !== 'All') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('All');
                setSelectedAssignee('All');
                setSelectedPriority('All');
              }}
              className="text-xs text-rose-600 hover:text-rose-700 px-2 py-1 font-semibold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Board View vs List View */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
          {columns.map((col) => {
            const columnTasks = filteredTasks.filter((t) => t.status === col.status);

            return (
              <div
                key={col.status}
                className="bg-slate-100/70 border border-slate-200/80 rounded-2xl p-3 min-h-[500px] flex flex-col"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 px-1 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor}`} />
                    <h3 className="font-bold text-sm text-slate-800">{col.label}</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-white text-slate-600 shadow-2xs">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="space-y-3 mt-3 flex-1 overflow-y-auto max-h-[70vh] pr-0.5">
                  {columnTasks.length === 0 ? (
                    <div className="h-32 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs text-slate-400">
                      No tasks in {col.label}
                    </div>
                  ) : (
                    columnTasks.map((task) => (
                      <div
                        key={task.id}
                        className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition group space-y-3"
                      >
                        {/* Top: Category & Priority */}
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                              CATEGORY_COLORS[task.category] || CATEGORY_COLORS.General
                            }`}
                          >
                            {task.category}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border flex items-center gap-1 ${
                              PRIORITY_BADGES[task.priority]?.class || PRIORITY_BADGES.medium.class
                            }`}
                          >
                            {task.priority === 'urgent' && <Flame size={12} className="text-rose-600 fill-rose-600" />}
                            {PRIORITY_BADGES[task.priority]?.label || 'Medium'}
                          </span>
                        </div>

                        {/* Title & Description preview */}
                        <div>
                          <h4
                            onClick={() => setViewingTask(task)}
                            className="font-semibold text-sm text-slate-900 group-hover:text-emerald-700 transition cursor-pointer line-clamp-2"
                          >
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{task.description}</p>
                          )}
                        </div>

                        {/* Due Date & Reference Link */}
                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                          {task.dueDate ? (
                            <div className="flex items-center gap-1">
                              <Calendar size={13} className="text-slate-400" />
                              <span>{task.dueDate}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No deadline</span>
                          )}

                          {task.assetLink && (
                            <a
                              href={task.assetLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1 font-medium"
                              title="Open Reference Asset"
                            >
                              <ExternalLink size={12} />
                              <span>Asset</span>
                            </a>
                          )}
                        </div>

                        {/* Assignee & Assigned By */}
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5" title={`Assigned to ${task.assigneeName}`}>
                            <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                              {task.assigneeName.charAt(0).toUpperCase()}
                            </div>
                            <div className="text-[11px]">
                              <p className="font-semibold text-slate-800 leading-none truncate max-w-[90px]">
                                {task.assigneeName}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate max-w-[90px]">
                                {task.assigneeDesignation}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setEditingTask(task)}
                              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition"
                              title="Edit Task"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDelete(task.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                              title="Delete Task"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Status Pipeline Movement Buttons */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1 text-[11px]">
                          {col.status === 'To Do' && (
                            <button
                              onClick={() => handleStatusChange(task, 'In Progress')}
                              className="w-full py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg transition flex items-center justify-center gap-1"
                            >
                              <span>Start Task</span>
                              <ArrowRight size={13} />
                            </button>
                          )}

                          {col.status === 'In Progress' && (
                            <div className="grid grid-cols-2 gap-1 w-full">
                              <button
                                onClick={() => handleStatusChange(task, 'To Do')}
                                className="py-1 px-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-center"
                              >
                                ← Back
                              </button>
                              <button
                                onClick={() => handleStatusChange(task, 'In Review')}
                                className="py-1 px-1 bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold rounded-lg text-center"
                              >
                                Review →
                              </button>
                            </div>
                          )}

                          {col.status === 'In Review' && (
                            <div className="grid grid-cols-2 gap-1 w-full">
                              <button
                                onClick={() => handleStatusChange(task, 'In Progress')}
                                className="py-1 px-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-center"
                              >
                                ← Rework
                              </button>
                              <button
                                onClick={() => handleStatusChange(task, 'Completed')}
                                className="py-1 px-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-lg text-center"
                              >
                                Approve ✓
                              </button>
                            </div>
                          )}

                          {col.status === 'Completed' && (
                            <button
                              onClick={() => handleStatusChange(task, 'In Progress')}
                              className="w-full py-1 px-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium rounded-lg text-center"
                            >
                              Re-open Task
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Task</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Assigned To</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No tasks found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 cursor-pointer hover:text-emerald-700" onClick={() => setViewingTask(task)}>
                          {task.title}
                        </div>
                        {task.description && (
                          <div className="text-xs text-slate-500 truncate max-w-xs">{task.description}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${CATEGORY_COLORS[task.category]}`}>
                          {task.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${PRIORITY_BADGES[task.priority]?.class}`}>
                          {PRIORITY_BADGES[task.priority]?.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task, e.target.value as any)}
                          className="text-xs font-semibold rounded-lg px-2 py-1 bg-slate-100 border border-slate-200 outline-none"
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="In Review">In Review</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                            {task.assigneeName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-800 leading-tight">{task.assigneeName}</p>
                            <p className="text-[10px] text-slate-400">{task.assigneeDesignation}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {task.dueDate || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setViewingTask(task)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                            title="View Details"
                          >
                            <ChevronRight size={16} />
                          </button>
                          <button
                            onClick={() => setEditingTask(task)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                            title="Edit"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(task.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare size={18} />
                <h3 className="font-semibold text-base">Assign New Marketing Task</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Task Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Write captions for 5 upcoming reels"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="Posts">Posts</option>
                    <option value="Reels">Reels</option>
                    <option value="Creatives">Creatives</option>
                    <option value="Publishing">Publishing</option>
                    <option value="Campaigns">Campaigns</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent 🔥</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Assign To (Colleague) <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.assigneeId}
                  onChange={(e) => {
                    const u = users.find((x) => x.id === e.target.value);
                    setFormData({
                      ...formData,
                      assigneeId: e.target.value,
                      assigneeName: u ? u.name : formData.assigneeName,
                    });
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.designation || u.role || 'Member'}) - {u.email}
                    </option>
                  ))}
                  {users.length === 0 && <option value="default">Marketing Team Member</option>}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Initial Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Asset or Drive Link (Optional)
                </label>
                <input
                  type="url"
                  value={formData.assetLink}
                  onChange={(e) => setFormData({ ...formData, assetLink: e.target.value })}
                  placeholder="https://drive.google.com/... or Figma link"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Detailed Instructions & Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mention exact deliverables, target audience, brand fonts, hashtag rules..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Assign Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 size={18} />
                <h3 className="font-semibold text-base">Edit Task</h3>
              </div>
              <button onClick={() => setEditingTask(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Task Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editingTask.title}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={editingTask.category}
                    onChange={(e) => setEditingTask({ ...editingTask, category: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="Posts">Posts</option>
                    <option value="Reels">Reels</option>
                    <option value="Creatives">Creatives</option>
                    <option value="Publishing">Publishing</option>
                    <option value="Campaigns">Campaigns</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={editingTask.priority}
                    onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent 🔥</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Assignee
                </label>
                <select
                  value={editingTask.assigneeId}
                  onChange={(e) => {
                    const u = users.find((x) => x.id === e.target.value);
                    setEditingTask({
                      ...editingTask,
                      assigneeId: e.target.value,
                      assigneeName: u ? u.name : editingTask.assigneeName,
                    });
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.designation || u.role || 'Member'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={editingTask.dueDate}
                    onChange={(e) => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editingTask.status}
                    onChange={(e) => setEditingTask({ ...editingTask, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="In Review">In Review</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Asset or Drive Link
                </label>
                <input
                  type="url"
                  value={editingTask.assetLink}
                  onChange={(e) => setEditingTask({ ...editingTask, assetLink: e.target.value })}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Instructions & Notes
                </label>
                <textarea
                  rows={3}
                  value={editingTask.description}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Update Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Task Details Modal */}
      {viewingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${CATEGORY_COLORS[viewingTask.category]}`}>
                  {viewingTask.category}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${PRIORITY_BADGES[viewingTask.priority]?.class}`}>
                  {PRIORITY_BADGES[viewingTask.priority]?.label}
                </span>
              </div>
              <button onClick={() => setViewingTask(null)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewingTask.title}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-slate-500">Status:</span>
                  <span className="text-xs font-bold text-slate-800 px-2 py-0.5 bg-slate-100 rounded-md">
                    {viewingTask.status}
                  </span>
                  {viewingTask.dueDate && (
                    <span className="text-xs text-slate-500 ml-2">Due: <strong>{viewingTask.dueDate}</strong></span>
                  )}
                </div>
              </div>

              {viewingTask.description && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Instructions</p>
                  <p className="text-sm text-slate-800 whitespace-pre-wrap">{viewingTask.description}</p>
                </div>
              )}

              {viewingTask.assetLink && (
                <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                  <div className="text-xs font-semibold text-emerald-800">Asset / Reference Link</div>
                  <a
                    href={viewingTask.assetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition"
                  >
                    <span>Open Link</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-400">Assigned To</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{viewingTask.assigneeName}</p>
                  <p className="text-xs text-slate-500">{viewingTask.assigneeDesignation}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Created</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{viewingTask.createdAt}</p>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                <button
                  onClick={() => {
                    setEditingTask(viewingTask);
                    setViewingTask(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition flex items-center gap-1.5"
                >
                  <Edit3 size={14} />
                  <span>Edit Task</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDelete(viewingTask.id)}
                    className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => setViewingTask(null)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

