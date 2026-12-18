"use client";
import { Users, CalendarDays, Star, Clock, Briefcase, Activity } from "lucide-react";

export default function HRDashboardClient({ metrics }: { metrics: any }) {
  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] overflow-y-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-3">
          <Activity className="text-blue-600" size={32} /> Human Resources Dashboard
        </h1>
        <p className="text-slate-500 mt-2">Real-time overview of your workforce, attendance, and performance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users size={28} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Employees</p>
            <h2 className="text-3xl font-extrabold text-slate-800">{metrics.totalEmployees}</h2>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CalendarDays size={28} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Present Today</p>
            <h2 className="text-3xl font-extrabold text-slate-800">{metrics.presentToday}</h2>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock size={28} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Pending Leaves</p>
            <h2 className="text-3xl font-extrabold text-slate-800">{metrics.pendingLeaves}</h2>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Star size={28} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Avg KPI Score</p>
            <h2 className="text-3xl font-extrabold text-slate-800">{metrics.avgKpiScore}%</h2>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
            <Briefcase size={20} className="text-slate-500" />
            <h3 className="font-bold text-slate-800 text-lg">Department Breakdown</h3>
          </div>
          <div className="p-6">
            {metrics.departmentCounts.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-4">No department data available.</p>
            ) : (
              <div className="space-y-4">
                {metrics.departmentCounts.map((dept: any) => (
                  <div key={dept.name}>
                    <div className="flex justify-between text-sm font-bold text-slate-700 mb-1">
                      <span>{dept.name || "Unassigned"}</span>
                      <span>{dept.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${(dept.count / metrics.totalEmployees) * 100}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
            <Star size={20} className="text-slate-500" />
            <h3 className="font-bold text-slate-800 text-lg">Recent Performance Reviews</h3>
          </div>
          <div className="p-6">
            {metrics.recentReviews.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-4">No recent reviews conducted.</p>
            ) : (
              <div className="space-y-4">
                {metrics.recentReviews.map((review: any) => (
                  <div key={review.id} className="flex justify-between items-center border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{review.employee.name}</p>
                      <p className="text-xs text-slate-500">Period: {review.reviewPeriod}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-purple-100 text-purple-700 mb-1 inline-block">
                        {review.kpiScore}% KPI
                      </span>
                      <div className="flex text-amber-400 justify-end">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={10} className={i < review.rating ? "fill-current" : "text-slate-200"} />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
