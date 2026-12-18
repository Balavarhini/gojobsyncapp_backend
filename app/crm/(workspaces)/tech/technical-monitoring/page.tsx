"use client";

import React, { useEffect, useState } from 'react';
import { Loader2, Bug, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface BugItem { id: string; title: string; severity: string; status: string; project: { name: string } | null; createdAt: string; }

export default function TechnicalMonitoringPage() {
  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/crm/tech');
      const data = await res.json();
      // Sort by severity (critical first)
      const severityOrder: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
      const sortedBugs = data.bugs.sort((a: BugItem, b: BugItem) => (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0));
      setBugs(sortedBugs);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const deleteBug = async (bugId: string) => {
    if (!confirm('Are you sure you want to delete this bug?')) return;
    try {
      setBugs(prev => prev.filter(b => b.id !== bugId));
      const res = await fetch(`/api/crm/tech?id=${bugId}&type=bug`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast.success('Bug deleted');
    } catch {
      toast.error('Failed to delete bug');
      fetchData();
    }
  };

  const updateBugStatus = async (bugId: string, newStatus: string) => {
    try {
      setBugs(prev => prev.map(b => b.id === bugId ? { ...b, status: newStatus } : b));
      const res = await fetch('/api/crm/tech', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bugId, type: 'bug', data: { status: newStatus } })
      });
      if (!res.ok) throw new Error();
      toast.success('Bug status updated');
    } catch {
      toast.error('Failed to update bug');
      fetchData();
    }
  };

  const getSeverityColor = (s: string) => ({ critical: 'bg-red-100 text-red-700', high: 'bg-orange-100 text-orange-700', medium: 'bg-amber-100 text-amber-700', low: 'bg-slate-100 text-slate-600' }[s] ?? 'bg-slate-100 text-slate-600');

  const criticalCount = bugs.filter(b => b.severity === 'critical' && b.status !== 'resolved').length;
  const highCount = bugs.filter(b => b.severity === 'high' && b.status !== 'resolved').length;

  if (loading) return <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400"><Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4 border-b border-slate-200 bg-white">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Technical Monitoring</h1>
          <p className="text-sm text-slate-500 mt-1">Monitor system health, critical issues, and high-priority bugs.</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-red-50 border border-red-100 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <p className="text-sm font-semibold text-red-800">Critical Issues</p>
                <p className="text-2xl font-bold text-red-900">{criticalCount}</p>
              </div>
            </div>
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <p className="text-sm font-semibold text-orange-800">High Priority Bugs</p>
                <p className="text-2xl font-bold text-orange-900">{highCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h2 className="font-semibold text-slate-800">Reported Issues Tracker</h2>
            </div>
            <div className="p-4 space-y-3">
              {bugs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                  <CheckCircle2 size={44} className="text-emerald-400 mb-3" />
                  <p className="font-medium text-slate-700">System is stable!</p>
                  <p className="text-sm mt-1 text-slate-400">No bugs found in the system.</p>
                </div>
              ) : bugs.map(bug => (
                <div key={bug.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
                  <div className={`w-2 h-2 mt-2 rounded-full shrink-0 ${bug.severity === 'critical' ? 'bg-red-500' : bug.severity === 'high' ? 'bg-orange-500' : bug.severity === 'medium' ? 'bg-amber-500' : 'bg-slate-300'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <h4 className="font-semibold text-slate-900">{bug.title}</h4>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={bug.status}
                          onChange={e => updateBugStatus(bug.id, e.target.value)}
                          className="text-[10px] bg-slate-50 border border-slate-200 rounded px-1 py-0.5 text-slate-600 focus:outline-none cursor-pointer hover:bg-slate-100 transition-colors"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                        <button onClick={() => deleteBug(bug.id)} className="text-slate-300 hover:text-red-500 transition-colors p-1" title="Delete Bug">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    {bug.project && <p className="text-xs text-slate-400 mt-1">{bug.project.name}</p>}
                    <div className="flex items-center gap-2 mt-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg uppercase ${getSeverityColor(bug.severity)}`}>{bug.severity}</span>
                      <span className="text-xs text-slate-400">{new Date(bug.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
