'use client';

import { useState } from 'react';
import { X, CheckSquare, Sparkles, User, Calendar, AlertCircle, Link2, FileText } from 'lucide-react';
import { createTeamTask, TeamTaskInput } from '../team-tasks/actions';

interface AssignTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: Array<{ id: string; name: string; email: string; designation?: string | null; role?: string | null }>;
  defaultValues?: Partial<TeamTaskInput>;
  onSuccess?: () => void;
}

export default function AssignTaskModal({
  isOpen,
  onClose,
  users,
  defaultValues,
  onSuccess,
}: AssignTaskModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<TeamTaskInput>({
    title: defaultValues?.title || '',
    description: defaultValues?.description || '',
    category: defaultValues?.category || 'General',
    priority: defaultValues?.priority || 'medium',
    status: defaultValues?.status || 'To Do',
    dueDate: defaultValues?.dueDate || '',
    assetLink: defaultValues?.assetLink || '',
    assigneeId: defaultValues?.assigneeId || (users[0]?.id || ''),
    assigneeName: defaultValues?.assigneeName || (users[0]?.name || ''),
  });

  if (!isOpen) return null;

  const handleAssigneeChange = (userId: string) => {
    const selected = users.find((u) => u.id === userId);
    setForm({
      ...form,
      assigneeId: userId,
      assigneeName: selected ? selected.name : form.assigneeName,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Please provide a task title');
      return;
    }

    setLoading(true);
    setError(null);

    const res = await createTeamTask(form);
    setLoading(false);

    if (res.success) {
      if (onSuccess) onSuccess();
      onClose();
    } else {
      setError(res.error || 'Failed to assign task');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <CheckSquare size={18} className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-base leading-tight">Assign Task to Colleague</h3>
              <p className="text-xs text-emerald-100">Collaborate within the marketing team</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Task Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Design 3 Carousel Slides for Hiring Post"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none transition"
            />
          </div>

          {/* Category & Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as any })}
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
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent 🔥</option>
              </select>
            </div>
          </div>

          {/* Assignee selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Assign To (Teammate) <span className="text-red-500">*</span>
            </label>
            <select
              value={form.assigneeId}
              onChange={(e) => handleAssigneeChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.designation || u.role || 'Member'}) - {u.email}
                </option>
              ))}
              {users.length === 0 && (
                <option value="default-team">Marketing Team Colleague</option>
              )}
            </select>
          </div>

          {/* Due date & Reference link */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Initial Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="In Review">In Review</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Asset/Drive link */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Asset / Reference Link (Optional)
            </label>
            <div className="relative">
              <Link2 size={16} className="absolute left-3 top-3 text-slate-400" />
              <input
                type="url"
                value={form.assetLink}
                onChange={(e) => setForm({ ...form, assetLink: e.target.value })}
                placeholder="https://drive.google.com/... or Figma link"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Instructions & Notes
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Provide clear steps, dimensions, deadlines, or expectations..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md hover:shadow-lg disabled:opacity-50 transition flex items-center gap-2"
            >
              <CheckSquare size={16} />
              {loading ? 'Assigning...' : 'Assign Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

