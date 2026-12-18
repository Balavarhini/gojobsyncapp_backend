'use client';

import React, { useState, useEffect } from 'react';
import { Trash2, AlertCircle, Edit, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  currentRole: string | null;
  expectedSalary: string | null;
  resumeUrl: string | null;
};

export default function DataOperations() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<'applied' | 'excel_upload'>('applied');
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalApplied, setTotalApplied] = useState<number>(0);
  const [totalUploaded, setTotalUploaded] = useState<number>(0);

  useEffect(() => {
    fetchOperationsData();
  }, [sourceFilter]);

  const fetchOperationsData = async (cursor?: string) => {
    if (cursor) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    try {
      const url = `/api/tech/data-quality/operations?source=${sourceFilter}${cursor ? `&cursor=${cursor}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (cursor) {
          setCandidates(prev => [...prev, ...data.data]);
        } else {
          setCandidates(data.data);
        }
        setNextCursor(data.nextCursor);
        if (!cursor) {
          setTotalCount(data.totalCount);
          setTotalApplied(data.totalApplied);
          setTotalUploaded(data.totalUploaded);
        }
      }
    } catch (error) {
      toast.error('Failed to load operations data');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const deleteCandidate = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this profile?')) return;
    
    // Optimistic UI
    setCandidates(prev => prev.filter(c => c.id !== id));
    
    try {
      // Reusing the duplicates delete API for convenience, or you can create a specific one
      const res = await fetch(`/api/tech/data-quality/duplicates/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed');
      toast.success('Profile deleted successfully');
    } catch (error) {
      toast.error('Failed to delete profile');
      fetchOperationsData();
    }
  };

  const getMissingFieldsText = (c: Candidate) => {
    const missing = [];
    if (!c.currentRole) missing.push('Role');
    if (!c.expectedSalary) missing.push('Salary');
    if (!c.resumeUrl) missing.push('Resume');
    return missing.join(', ');
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 bg-slate-50">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <AlertCircle className="text-orange-500" size={20} />
              Incomplete Profiles ({totalCount})
            </h2>
            <p className="text-sm text-slate-500 mt-1">Candidates missing critical information requiring manual review or deletion.</p>
          </div>
        </div>
        
        {/* Tabs for Source Filtering */}
        <div className="flex bg-white rounded-lg p-1 border border-slate-200 w-fit">
          <button
            onClick={() => { setSourceFilter('applied'); setNextCursor(null); }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${sourceFilter === 'applied' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            Portal Registrations (Total: {totalApplied})
          </button>
          <button
            onClick={() => { setSourceFilter('excel_upload'); setNextCursor(null); }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${sourceFilter === 'excel_upload' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            Bulk Uploaded (Total: {totalUploaded})
          </button>
        </div>
      </div>

      <div className="overflow-x-auto relative min-h-[300px]">
        {loading && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-10 flex items-center justify-center">
            <div className="text-blue-600 font-medium">Loading...</div>
          </div>
        )}
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
              <th className="px-6 py-4 font-medium w-16">S.No</th>
              <th className="px-6 py-4 font-medium">Candidate Details</th>
              <th className="px-6 py-4 font-medium">Contact</th>
              <th className="px-6 py-4 font-medium">Missing Data</th>
              <th className="px-6 py-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {candidates.length === 0 && !loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 bg-green-50 text-green-600 rounded-full">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                    </div>
                    No incomplete profiles found for {sourceFilter === 'applied' ? 'new registrations' : 'bulk uploads'}. Data looks clean!
                  </div>
                </td>
              </tr>
            ) : (
              candidates.map((candidate, index) => (
                <tr key={candidate.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-800">{candidate.name}</div>
                    <div className="text-xs text-slate-400 mt-1">ID: {candidate.id.slice(-8)}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    <div>{candidate.email}</div>
                    <div>{candidate.phone}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 text-xs font-medium px-2.5 py-1 rounded-full border border-red-100">
                      Missing: {getMissingFieldsText(candidate)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button className="p-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors" title="Request Update">
                        <Edit size={18} />
                      </button>
                      <button 
                        onClick={() => deleteCandidate(candidate.id)}
                        className="p-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors" title="Delete Profile"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        
        {nextCursor && (
          <div className="p-6 flex justify-center border-t border-slate-200">
            <button
              onClick={() => fetchOperationsData(nextCursor)}
              disabled={loadingMore}
              className="px-6 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {loadingMore ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                  Loading...
                </>
              ) : (
                'Load More Profiles'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
