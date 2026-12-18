"use client";
import { Users, Building2, CheckCircle2, TrendingUp, Presentation } from "lucide-react";

export default function RecruitmentOverviewClient({ candidates, metrics }: { candidates: any[], metrics: any }) {
  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] overflow-y-auto">
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Presentation className="text-blue-600" /> Recruitment Overview
          </h1>
          <p className="text-gray-500 mt-1">A bird's-eye view of the Talent Acquisition pipeline.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Pipeline</p>
          <h2 className="text-3xl font-extrabold text-slate-800">{metrics.total}</h2>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-amber-400">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Screening Phase</p>
          <h2 className="text-3xl font-extrabold text-amber-600">{metrics.screening}</h2>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-blue-400">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Interview Phase</p>
          <h2 className="text-3xl font-extrabold text-blue-600">{metrics.interviewing}</h2>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-400">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Recent Hires</p>
          <h2 className="text-3xl font-extrabold text-emerald-600">{metrics.hired}</h2>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Users size={18} className="text-blue-500" /> Candidates in Pipeline
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-bold">Candidate Name</th>
                <th className="px-6 py-4 font-bold">Email</th>
                <th className="px-6 py-4 font-bold">Current Stage</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Updated At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {candidates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    No active candidates in the pipeline right now.
                  </td>
                </tr>
              ) : (
                candidates.map(candidate => (
                  <tr key={candidate.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-slate-800">
                      {candidate.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {candidate.email}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-slate-100 text-slate-700">
                        {candidate.stage ? candidate.stage.replace(/_/g, ' ') : 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded ${
                        candidate.status === 'Hired' ? 'bg-emerald-100 text-emerald-700' :
                        candidate.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {candidate.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs font-mono">
                      {new Date(candidate.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
