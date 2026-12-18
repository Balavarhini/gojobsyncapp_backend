'use client';

import React, { useState, useEffect } from 'react';
import { Search, MapPin, Briefcase, FileText, Download, Phone, Mail, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { parseLocation } from '@/lib/parseLocation';

const openResume = (url: string) => {
  if (!url) return;
  if (url.startsWith('data:')) {
    try {
      const arr = url.split(',');
      const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/pdf';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const blob = new Blob([u8arr], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } catch (e) {
      console.error('Failed to open base64 PDF', e);
      alert('Failed to open resume.');
    }
  } else {
    window.open(url, '_blank');
  }
};

export default function CandidateDatabase() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [openJobs, setOpenJobs] = useState<any[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const limit = 50;

  useEffect(() => {
    fetch('/api/recruitment/pipeline')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setOpenJobs(data);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      fetch(`/api/recruitment/candidates?page=${page}&limit=${limit}${search ? `&q=${encodeURIComponent(search)}` : ''}`)
        .then(res => res.json())
        .then(resData => {
          if (resData.data) {
            setCandidates(resData.data);
            setTotalCount(resData.pagination.total);
            setTotalPages(resData.pagination.totalPages);
          } else {
            setCandidates(resData);
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search, page]);

  // Reset page when search changes
  useEffect(() => {
    setPage(1);
  }, [search]);

  const handleShortlist = async (candidateId: string, jobId: string) => {
    if (!jobId) return;
    setUpdatingId(candidateId);
    try {
      const isRemoving = jobId === 'remove';
      const res = await fetch(`/api/recruitment/candidates/${candidateId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          appliedFor: isRemoving ? null : jobId, 
          status: isRemoving ? 'new' : 'shortlisted' 
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setCandidates(prev => prev.map(c => c.id === candidateId ? { ...c, requirement: updated.requirement, status: updated.status } : c));
      } else {
        alert('Failed to update candidate');
      }
    } catch (e) {
      alert('Error updating candidate');
    }
    setUpdatingId(null);
  };

  const filtered = candidates;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[750px]">
      
      {/* Header & Controls */}
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input 
            type="text" 
            placeholder="Search candidates by name, email, skills, role..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition-colors">
            <Filter size={16} /> Filter
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition-colors">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading candidate database...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500 flex flex-col items-center">
            <UsersIcon size={48} className="text-slate-200 mb-4" />
            <p className="text-lg font-medium text-slate-600 mb-1">No Candidates Found</p>
            <p className="text-sm">Try adjusting your search criteria</p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-gray-50 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-6 py-4 font-semibold">Candidate Info</th>
                <th className="px-6 py-4 font-semibold">Current Role</th>
                <th className="px-6 py-4 font-semibold">Experience</th>
                <th className="px-6 py-4 font-semibold">Applications</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(candidate => (
                <tr key={candidate.id} className="hover:bg-slate-50 transition-colors">
                  
                  <td className="px-6 py-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0">
                        {candidate.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 text-base">{candidate.name}</p>
                        <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                          <span className="flex items-center gap-1"><Mail size={12} /> {candidate.email}</span>
                          <span className="flex items-center gap-1"><Phone size={12} /> {candidate.phone}</span>
                        </div>
                        {candidate.location && (
                          <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                            <MapPin size={12} />
                            {parseLocation(candidate.location)}
                          </div>
                        )}
                        {candidate.resumeUrl && (
                          <button onClick={() => openResume(candidate.resumeUrl)} className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 mt-2 font-medium">
                            <FileText size={12} /> View Resume
                          </button>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 max-w-xs">
                    {candidate.currentRole ? (
                      <div className="text-xs text-slate-600">
                        {(() => {
                          try {
                            const roles = JSON.parse(candidate.currentRole);
                            if (Array.isArray(roles) && roles.length > 0) {
                              const recent = roles[0];
                              return (
                                <div>
                                  <p className="font-semibold text-slate-800 text-sm">{recent.role}</p>
                                  <p className="text-slate-500 mb-1">{recent.company} ({recent.from} - {recent.to})</p>
                                  {roles.length > 1 && (
                                    <p className="text-[10px] text-slate-400">+{roles.length - 1} more roles</p>
                                  )}
                                </div>
                              );
                            }
                            return <p>{candidate.currentRole}</p>;
                          } catch {
                            return (
                              <div>
                                <p className="font-medium text-slate-700">{candidate.currentRole}</p>
                                <p className="text-xs text-slate-500">{candidate.currentCompany}</p>
                              </div>
                            );
                          }
                        })()}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">Not specified</span>
                    )}
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-2">
                      <div>
                        <span className="text-slate-700 font-medium">
                          {(() => {
                            if (!candidate.experience) return 'Fresher';
                            try {
                              if (candidate.experience.startsWith('[')) {
                                const parsed = JSON.parse(candidate.experience);
                                if (Array.isArray(parsed)) {
                                  if (parsed.length > 0) {
                                    const { role, company } = parsed[0];
                                    if (role || company) {
                                      const r = `${role || 'Employee'} ${company ? `at ${company}` : ''}`.trim();
                                      return r.length > 40 ? r.slice(0, 40) + '...' : r;
                                    }
                                  }
                                  return 'Fresher';
                                }
                              }
                            } catch (e) {}
                            return candidate.experience.length > 40 ? candidate.experience.slice(0, 40) + '...' : candidate.experience;
                          })()}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">Exp: {candidate.expectedSalary || '-'}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(() => {
                          let skills: string[] = [];
                          try {
                            skills = JSON.parse(candidate.skills || '[]');
                            if (!Array.isArray(skills)) skills = [candidate.skills];
                          } catch (e) {
                            skills = candidate.skills ? candidate.skills.split(',') : [];
                          }
                          
                          return (
                            <>
                              {skills.slice(0, 3).map((skill, idx) => (
                                <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[10px] font-medium border border-blue-100">
                                  {skill.trim()}
                                </span>
                              ))}
                              {skills.length > 3 && (
                                <span className="px-2 py-0.5 bg-gray-50 text-gray-500 rounded text-[10px] font-medium border border-gray-100">
                                  +{skills.length - 3}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    {candidate.requirement ? (
                      <div className="flex flex-col gap-1">
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-bold inline-block w-fit">
                          {candidate.status}
                        </span>
                        <span className="text-[10px] text-slate-500 truncate max-w-[150px]">
                          {candidate.requirement.title}
                        </span>
                      </div>
                    ) : (
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs font-semibold">General Pool</span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end items-center gap-2">
                      <select
                        onChange={(e) => handleShortlist(candidate.id, e.target.value)}
                        value=""
                        disabled={updatingId === candidate.id}
                        className="px-2 py-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded font-medium text-xs outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer disabled:opacity-50"
                      >
                        <option value="" disabled>{updatingId === candidate.id ? 'Updating...' : 'Move to Pipeline'}</option>
                        {candidate.requirement && <option value="remove" className="text-red-600 font-semibold">Undo Shortlist (Remove)</option>}
                        {openJobs.map(job => (
                          <option key={job.id} value={job.id}>Shortlist for {job.title}</option>
                        ))}
                      </select>
                      {candidate.resumeUrl ? (
                        <button 
                          onClick={() => openResume(candidate.resumeUrl)}
                          className="inline-block px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded font-medium transition-colors text-xs text-center"
                        >
                          View Profile
                        </button>
                      ) : (
                        <button 
                          onClick={() => alert(`Profile view for ${candidate.name} is under development. No resume is available.`)}
                          className="px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded font-medium transition-colors text-xs"
                        >
                          View Profile
                        </button>
                      )}
                    </div>
                  </td>

                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      {/* Footer / Pagination */}
      <div className="p-4 border-t border-gray-100 bg-white shrink-0 flex justify-between items-center text-sm text-slate-500">
        <p>Showing {filtered.length} candidates on this page</p>
        
        <div className="flex items-center gap-4">
          <p>Total: <span className="font-medium text-slate-700">{totalCount}</span></p>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={20} />
            </button>
            <span className="text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || totalPages === 0}
              className="p-1 rounded hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Just a quick icon helper for the empty state
function UsersIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
