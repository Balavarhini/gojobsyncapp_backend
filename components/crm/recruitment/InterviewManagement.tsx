'use client';

import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Clock, User, Video, Phone, Building2, CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';

export default function InterviewManagement() {
  const [data, setData] = useState<{interviews: any[], interviewers: any[]}>({ interviews: [], interviewers: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'completed'>('upcoming');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [openJobs, setOpenJobs] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Form state
  const [candidateId, setCandidateId] = useState('');
  const [requirementId, setRequirementId] = useState('');
  const [interviewerId, setInterviewerId] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [type, setType] = useState('video');
  const [duration, setDuration] = useState('60');

  useEffect(() => {
    fetch('/api/recruitment/interviews')
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const getInterviewerName = (id: string) => {
    const i = data.interviewers.find(i => i.id === id);
    return i ? i.name : 'Unknown Interviewer';
  };

  const openScheduleModal = async () => {
    setIsModalOpen(true);
    try {
      const pipeRes = await fetch('/api/recruitment/pipeline');
      const pipeData = await pipeRes.json();
      if (Array.isArray(pipeData)) setOpenJobs(pipeData);
    } catch (e) {
      console.error('Failed to load dropdown data:', e);
    }
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const fetchCands = async () => {
      setIsSearching(true);
      try {
        let url = '/api/recruitment/candidates?limit=50';
        if (candidateSearch) {
           url += `&q=${encodeURIComponent(candidateSearch)}`;
        }
        const res = await fetch(url);
        const data = await res.json();
        
        let allCands = data.data || [];
        
        if (requirementId) {
           const job = openJobs.find(j => j.id === requirementId);
           if (job && job.candidateApplications) {
              const portalCands = job.candidateApplications.map((app: any) => ({
                 id: app.candidateAccount?.id || app.id,
                 name: `${app.candidateAccount?.name || 'Unknown'} (Portal)`,
                 email: app.candidateAccount?.email
              }));
              allCands = [...portalCands, ...allCands];
           }
        }
        
        // Remove duplicates by email
        const unique = Array.from(new Map(allCands.map((c: any) => [c.email, c])).values());
        setCandidates(unique);
      } catch (err) {
        console.error(err);
      }
      setIsSearching(false);
    };

    const timer = setTimeout(fetchCands, 400);
    return () => clearTimeout(timer);
  }, [candidateSearch, requirementId, openJobs, isModalOpen]);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = { candidateId, requirementId, interviewerId, scheduledAt, type, duration };
      const res = await fetch('/api/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        // Refresh interview list
        const updatedRes = await fetch('/api/recruitment/interviews');
        const updatedData = await updatedRes.json();
        setData(updatedData);
        setIsModalOpen(false);
        // Reset form
        setCandidateId(''); setRequirementId(''); setInterviewerId(''); setScheduledAt('');
      } else {
        alert('Failed to schedule interview');
      }
    } catch (err) {
      alert('Error scheduling interview');
    }
    setIsSubmitting(false);
  };

  const handleDeleteInterview = async (id: string) => {
    if (!confirm('Are you sure you want to cancel and delete this interview? The candidate will be moved back to the general pool.')) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/interviews?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        const updatedRes = await fetch('/api/recruitment/interviews');
        const updatedData = await updatedRes.json();
        setData(updatedData);
      } else {
        alert('Failed to delete interview');
      }
    } catch (err) {
      alert('Error deleting interview');
    }
    setIsDeleting(false);
  };

  const upcoming = data.interviews.filter(i => ['scheduled', 'in_progress'].includes(i.status));
  const completed = data.interviews.filter(i => !['scheduled', 'in_progress'].includes(i.status));

  const displayList = activeTab === 'upcoming' ? upcoming : completed;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[750px]">
      
      {/* Header Tabs */}
      <div className="p-0 border-b border-gray-100 bg-gray-50 flex justify-between shrink-0">
        <div className="flex">
          <button 
            onClick={() => setActiveTab('upcoming')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'upcoming' ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Upcoming & Active ({upcoming.length})
          </button>
          <button 
            onClick={() => setActiveTab('completed')}
            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'completed' ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Completed & Feedback ({completed.length})
          </button>
        </div>
        <div className="p-2 flex items-center pr-4">
          <button 
            onClick={openScheduleModal}
            className="px-4 py-2 bg-blue-600 text-white font-medium text-sm rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            + Schedule Interview
          </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-auto p-4">
        {loading ? (
          <div className="flex justify-center items-center h-full text-slate-500">Loading schedules...</div>
        ) : displayList.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-slate-500 p-12">
            <CalendarIcon size={48} className="text-slate-200 mb-4" />
            <p>No interviews found for this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayList.map(interview => {
              const dateObj = new Date(interview.scheduledAt);
              
              return (
                <div key={interview.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow bg-white flex flex-col">
                  
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-slate-800 text-lg">{interview.candidate.name}</h3>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                        <BriefcaseIcon size={14} /> {interview.requirement.title}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                      interview.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                      interview.status === 'completed' ? 'bg-green-100 text-green-700' : 
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {interview.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-3 text-sm text-slate-600 bg-slate-50 p-2 rounded">
                      <CalendarIcon size={16} className="text-slate-400" />
                      <span>{dateObj.toLocaleDateString()} at {dateObj.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</span>
                    </div>
                    
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      <User size={16} className="text-slate-400" />
                      <span>Interviewer: <strong>{getInterviewerName(interview.interviewerId)}</strong></span>
                    </div>

                    <div className="flex items-center gap-3 text-sm text-slate-600">
                      {interview.type === 'video' ? <Video size={16} className="text-blue-400" /> : 
                       interview.type === 'phone' ? <Phone size={16} className="text-green-400" /> : 
                       <Building2 size={16} className="text-purple-400" />}
                      <span className="capitalize">{interview.type} Interview</span>
                    </div>
                  </div>

                  {activeTab === 'completed' && interview.feedback && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Feedback Rating: {interview.rating}/5</p>
                      <p className="text-sm text-slate-700 italic border-l-2 border-slate-300 pl-2">"{interview.feedback}"</p>
                      <p className="text-xs font-bold mt-2">
                        Recommendation: <span className={interview.recommendation === 'select' ? 'text-green-600' : interview.recommendation === 'reject' ? 'text-red-600' : 'text-amber-600'}>{interview.recommendation?.toUpperCase()}</span>
                      </p>
                    </div>
                  )}

                  {activeTab === 'upcoming' && (
                    <div className="mt-4 pt-4 border-t border-gray-100 flex gap-2">
                      <button 
                        onClick={() => handleDeleteInterview(interview.id)}
                        disabled={isDeleting}
                        className="flex-1 py-1.5 bg-white border border-red-200 text-red-600 rounded text-xs font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button className="flex-1 py-1.5 bg-white border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 transition-colors">
                        Reschedule
                      </button>
                      <Link href={`/crm/recruitment/interviews/${interview.id}`} className="flex-1 py-1.5 text-center bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium hover:bg-blue-100 transition-colors block leading-tight pt-[6px]">
                        Join Call
                      </Link>
                    </div>
                  )}
                  
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-slate-800">Schedule Interview</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="schedule-form" onSubmit={handleScheduleSubmit} className="space-y-4">
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">1. Job Requirement</label>
                  <select required value={requirementId} onChange={e => setRequirementId(e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    <option value="" disabled>Choose job...</option>
                    {openJobs.map(job => (
                      <option key={job.id} value={job.id}>{job.title} - {job.client?.companyName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">2. Select Candidate</label>
                  <input 
                    type="text" 
                    placeholder="Search 90k+ database by name, phone, or email..." 
                    value={candidateSearch}
                    onChange={e => setCandidateSearch(e.target.value)}
                    className="w-full p-2 mb-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <select required value={candidateId} onChange={e => setCandidateId(e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    <option value="" disabled>{isSearching ? 'Searching...' : 'Choose candidate...'}</option>
                    {candidates.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.email || c.phone || 'No Contact'})</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Assign Interviewer</label>
                  <select required value={interviewerId} onChange={e => setInterviewerId(e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    <option value="" disabled>Choose interviewer...</option>
                    {data.interviewers.map(i => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Date & Time</label>
                    <input required type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Duration (mins)</label>
                    <select value={duration} onChange={e => setDuration(e.target.value)} className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                      <option value="15">15 mins</option>
                      <option value="30">30 mins</option>
                      <option value="45">45 mins</option>
                      <option value="60">60 mins</option>
                      <option value="90">90 mins</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Interview Type</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="type" value="video" checked={type === 'video'} onChange={e => setType(e.target.value)} className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300" />
                      <span className="text-sm text-slate-700">Video Call</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="type" value="phone" checked={type === 'phone'} onChange={e => setType(e.target.value)} className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300" />
                      <span className="text-sm text-slate-700">Phone Call</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="type" value="in_person" checked={type === 'in_person'} onChange={e => setType(e.target.value)} className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300" />
                      <span className="text-sm text-slate-700">In-Person</span>
                    </label>
                  </div>
                </div>
                
              </form>
            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors">
                Cancel
              </button>
              <button 
                type="submit" 
                form="schedule-form" 
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Scheduling...' : 'Schedule Interview'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BriefcaseIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  );
}
