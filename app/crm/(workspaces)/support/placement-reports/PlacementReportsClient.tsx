"use client";
import { BarChart, Users, Target, CheckCircle2, Building2 } from "lucide-react";

export default function PlacementReportsClient({ metrics, recentPlacements }: { metrics: any, recentPlacements: any[] }) {
  const {
    totalPlacements,
    totalJobs,
    totalCandidates
  } = metrics;

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] overflow-y-auto">
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart className="text-emerald-600" /> Placement Reports
          </h1>
          <p className="text-gray-500 mt-1">Analytics and success metrics for the Job Providing Team.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
            <Target size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Total Placements</p>
            <h2 className="text-4xl font-extrabold text-slate-800">{totalPlacements}</h2>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
            <Building2 size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Active Verified Jobs</p>
            <h2 className="text-4xl font-extrabold text-slate-800">{totalJobs}</h2>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
            <Users size={28} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Total Candidates</p>
            <h2 className="text-4xl font-extrabold text-slate-800">{totalCandidates}</h2>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-500" /> Recent Successful Placements
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-bold">Candidate</th>
                <th className="px-6 py-4 font-bold">Job Role</th>
                <th className="px-6 py-4 font-bold">Company</th>
                <th className="px-6 py-4 font-bold">Placed On</th>
                <th className="px-6 py-4 font-bold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentPlacements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    No placements recorded yet. Head over to Candidate Matching to place your first candidate!
                  </td>
                </tr>
              ) : (
                recentPlacements.map(placement => (
                  <tr key={placement.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4 font-bold text-slate-800">
                      {placement.candidateAccount.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {placement.portalJob.title}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-500">
                        <Building2 size={14} /> {placement.portalJob.employer.companyName}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(placement.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-emerald-100 text-emerald-700">
                        {placement.status}
                      </span>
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
