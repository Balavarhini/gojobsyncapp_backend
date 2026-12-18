"use client";
import { BarChart3, Users, Building2, Briefcase, TrendingUp, ShieldCheck } from "lucide-react";

export default function ReportsClient({ stats }: { stats: any }) {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Portal Reports</h1>
        <p className="text-gray-500">Analytics and metrics for employers and job postings.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-blue-300 transition-colors">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out z-0"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4">
              <Building2 size={24} />
            </div>
            <h3 className="text-slate-500 text-sm font-medium">Total Employers</h3>
            <p className="text-3xl font-black text-slate-800 mt-1">{stats.totalEmployers}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-emerald-300 transition-colors">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out z-0"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-4">
              <ShieldCheck size={24} />
            </div>
            <h3 className="text-slate-500 text-sm font-medium">Verified Employers</h3>
            <p className="text-3xl font-black text-slate-800 mt-1">{stats.verifiedEmployers}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-indigo-300 transition-colors">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out z-0"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
              <Briefcase size={24} />
            </div>
            <h3 className="text-slate-500 text-sm font-medium">Total Jobs Posted</h3>
            <p className="text-3xl font-black text-slate-800 mt-1">{stats.totalJobs}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-amber-300 transition-colors">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-amber-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out z-0"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center mb-4">
              <TrendingUp size={24} />
            </div>
            <h3 className="text-slate-500 text-sm font-medium">Active Jobs</h3>
            <p className="text-3xl font-black text-slate-800 mt-1">{stats.activeJobs}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
            <Building2 className="text-slate-400" />
            <h3 className="text-lg font-bold text-slate-800">Recent Employers</h3>
          </div>
          <div className="space-y-4">
            {stats.recentEmployers.map((emp: any) => (
              <div key={emp.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition">
                <div>
                  <p className="font-semibold text-slate-800">{emp.companyName}</p>
                  <p className="text-sm text-slate-500">{emp.name} • {emp.email}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${emp.verificationStatus === 'Verified' ? 'bg-emerald-100 text-emerald-700' : emp.verificationStatus === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                  {emp.verificationStatus}
                </span>
              </div>
            ))}
            {stats.recentEmployers.length === 0 && (
              <p className="text-center text-slate-500 py-4">No employers registered yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
            <Briefcase className="text-slate-400" />
            <h3 className="text-lg font-bold text-slate-800">Recent Job Postings</h3>
          </div>
          <div className="space-y-4">
            {stats.recentJobs.map((job: any) => (
              <div key={job.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition">
                <div>
                  <p className="font-semibold text-slate-800">{job.title}</p>
                  <p className="text-sm text-slate-500">{job.employer.companyName} • {job.location}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${job.status === 'Active' ? 'bg-blue-100 text-blue-700' : job.status === 'Closed' ? 'bg-slate-100 text-slate-600' : 'bg-slate-100 text-slate-600'}`}>
                  {job.status}
                </span>
              </div>
            ))}
            {stats.recentJobs.length === 0 && (
              <p className="text-center text-slate-500 py-4">No jobs posted yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
