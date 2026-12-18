"use client";
import { useState } from "react";
import { Search, Briefcase, UserCircle, Send, CheckCircle2, Share2 } from "lucide-react";
import { shareJobWithCandidates } from "./actions";

export default function ShareJobsClient({ jobs, candidates, currentUserId }: { jobs: any[], candidates: any[], currentUserId: string }) {
  const [jobSearchTerm, setJobSearchTerm] = useState("");
  const [candidateSearchTerm, setCandidateSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const filteredJobs = jobs.filter(j => 
    j.title.toLowerCase().includes(jobSearchTerm.toLowerCase()) ||
    j.employer.companyName.toLowerCase().includes(jobSearchTerm.toLowerCase())
  );

  const filteredCandidates = candidates.filter(c => 
    c.name.toLowerCase().includes(candidateSearchTerm.toLowerCase()) ||
    c.skills.toLowerCase().includes(candidateSearchTerm.toLowerCase()) ||
    (c.headline || "").toLowerCase().includes(candidateSearchTerm.toLowerCase())
  );

  const toggleCandidate = (id: string) => {
    if (selectedCandidates.includes(id)) {
      setSelectedCandidates(selectedCandidates.filter(cId => cId !== id));
    } else {
      setSelectedCandidates([...selectedCandidates, id]);
    }
  };

  const handleShare = async () => {
    if (!selectedJob || selectedCandidates.length === 0) return;
    if (!confirm(`Are you sure you want to share ${selectedJob.title} with ${selectedCandidates.length} candidate(s)?`)) return;
    
    setLoading(true);
    await shareJobWithCandidates(selectedJob.id, selectedCandidates, currentUserId);
    
    alert(`Successfully shared ${selectedJob.title} with ${selectedCandidates.length} candidate(s)!`);
    setSelectedCandidates([]);
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Share2 className="text-blue-600" /> Share Jobs
          </h1>
          <p className="text-gray-500 mt-1">Distribute active portal jobs directly to candidates.</p>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        {/* Left Pane: Job Selection */}
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700 flex flex-col gap-3">
            <span>Select Job to Share</span>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input 
                type="text" 
                placeholder="Search active jobs..." 
                value={jobSearchTerm}
                onChange={(e) => setJobSearchTerm(e.target.value)}
                className="pl-8 pr-4 py-1.5 w-full border border-slate-200 rounded text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {filteredJobs.length === 0 ? (
              <p className="text-center text-slate-500 text-sm mt-10">No active jobs found.</p>
            ) : (
              filteredJobs.map(job => (
                <button
                  key={job.id}
                  onClick={() => { setSelectedJob(job); setSelectedCandidates([]); }}
                  className={`w-full text-left p-4 rounded-xl border transition ${selectedJob?.id === job.id ? 'border-blue-300 bg-blue-50' : 'border-transparent hover:bg-slate-50'}`}
                >
                  <h3 className="font-bold text-slate-800 text-sm truncate">{job.title}</h3>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-500 truncate">{job.employer.companyName}</span>
                    <span className="text-[10px] bg-slate-200 text-slate-600 px-2 py-0.5 rounded uppercase font-bold">{job.jobType}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Pane: Candidate Selection */}
        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {selectedJob ? (
            <>
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    Sharing: {selectedJob.title}
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">{selectedJob.employer.companyName}</p>
                </div>
                <button 
                  onClick={handleShare}
                  disabled={loading || selectedCandidates.length === 0}
                  className="bg-blue-600 text-white hover:bg-blue-700 px-6 py-2.5 rounded-xl font-bold transition flex items-center gap-2 disabled:opacity-50"
                >
                  <Send size={18} /> Share with {selectedCandidates.length} Candidates
                </button>
              </div>

              <div className="p-4 border-b border-slate-100 bg-white">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Filter candidates by name, headline, or skills..." 
                    value={candidateSearchTerm}
                    onChange={(e) => setCandidateSearchTerm(e.target.value)}
                    className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {filteredCandidates.length === 0 ? (
                    <p className="col-span-2 text-center text-slate-500 py-10">No candidates available.</p>
                  ) : (
                    filteredCandidates.map(candidate => {
                      // Check if already shared
                      const isShared = candidate.jobShares?.some((s: any) => s.portalJobId === selectedJob.id);
                      const isSelected = selectedCandidates.includes(candidate.id);
                      
                      return (
                        <div 
                          key={candidate.id} 
                          onClick={() => !isShared && toggleCandidate(candidate.id)}
                          className={`border rounded-xl p-4 transition ${isShared ? 'bg-slate-100 border-slate-200 opacity-70 cursor-not-allowed' : isSelected ? 'bg-blue-50 border-blue-400 cursor-pointer shadow-sm' : 'bg-white border-slate-200 cursor-pointer hover:border-blue-300'}`}
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                              <UserCircle size={20} className="text-slate-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start">
                                <h4 className="font-bold text-slate-800 truncate">{candidate.name}</h4>
                                {isShared ? (
                                  <span className="text-[10px] font-bold uppercase bg-slate-200 text-slate-600 px-2 py-0.5 rounded">Shared</span>
                                ) : (
                                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isSelected ? 'bg-blue-600 border-blue-600' : 'border-slate-300'}`}>
                                    {isSelected && <CheckCircle2 size={14} className="text-white" />}
                                  </div>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 truncate mt-1">{candidate.headline || "No headline"}</p>
                              <p className="text-[10px] text-slate-400 truncate mt-1">Skills: {candidate.skills}</p>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <Share2 size={48} className="mb-4 text-slate-200" />
              <p>Select a job from the left to start sharing</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
