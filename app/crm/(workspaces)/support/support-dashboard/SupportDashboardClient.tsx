"use client";
import { Users, Briefcase, Building2, AlertCircle, CheckCircle2, Clock } from "lucide-react";

export default function SupportDashboardClient({ metrics, recentCandidates, recentJobs }: any) {
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Support Operations Dashboard</h1>
        <p className="text-gray-500 mt-2">Overview of verification queues, support operations, and pending approvals.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Profiles Metric */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Candidate Profiles</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-3xl font-extrabold text-slate-800">{metrics.totalCandidates}</h2>
              <span className="text-sm font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Clock size={12} /> {metrics.pendingProfiles} Pending
              </span>
            </div>
          </div>
        </div>

        {/* Jobs Metric */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shrink-0">
            <Briefcase size={24} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Job Postings</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-3xl font-extrabold text-slate-800">{metrics.totalJobs}</h2>
              <span className="text-sm font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Clock size={12} /> {metrics.pendingJobs} Pending
              </span>
            </div>
          </div>
        </div>

        {/* Employers Metric */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <Building2 size={24} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Portal Employers</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-3xl font-extrabold text-slate-800">{metrics.totalEmployers}</h2>
              <span className="text-sm font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Clock size={12} /> {metrics.pendingEmployers} Pending
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <AlertCircle size={18} className="text-slate-400" /> Recent Profile Registrations
            </h3>
            <a href="/crm/support/candidate-profile-verification" className="text-sm font-bold text-blue-600 hover:underline">View Queue</a>
          </div>
          <div className="divide-y divide-slate-100">
            {recentCandidates.length === 0 ? (
              <p className="p-6 text-center text-slate-500">No candidates found.</p>
            ) : (
              recentCandidates.map((c: any) => (
                <div key={c.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <Users size={14} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{c.name}</p>
                      <p className="text-xs text-slate-500">{new Date(c.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider ${
                    c.profileVerificationStatus === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    c.profileVerificationStatus === 'Verified' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {c.profileVerificationStatus}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <CheckCircle2 size={18} className="text-slate-400" /> Recent Job Postings
            </h3>
            <a href="/crm/support/job-verification" className="text-sm font-bold text-blue-600 hover:underline">View Queue</a>
          </div>
          <div className="divide-y divide-slate-100">
            {recentJobs.length === 0 ? (
              <p className="p-6 text-center text-slate-500">No jobs found.</p>
            ) : (
              recentJobs.map((j: any) => (
                <div key={j.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <Briefcase size={14} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{j.title}</p>
                      <p className="text-xs text-slate-500">{new Date(j.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider ${
                    j.verificationStatus === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    j.verificationStatus === 'Verified' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {j.verificationStatus}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
