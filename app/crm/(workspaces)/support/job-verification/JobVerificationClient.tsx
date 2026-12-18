"use client";
import { useState } from "react";
import { Search, Briefcase, MapPin, DollarSign, Building2, CheckCircle2, XCircle } from "lucide-react";
import { verifyJob } from "./actions";

export default function JobVerificationClient({ jobs }: { jobs: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = 
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      job.employer.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || job.verificationStatus.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleVerify = async (id: string, status: "Verified" | "Rejected" | "Pending") => {
    setLoading(id);
    await verifyJob(id, status);
    setLoading(null);
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Job Verification</h1>
          <p className="text-gray-500">Review newly posted jobs before they go live on the portal.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search jobs or employers..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
            />
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredJobs.map((job) => {
          const isPending = job.verificationStatus === "Pending";
          const isVerified = job.verificationStatus === "Verified";
          const isRejected = job.verificationStatus === "Rejected";

          return (
            <div key={job.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 flex-1">
                <div className="flex justify-between items-start mb-3">
                  <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${isPending ? 'bg-amber-100 text-amber-700' : isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {job.verificationStatus}
                  </div>
                  <span className="text-xs text-slate-400">{new Date(job.createdAt).toLocaleDateString()}</span>
                </div>
                
                <h3 className="font-bold text-slate-800 text-lg mb-1 leading-tight">{job.title}</h3>
                
                <div className="flex items-center gap-2 text-sm text-slate-600 mb-4 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <Building2 size={14} className="text-slate-400 shrink-0" />
                  <span className="font-medium truncate">{job.employer.companyName}</span>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Briefcase size={14} className="text-slate-400 shrink-0" />
                    <span>{job.jobType}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">{job.location}</span>
                  </div>
                  {job.salary && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <DollarSign size={14} className="text-slate-400 shrink-0" />
                      <span>{job.salary}</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-2">
                {isPending && (
                  <>
                    <button 
                      onClick={() => handleVerify(job.id, "Rejected")}
                      disabled={loading === job.id}
                      className="flex-1 py-2 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                    <button 
                      onClick={() => handleVerify(job.id, "Verified")}
                      disabled={loading === job.id}
                      className="flex-1 py-2 bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50 shadow-sm"
                    >
                      <CheckCircle2 size={14} /> Approve
                    </button>
                  </>
                )}
                {!isPending && (
                  <button 
                    onClick={() => handleVerify(job.id, "Pending")}
                    disabled={loading === job.id}
                    className="w-full py-2 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold rounded-lg flex items-center justify-center transition disabled:opacity-50"
                  >
                    Move back to Pending
                  </button>
                )}
              </div>
            </div>
          );
        })}
        
        {filteredJobs.length === 0 && (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-slate-200">
            <Briefcase className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="font-bold text-slate-700 text-lg">No Jobs Found</h3>
            <p className="text-slate-500 mt-1">There are no jobs matching your filter criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
