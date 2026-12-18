'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  RefreshCcw, CheckCircle, Bug as BugIcon, AlertCircle, CheckCircle2, 
  XCircle, Search, Filter, History, UserCheck, Image as ImageIcon,
  MessageSquare, X, ArrowRight, ShieldCheck, ShieldAlert, Download, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { 
  parseBugDetails, 
  serializeBugDetails, 
  RichBugDetails,
  downloadEvidenceImage
} from '@/lib/qaHelpers';

type Bug = {
  id: string;
  title: string;
  description: string | null;
  severity: string;
  status: string;
  projectId: string | null;
  assigneeId: string | null;
  reporterId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { name: string } | null;
};

interface ProjectData {
  id: string;
  name: string;
}

export default function Retesting() {
  const { user } = useAuth();
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [viewTab, setViewTab] = useState<'pending' | 'history'>('pending');

  // Reopen Modal state
  const [reopenModalBug, setReopenModalBug] = useState<Bug | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchBugs();
    fetchProjects();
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

  const fetchBugs = async () => {
    try {
      const res = await fetch('/api/tech/bugs');
      if (res.ok) {
        const data = await res.json();
        setBugs(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      toast.error('Failed to load bugs');
    } finally {
      setLoading(false);
    }
  };

  // Filter bugs awaiting verification vs verified history
  const { pendingRetestBugs, verifiedHistoryBugs } = useMemo(() => {
    const pending: Bug[] = [];
    const history: Bug[] = [];

    bugs.forEach(b => {
      const s = (b.status || '').toLowerCase();
      if (s === 'fixed' || s === 'resolved') {
        pending.push(b);
      } else if (s === 'closed') {
        history.push(b);
      }
    });

    return { pendingRetestBugs: pending, verifiedHistoryBugs: history };
  }, [bugs]);

  const activeList = viewTab === 'pending' ? pendingRetestBugs : verifiedHistoryBugs;

  const filteredBugs = useMemo(() => {
    return activeList.filter(b => {
      const details = parseBugDetails(b.description);
      const matchesSearch = 
        b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (details.bugId && details.bugId.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (details.module && details.module.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (b.project?.name && b.project.name.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesProject = selectedProjectId === 'all' || b.projectId === selectedProjectId;
      return matchesSearch && matchesProject;
    });
  }, [activeList, searchTerm, selectedProjectId]);

  // Action: Verify & Close (Pass Retest)
  const handleVerifyAndClose = async (bug: Bug) => {
    const existing = parseBugDetails(bug.description);
    const updatedDetails: RichBugDetails = {
      ...existing,
      retestDate: new Date().toISOString(),
      retestResult: 'Pass',
      retestedBy: user?.name || 'QA Tester',
      retestNotes: 'QA Verification Passed. Bug is fixed and ready for release.'
    };

    const newDescription = serializeBugDetails(updatedDetails);

    // Optimistic UI update
    setBugs(prev => prev.map(b => b.id === bug.id ? { ...b, status: 'closed', description: newDescription } : b));

    try {
      const res = await fetch(`/api/tech/bugs/${bug.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: 'closed',
          description: newDescription
        })
      });

      if (!res.ok) throw new Error('Failed');
      toast.success('Bug verified & closed successfully! 🎉');
    } catch (error) {
      toast.error('Failed to update bug');
      fetchBugs();
    }
  };

  // Action: Reopen Bug (Fail Retest)
  const handleConfirmReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenModalBug) return;
    if (!reopenReason.trim()) return toast.error('Please enter the retest failure reason');

    setIsSubmitting(true);
    const existing = parseBugDetails(reopenModalBug.description);
    const updatedDetails: RichBugDetails = {
      ...existing,
      retestDate: new Date().toISOString(),
      retestResult: 'Fail',
      retestedBy: user?.name || 'QA Tester',
      retestNotes: `REOPENED: ${reopenReason.trim()}`,
      defectDescription: `${existing.defectDescription || existing.rawText || ''}\n\n[Retest Failed by ${user?.name || 'QA'} on ${new Date().toLocaleDateString()}]: ${reopenReason.trim()}`
    };

    const newDescription = serializeBugDetails(updatedDetails);

    // Optimistic UI
    setBugs(prev => prev.map(b => b.id === reopenModalBug.id ? { ...b, status: 'reopened', description: newDescription } : b));

    try {
      const res = await fetch(`/api/tech/bugs/${reopenModalBug.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: 'reopened',
          description: newDescription
        })
      });

      if (!res.ok) throw new Error('Failed');
      toast.error('Bug reopened and returned to developer queue 🔄');
      setReopenModalBug(null);
      setReopenReason('');
    } catch (error) {
      toast.error('Failed to reopen bug');
      fetchBugs();
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSeverityBadge = (severity: string) => {
    const styles: Record<string, string> = {
      critical: 'bg-red-100 text-red-800 border-red-200',
      high: 'bg-orange-100 text-orange-800 border-orange-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      low: 'bg-blue-100 text-blue-800 border-blue-200'
    };
    return (
      <span className={`text-[11px] font-extrabold px-2 py-0.5 rounded border capitalize ${styles[severity.toLowerCase()] || styles.medium}`}>
        {severity}
      </span>
    );
  };

  if (loading) return <div className="flex justify-center p-8 text-xs font-bold text-slate-500">Loading Retest Queue...</div>;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <RefreshCcw className="text-purple-600" size={24} />
              <h1 className="text-lg font-extrabold text-slate-900">Retesting &amp; Defect Verification</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Verify fixed defects submitted by developers. Pass to Close or Reopen with failure notes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="bg-purple-50 text-purple-700 px-3 py-1.5 rounded-xl text-xs font-extrabold border border-purple-200 flex items-center gap-1.5">
              <RefreshCcw size={14} className="animate-spin-slow" />
              {pendingRetestBugs.length} Pending Verification
            </span>
          </div>
        </div>

        {/* Tab switch */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewTab('pending')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                viewTab === 'pending'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <RefreshCcw size={13} />
              Pending Retests ({pendingRetestBugs.length})
            </button>
            <button
              onClick={() => setViewTab('history')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                viewTab === 'history'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <History size={13} />
              Verification History ({verifiedHistoryBugs.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
              <input
                type="text"
                placeholder="Search defects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white outline-none"
              />
            </div>

            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="all">All Projects</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Cards List */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {filteredBugs.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-500 bg-white rounded-2xl border border-dashed border-slate-300">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400 mb-3" />
            <p className="text-base font-bold text-slate-900">
              {viewTab === 'pending' ? 'Zero Bugs Pending Verification!' : 'No verified bug history yet.'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {viewTab === 'pending' ? 'All fixed bugs have been tested and verified.' : 'Verify bugs from the pending queue to see history.'}
            </p>
          </div>
        ) : (
          filteredBugs.map(bug => {
            const details = parseBugDetails(bug.description);
            const bugId = details.bugId || `BUG-${bug.id.slice(-4).toUpperCase()}`;

            return (
              <div 
                key={bug.id} 
                className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 flex flex-col hover:border-purple-300 transition-all"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold bg-purple-100 text-purple-800 px-2.5 py-1 rounded-lg">
                      {bugId}
                    </span>
                    <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {details.module || 'General'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      • {bug.project?.name || 'General Platform'}
                    </span>
                  </div>
                  {getSeverityBadge(bug.severity)}
                </div>

                {/* Title */}
                <div className="mt-3">
                  <h3 className="font-extrabold text-sm text-slate-900">{bug.title}</h3>
                </div>

                {/* Expected vs Actual & Description */}
                <div className="mt-3 space-y-2 text-xs flex-grow">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-bold text-slate-700 block mb-0.5">Steps / Original Defect:</span>
                    <p className="text-slate-600 whitespace-pre-line text-[11px] font-mono">
                      {details.defectDescription || details.rawText || 'No details.'}
                    </p>
                  </div>

                  {(details.expectedResult || details.actualResult) && (
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 bg-blue-50/60 rounded-lg border border-blue-100">
                        <strong className="text-blue-900 block">Expected:</strong>
                        <span className="text-blue-800">{details.expectedResult || 'N/A'}</span>
                      </div>
                      <div className="p-2 bg-red-50/60 rounded-lg border border-red-100">
                        <strong className="text-red-900 block">Reported Defect:</strong>
                        <span className="text-red-800">{details.actualResult || 'N/A'}</span>
                      </div>
                    </div>
                  )}

                  {details.evidenceUrl && (
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-700 text-xs flex items-center gap-1">
                          <ImageIcon size={13} /> Defect Evidence:
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              downloadEvidenceImage(
                                details.evidenceUrl,
                                `${details.bugId || 'bug'}-evidence.png`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-[11px] font-bold cursor-pointer transition active:scale-95"
                          >
                            <Download size={11} />
                            Download
                          </button>
                          <a
                            href={details.evidenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-[11px]"
                          >
                            <ExternalLink size={11} />
                            View
                          </a>
                        </div>
                      </div>
                      <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-900 p-2 flex justify-center">
                        <img 
                          src={details.evidenceUrl} 
                          alt="Evidence" 
                          className="max-h-52 object-contain rounded-lg" 
                        />
                      </div>
                    </div>
                  )}

                  {details.retestNotes && (
                    <div className="p-2.5 bg-purple-50 rounded-lg border border-purple-200 text-[11px]">
                      <strong className="text-purple-900 block">Latest Verification Remarks:</strong>
                      <span className="text-purple-800">{details.retestNotes}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  {viewTab === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setReopenModalBug(bug)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        <XCircle size={15} /> Reopen Bug (Fail)
                      </button>
                      <button
                        onClick={() => handleVerifyAndClose(bug)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 size={15} /> Verify &amp; Close (Pass)
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-bold text-emerald-700 flex items-center gap-1">
                        <ShieldCheck size={14} /> Verified &amp; Closed
                      </span>
                      <span>
                        {details.retestDate ? new Date(details.retestDate).toLocaleDateString() : 'Closed'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Reopen Modal */}
      {reopenModalBug && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-red-100 bg-red-50">
              <div className="flex items-center gap-2">
                <AlertCircle size={20} className="text-red-600" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Reopen Defect &amp; Return to Developer</h3>
                  <p className="text-[11px] text-red-700">Provide reason why verification failed</p>
                </div>
              </div>
              <button
                onClick={() => { setReopenModalBug(null); setReopenReason(''); }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmReopen} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Defect Title
                </label>
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                  {reopenModalBug.title}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Retest Failure Reason / Why is it still failing? *
                </label>
                <textarea
                  rows={4}
                  required
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="e.g. Issue still persists on Chrome 122 when submitting booking with international address. Network throws 500 error."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setReopenModalBug(null); setReopenReason(''); }}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Reopening...' : 'Reopen Bug & Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
