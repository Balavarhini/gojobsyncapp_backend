'use client';

import React, { useState, useEffect } from 'react';
import { Users, Briefcase, CalendarCheck, Award, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function TADashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/recruitment/dashboard')
      .then(res => res.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading metrics...</div>;
  if (!data) return <div className="p-8 text-center text-red-500">Failed to load data.</div>;

  return (
    <div className="space-y-6">
      
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <Users size={20} className="text-blue-500" />
            <h3 className="font-semibold text-slate-700">Total Candidates</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">{data.totalCandidates}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <Briefcase size={20} className="text-purple-500" />
            <h3 className="font-semibold text-slate-700">Open Jobs</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">{data.openRequirements}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <CalendarCheck size={20} className="text-amber-500" />
            <h3 className="font-semibold text-slate-700">Active Interviews</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">{data.activeInterviews}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <Award size={20} className="text-emerald-500" />
            <h3 className="font-semibold text-slate-700">Recent Placements</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">{data.recentPlacements.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recent Placements List */}
        <div className="md:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
            <h2 className="font-semibold text-gray-800">Recent Placements</h2>
          </div>
          <div className="flex-1 overflow-auto p-0">
            {data.recentPlacements.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">No recent placements found.</div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {data.recentPlacements.map((placement: any) => (
                  <li key={placement.id} className="p-4 hover:bg-slate-50 transition-colors flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-slate-800">{placement.candidate.name}</p>
                      <p className="text-sm text-slate-500">{placement.position} @ {placement.client.companyName}</p>
                    </div>
                    <div className="text-right">
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold uppercase">{placement.status.replace('_', ' ')}</span>
                      <p className="text-xs text-slate-400 mt-1">Joining: {new Date(placement.joiningDate).toLocaleDateString()}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Top Clients Box */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[400px]">
          <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0">
            <h2 className="font-semibold text-gray-800">Hiring Clients</h2>
          </div>
          <div className="flex-1 overflow-auto p-4">
            {data.activeClients.length === 0 ? (
              <div className="text-center text-slate-500 text-sm mt-8">No active clients.</div>
            ) : (
              <div className="space-y-4">
                {data.activeClients.map((client: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                    <span className="font-medium text-slate-700">{client.clientName}</span>
                    <span className="bg-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded text-sm">{client.openJobs} jobs</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="p-4 border-t border-gray-100 shrink-0">
            <Link href="/crm/recruiter" className="flex items-center justify-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700">
              View All Pipeline <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
