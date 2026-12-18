'use client';

import React, { useState, useEffect } from 'react';
import { Users, Clock, CalendarX2, Briefcase, Activity, ArrowRight } from 'lucide-react';
import Link from 'next/link';

type DashboardData = {
  metrics: {
    totalEmployees: number;
    pendingLeaves: number;
    todaysAttendance: number;
    openJobs: number;
  };
  recentActivity: any[];
};

export default function HRDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/hr/dashboard')
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex h-64 items-center justify-center">Loading Dashboard...</div>;
  if (!data) return <div className="flex h-64 items-center justify-center">Failed to load data.</div>;

  return (
    <div className="space-y-6">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Employees</p>
            <h3 className="text-2xl font-bold text-slate-900">{data.metrics.totalEmployees}</h3>
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Today's Attendance</p>
            <h3 className="text-2xl font-bold text-slate-900">{data.metrics.todaysAttendance}</h3>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <CalendarX2 size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Pending Leaves</p>
            <h3 className="text-2xl font-bold text-slate-900">{data.metrics.pendingLeaves}</h3>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Briefcase size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Open Recruitments</p>
            <h3 className="text-2xl font-bold text-slate-900">{data.metrics.openJobs}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Quick Actions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Quick Navigation</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link href="/crm/hr/employee-database" className="flex items-center justify-between p-4 rounded-lg border border-gray-100 bg-gray-50 hover:bg-blue-50 hover:border-blue-100 transition-colors group">
                <div className="flex items-center gap-3">
                  <Users className="text-blue-500" size={20} />
                  <span className="font-medium text-slate-700 group-hover:text-blue-700">Employee Database</span>
                </div>
                <ArrowRight size={16} className="text-slate-400 group-hover:text-blue-600" />
              </Link>
              <Link href="/crm/hr/onboarding" className="flex items-center justify-between p-4 rounded-lg border border-gray-100 bg-gray-50 hover:bg-blue-50 hover:border-blue-100 transition-colors group">
                <div className="flex items-center gap-3">
                  <Activity className="text-blue-500" size={20} />
                  <span className="font-medium text-slate-700 group-hover:text-blue-700">Onboarding Checklists</span>
                </div>
                <ArrowRight size={16} className="text-slate-400 group-hover:text-blue-600" />
              </Link>
              <Link href="/crm/hr/attendance-leave" className="flex items-center justify-between p-4 rounded-lg border border-gray-100 bg-gray-50 hover:bg-blue-50 hover:border-blue-100 transition-colors group">
                <div className="flex items-center gap-3">
                  <CalendarX2 className="text-blue-500" size={20} />
                  <span className="font-medium text-slate-700 group-hover:text-blue-700">Approve Leaves</span>
                </div>
                <ArrowRight size={16} className="text-slate-400 group-hover:text-blue-600" />
              </Link>
              <Link href="/crm/hr/recruitment-overview" className="flex items-center justify-between p-4 rounded-lg border border-gray-100 bg-gray-50 hover:bg-blue-50 hover:border-blue-100 transition-colors group">
                <div className="flex items-center gap-3">
                  <Briefcase className="text-blue-500" size={20} />
                  <span className="font-medium text-slate-700 group-hover:text-blue-700">Hiring Pipeline</span>
                </div>
                <ArrowRight size={16} className="text-slate-400 group-hover:text-blue-600" />
              </Link>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-[400px] flex flex-col">
          <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0">
            <h3 className="font-semibold text-slate-800">Recent HR Activity</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No recent activity found.</p>
            ) : (
              data.recentActivity.map((log: any) => (
                <div key={log.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Activity size={14} className="text-slate-500" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-800">
                      <span className="font-medium">{log.userName}</span> {log.details}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {new Date(log.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
