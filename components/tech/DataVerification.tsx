'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, PhoneCall, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string | null;
  currentRole: string | null;
  experience: string | null;
  createdAt: string;
};

export default function DataVerification() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [unverifiedApplied, setUnverifiedApplied] = useState<number>(0);
  const [unverifiedUploaded, setUnverifiedUploaded] = useState<number>(0);
  const [totalApplied, setTotalApplied] = useState<number>(0);
  const [totalUploaded, setTotalUploaded] = useState<number>(0);
  const [sourceFilter, setSourceFilter] = useState<'applied' | 'excel_upload'>('applied');
  
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [notes, setNotes] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    fetchUnverified();
  }, [sourceFilter]);

  const fetchUnverified = async (cursor?: string) => {
    if (cursor) setLoadingMore(true);
    else setLoading(true);

    try {
      const url = `/api/tech/data-verification?source=${sourceFilter}${cursor ? `&cursor=${cursor}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (cursor) {
          setCandidates(prev => [...prev, ...data.data]);
        } else {
          setCandidates(data.data);
          setTotalCount(data.totalCount);
          setUnverifiedApplied(data.unverifiedApplied);
          setUnverifiedUploaded(data.unverifiedUploaded);
          setTotalApplied(data.totalApplied);
          setTotalUploaded(data.totalUploaded);
        }
        setNextCursor(data.nextCursor);
      }
    } catch (error) {
      toast.error('Failed to load verification queue');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleVerify = async (id: string, status: 'verified' | 'rejected') => {
    setVerifyingId(id);
    try {
      const res = await fetch('/api/tech/data-verification', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, notes: notes[id] || '' })
      });

      if (res.ok) {
        toast.success(`Profile marked as ${status}`);
        setCandidates(prev => prev.filter(c => c.id !== id));
        setTotalCount(prev => prev - 1);
      } else {
        toast.error('Failed to update status');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setVerifyingId(null);
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-green-100 text-green-600 p-2.5 rounded-lg">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Verification Queue ({totalCount})</h2>
              <p className="text-sm text-slate-500">Profiles that need phone verification to ensure data authenticity.</p>
            </div>
          </div>
        </div>
        
        {/* Tabs for Source Filtering */}
        <div className="flex bg-white rounded-lg p-1 border border-slate-200 w-fit">
          <button
            onClick={() => { setSourceFilter('applied'); setNextCursor(null); }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${sourceFilter === 'applied' ? 'bg-green-50 text-green-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            Portal Registrations ({unverifiedApplied} Unverified / {totalApplied} Total)
          </button>
          <button
            onClick={() => { setSourceFilter('excel_upload'); setNextCursor(null); }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${sourceFilter === 'excel_upload' ? 'bg-green-50 text-green-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}
          >
            Bulk Uploaded ({unverifiedUploaded} Unverified / {totalUploaded} Total)
          </button>
        </div>
      </div>

      <div className="overflow-x-auto min-h-[300px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-sm border-b border-slate-200">
              <th className="px-6 py-4 font-medium w-16">S.No</th>
              <th className="px-6 py-4 font-medium">Candidate Profile</th>
              <th className="px-6 py-4 font-medium">Verification Notes</th>
              <th className="px-6 py-4 font-medium text-right">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {candidates.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-3">
                    <div className="p-3 bg-green-50 text-green-600 rounded-full">
                      <CheckCircle size={24} />
                    </div>
                    Queue is empty. All {sourceFilter === 'applied' ? 'portal registered' : 'bulk uploaded'} profiles are verified!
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
                    <div className="font-semibold text-slate-800">{candidate.name}</div>
                    <div className="text-sm text-slate-600 mt-1 flex flex-col gap-0.5">
                      <span className="flex items-center gap-1"><PhoneCall size={14} className="text-slate-400"/> {candidate.phone}</span>
                      <span className="text-slate-500">{candidate.email}</span>
                      {candidate.currentRole && <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600 w-fit mt-1">{candidate.currentRole}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <textarea 
                      value={notes[candidate.id] || ''}
                      onChange={(e) => setNotes(prev => ({ ...prev, [candidate.id]: e.target.value }))}
                      placeholder="Add notes from phone call..."
                      className="w-full min-h-[80px] p-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none resize-y"
                    />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex flex-col items-end gap-2">
                      <button 
                        onClick={() => handleVerify(candidate.id, 'verified')}
                        disabled={verifyingId === candidate.id}
                        className="w-32 px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <CheckCircle size={16} /> Verify
                      </button>
                      <button 
                        onClick={() => handleVerify(candidate.id, 'rejected')}
                        disabled={verifyingId === candidate.id}
                        className="w-32 px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <XCircle size={16} /> Reject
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
              onClick={() => fetchUnverified(nextCursor)}
              disabled={loadingMore}
              className="px-6 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {loadingMore ? 'Loading...' : 'Load More Unverified'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
