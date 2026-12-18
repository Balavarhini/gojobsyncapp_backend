'use client';

import { useState, useEffect } from 'react';
import { Phone, Users, Calendar, ArrowRight, Eye, RefreshCw, AlertCircle, FileImage, Image as ImageIcon, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function OperationsTrackerPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 });
  
  // Image Viewer Modal
  const [viewImage, setViewImage] = useState<string | null>(null);

  const fetchTrackerData = async (page = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/operations-tracker?page=${page}&limit=${pagination.limit}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data || []);
        if (json.pagination) setPagination(json.pagination);
      }
    } catch (e) {
      toast.error("Failed to load operations tracking data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrackerData(pagination.page);
  }, [pagination.page]);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Operations Tracker</h1>
          <p className="text-sm text-slate-500 mt-1">Monitor candidates assigned by HR Operations to the Operations team.</p>
        </div>
        <button onClick={() => fetchTrackerData(pagination.page)} className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-indigo-700 transition">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh Data
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase tracking-wider">
                <th className="p-4">Candidate</th>
                <th className="p-4">Assignment (HR &rarr; Ops)</th>
                <th className="p-4">Call Status</th>
                <th className="p-4">Notes</th>
                <th className="p-4 text-center">Screenshot</th>
                <th className="p-4 text-right">Core Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <RefreshCw size={24} className="animate-spin text-indigo-400" />
                      <p>Loading tracking data...</p>
                    </div>
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 font-medium">
                    <div className="flex flex-col items-center gap-3">
                      <AlertCircle size={32} className="text-slate-300" />
                      <p>No candidates have been assigned to operations yet.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                data.map((c, idx) => (
                  <tr key={c.id} className={`border-b border-slate-100 hover:bg-slate-50/80 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}`}>
                    <td className="p-4 align-top">
                      <div className="font-bold text-slate-800">{c.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{c.phone}</div>
                      <div className="text-[10px] text-slate-400 mt-1">{new Date(c.updatedAt).toLocaleString()}</div>
                    </td>
                    <td className="p-4 align-top">
                      <div className="flex items-center gap-2 text-sm">
                        <div className="px-2 py-1 bg-amber-50 text-amber-700 rounded text-xs font-semibold border border-amber-100 shrink-0">
                          {c.assignedBy?.name || 'HR Team'}
                        </div>
                        <ArrowRight size={14} className="text-slate-300 shrink-0" />
                        <div className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-semibold border border-blue-100 shrink-0">
                          {c.assignedSupport?.name || 'Operations'}
                        </div>
                      </div>
                    </td>
                    <td className="p-4 align-top">
                      {c.operationCallStatus ? (
                        <span className={`inline-flex px-2 py-1 rounded text-xs font-bold border ${c.operationCallStatus === 'Completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>
                          {c.operationCallStatus}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Not called yet</span>
                      )}
                    </td>
                    <td className="p-4 align-top">
                      <div className="text-xs text-slate-600 max-w-xs break-words">
                        {c.operationCallNotes ? c.operationCallNotes : <span className="text-slate-300 italic">No notes</span>}
                      </div>
                    </td>
                    <td className="p-4 align-top text-center">
                      {c.operationCallScreenshot ? (
                        <button onClick={() => setViewImage(c.operationCallScreenshot)} className="inline-flex items-center justify-center p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition shadow-sm" title="View Screenshot">
                          <ImageIcon size={18} />
                        </button>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="p-4 align-top text-right">
                      <span className={`inline-flex px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${c.status === 'completed' ? 'bg-emerald-500 text-white shadow-sm' : c.status === 'new' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'}`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
            <span className="text-xs text-slate-500 font-medium">Page {pagination.page} of {pagination.totalPages}</span>
            <div className="flex gap-2">
              <button 
                onClick={() => setPagination(p => ({ ...p, page: Math.max(1, p.page - 1) }))} 
                disabled={pagination.page === 1}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs font-bold text-slate-700 disabled:opacity-50 hover:bg-slate-50 transition"
              >
                Previous
              </button>
              <button 
                onClick={() => setPagination(p => ({ ...p, page: Math.min(p.totalPages, p.page + 1) }))} 
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded text-xs font-bold text-slate-700 disabled:opacity-50 hover:bg-slate-50 transition"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Image Viewer Modal */}
      {viewImage && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={() => setViewImage(null)}>
          <div className="relative max-w-5xl max-h-[90vh] w-full flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <div className="w-full flex justify-end mb-2">
              <button onClick={() => setViewImage(null)} className="p-2 bg-white/20 text-white rounded-full hover:bg-white/30 transition">
                <X size={24} />
              </button>
            </div>
            <img src={viewImage} alt="Call Screenshot" className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}
