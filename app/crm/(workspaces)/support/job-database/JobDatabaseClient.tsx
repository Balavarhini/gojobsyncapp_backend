"use client";
import { useState } from "react";
import { Search, Briefcase, MapPin, Building2, CheckCircle2, ChevronRight, Clock, FileText } from "lucide-react";

export default function JobDatabaseClient({ jobs }: { jobs: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedJob, setSelectedJob] = useState<any | null>(null);

  const filteredJobs = jobs.filter(j => 
    j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    j.employer.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    j.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Briefcase className="text-indigo-600" /> Job Database
          </h1>
          <p className="text-gray-500 mt-1">Browse all verified job postings on the portal.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search jobs, companies, or locations..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>

      <div className="flex flex-1 gap-6 min-h-0">
        <div className="w-full md:w-1/3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 font-bold text-slate-700 flex justify-between items-center">
            <span>Verified Jobs</span>
            <span className="bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full text-xs">{filteredJobs.length}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {filteredJobs.length === 0 ? (
              <p className="text-center text-slate-500 text-sm mt-10">No jobs found.</p>
            ) : (
              filteredJobs.map(job => (
                <button
                  key={job.id}
                  onClick={() => setSelectedJob(job)}
                  className={`w-full text-left p-4 rounded-xl border transition ${selectedJob?.id === job.id ? 'border-indigo-300 bg-indigo-50' : 'border-transparent hover:bg-slate-50'}`}
                >
                  <h3 className="font-bold text-slate-800 text-sm truncate">{job.title}</h3>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500">
                    <Building2 size={12} className="text-slate-400" />
                    <span className="truncate">{job.employer.companyName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500">
                    <MapPin size={12} className="text-slate-400" />
                    <span className="truncate">{job.location}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="hidden md:flex flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex-col overflow-hidden">
          {selectedJob ? (
            <div className="flex-1 overflow-y-auto">
              <div className="p-8 border-b border-slate-100 bg-gradient-to-br from-indigo-50 to-white">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 size={12} /> Verified
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                    {selectedJob.jobType}
                  </span>
                </div>
                <h2 className="text-3xl font-extrabold text-slate-900 mb-2">{selectedJob.title}</h2>
                <div className="flex items-center gap-6 text-sm text-slate-600">
                  <span className="flex items-center gap-2"><Building2 size={16} className="text-indigo-500" /> {selectedJob.employer.companyName}</span>
                  <span className="flex items-center gap-2"><MapPin size={16} className="text-indigo-500" /> {selectedJob.location}</span>
                  {selectedJob.salary && (
                    <span className="flex items-center gap-2"><span className="font-bold text-indigo-500">₹</span> {selectedJob.salary}</span>
                  )}
                </div>
              </div>
              
              <div className="p-8 space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <FileText size={18} className="text-indigo-500" /> Job Details
                  </h3>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                    This job is currently active on the portal. Placements for this role are managed via the Candidate Matching tool.
                    <br/><br/>
                    <strong>Posted On:</strong> {new Date(selectedJob.createdAt).toLocaleDateString()}
                    <br/>
                    <strong>Status:</strong> {selectedJob.status}
                  </div>
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <Building2 size={18} className="text-indigo-500" /> Employer Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 border border-slate-100 rounded-xl bg-white">
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Company</p>
                      <p className="text-sm font-bold text-slate-800">{selectedJob.employer.companyName}</p>
                    </div>
                    <div className="p-4 border border-slate-100 rounded-xl bg-white">
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Contact Email</p>
                      <p className="text-sm font-bold text-slate-800">{selectedJob.employer.email}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <Briefcase size={48} className="mb-4 text-slate-200" />
              <p>Select a job to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
