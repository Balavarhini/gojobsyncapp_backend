"use client";
import { useState } from "react";
import { Search, Briefcase, MapPin, UserCircle, Star, Target, CheckCircle2 } from "lucide-react";
import { createPlacement } from "./actions";

export default function CandidateMatchingClient({ jobs, candidates }: { jobs: any[], candidates: any[] }) {
  const [jobSearchTerm, setJobSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const filteredJobs = jobs.filter(j => 
    j.title.toLowerCase().includes(jobSearchTerm.toLowerCase()) ||
    j.employer.companyName.toLowerCase().includes(jobSearchTerm.toLowerCase())
  );

  // Simple heuristic for matching: check if job title words exist in candidate headline or skills
  const getMatchedCandidates = (job: any) => {
    if (!job) return [];
    
    const jobKeywords = job.title.toLowerCase().split(/\s+/);
    
    const matched = candidates.map(c => {
      let score = 0;
      const textToSearch = `${c.headline || ''} ${c.skills || ''}`.toLowerCase();
      
      jobKeywords.forEach((kw: string) => {
        if (kw.length > 2 && textToSearch.includes(kw)) {
          score += 1;
        }
      });
      
      // Check if already placed in this job
      const isPlaced = c.portalPlacements?.some((p: any) => p.portalJobId === job.id);
      
      return { ...c, matchScore: score, isPlaced };
    });

    // Sort by score (descending) and only show candidates with at least some relevance, or just sort all
    return matched.sort((a, b) => b.matchScore - a.matchScore);
  };

  const handlePlaceCandidate = async (candidateId: string, jobId: string) => {
    if (!confirm("Are you sure you want to officially place this candidate into this job?")) return;
    setLoading(candidateId);
    await createPlacement(candidateId, jobId);
    
    // In a real app we'd trigger a router.refresh() or rely on revalidatePath, 
    // but for UI responsiveness we can just let Server Actions revalidate the page.
    setLoading(null);
    window.location.reload(); // Simple refresh to catch updated placement array
  };

  const matchedCandidates = getMatchedCandidates(selectedJob);

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Target className="text-indigo-600" /> Candidate Matching
          </h1>
          <p className="text-gray-500 mt-1">Intelligently match and place candidates into open jobs.</p>
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        {/* Left Pane: Job Selection */}
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700 flex flex-col gap-3">
            <span>Select Job Requirement</span>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input 
                type="text" 
                placeholder="Search active jobs..." 
                value={jobSearchTerm}
                onChange={(e) => setJobSearchTerm(e.target.value)}
                className="pl-8 pr-4 py-1.5 w-full border border-slate-200 rounded text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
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
                  onClick={() => setSelectedJob(job)}
                  className={`w-full text-left p-4 rounded-xl border transition ${selectedJob?.id === job.id ? 'border-indigo-300 bg-indigo-50' : 'border-transparent hover:bg-slate-50'}`}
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

        {/* Right Pane: Candidate Matches */}
        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {selectedJob ? (
            <>
              <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Matches for: {selectedJob.title}</h2>
                    <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
                      <Briefcase size={14} /> {selectedJob.employer.companyName}
                      <span className="text-slate-300">|</span>
                      <MapPin size={14} /> {selectedJob.location}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                  <Star size={16} className="text-amber-500" /> Recommended Candidates
                </h3>
                
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {matchedCandidates.length === 0 ? (
                    <p className="col-span-2 text-center text-slate-500 py-10">No candidates available.</p>
                  ) : (
                    matchedCandidates.map(candidate => (
                      <div key={candidate.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                            <UserCircle size={24} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-slate-800 truncate">{candidate.name}</h4>
                            <p className="text-xs text-slate-500 truncate mb-2">{candidate.headline || "No headline provided"}</p>
                            
                            <div className="flex items-center gap-2 mb-4">
                              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                candidate.matchScore > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                              }`}>
                                Match Score: {candidate.matchScore}
                              </span>
                            </div>
                            
                            {candidate.isPlaced ? (
                              <button disabled className="w-full bg-emerald-50 text-emerald-600 border border-emerald-200 px-4 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2">
                                <CheckCircle2 size={16} /> Placed
                              </button>
                            ) : (
                              <button 
                                onClick={() => handlePlaceCandidate(candidate.id, selectedJob.id)}
                                disabled={loading === candidate.id}
                                className="w-full bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-lg text-sm font-bold transition flex items-center justify-center gap-2 disabled:opacity-50"
                              >
                                <Target size={16} /> Place Candidate
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <Target size={48} className="mb-4 text-slate-200" />
              <p>Select a job from the left to find candidate matches</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
