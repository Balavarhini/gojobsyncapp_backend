"use client";

import React, { useEffect, useState } from 'react';
import { Loader2, Check, X as XIcon, GitPullRequest, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

interface Task { id: string; title: string; status: string; priority: string; project: { name: string }; }

export default function CodeReviewsPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/crm/tech');
      const data = await res.json();
      setTasks(data.tasks.filter((t: Task) => t.status === 'review'));
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const updateStatus = async (taskId: string, newStatus: string) => {
    setSaving(taskId);
    try {
      const res = await fetch('/api/crm/tech', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, type: 'task', data: { status: newStatus } })
      });
      if (!res.ok) throw new Error();
      toast.success(newStatus === 'done' ? 'Code Approved!' : 'Changes Requested');
      setTasks(prev => prev.filter(t => t.id !== taskId));
    } catch {
      toast.error('Failed to update task');
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400"><Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4 border-b border-slate-200 bg-white">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Code Reviews</h1>
          <p className="text-sm text-slate-500 mt-1">Review pull requests and approve tasks to move them to completion.</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 bg-white rounded-2xl border border-slate-200 shadow-sm text-slate-500">
              <Eye size={44} className="text-slate-200 mb-3" />
              <p className="font-medium">No pending code reviews!</p>
              <p className="text-sm mt-1 text-slate-400">All tasks have been reviewed.</p>
            </div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                    <GitPullRequest size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{task.title}</h3>
                    <p className="text-sm text-slate-500 mt-0.5">{task.project?.name}</p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-[10px] font-bold px-2 py-1 rounded-lg uppercase bg-violet-100 text-violet-700">In Review</span>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase ${
                        task.priority === 'urgent' ? 'bg-red-100 text-red-700' :
                        task.priority === 'high' ? 'bg-orange-100 text-orange-700' :
                        task.priority === 'medium' ? 'bg-blue-100 text-blue-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>{task.priority}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-3 mt-2 md:mt-0">
                  <button 
                    onClick={() => updateStatus(task.id, 'in_progress')}
                    disabled={saving === task.id}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-700 text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                  >
                    {saving === task.id ? <Loader2 size={16} className="animate-spin" /> : <XIcon size={16} />} Request Changes
                  </button>
                  <button 
                    onClick={() => updateStatus(task.id, 'done')}
                    disabled={saving === task.id}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-50"
                  >
                    {saving === task.id ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Approve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
