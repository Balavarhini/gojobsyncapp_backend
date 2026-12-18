'use client';

import React, { useState, useEffect } from 'react';
import { Briefcase, Users, UserCheck, CalendarCheck } from 'lucide-react';
import Link from 'next/link';

type Job = {
  id: string;
  title: string;
  clientName: string;
  applicantCount: number;
  interviewCount: number;
  hiredCount: number;
};

export default function RecruitmentOverview() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/hr/recruitment')
      .then(res => res.json())
      .then(data => {
        setJobs(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <Briefcase size={20} className="text-blue-500" />
            <h3 className="font-semibold text-slate-700">Open Roles</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">{jobs.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <Users size={20} className="text-purple-500" />
            <h3 className="font-semibold text-slate-700">Total Applicants</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {jobs.reduce((sum, job) => sum + job.applicantCount, 0)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <CalendarCheck size={20} className="text-amber-500" />
            <h3 className="font-semibold text-slate-700">Interviews</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {jobs.reduce((sum, job) => sum + job.interviewCount, 0)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center gap-3 mb-2">
            <UserCheck size={20} className="text-emerald-500" />
            <h3 className="font-semibold text-slate-700">Placements</h3>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {jobs.reduce((sum, job) => sum + job.hiredCount, 0)}
          </p>
        </div>
      </div>

      {/* Active Jobs Pipeline */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-[500px] flex flex-col">
        <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0">
          <h2 className="font-semibold text-gray-800">Active Hiring Pipelines</h2>
        </div>
        
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {loading ? (
            <div className="flex justify-center items-center h-full text-slate-500">Loading data...</div>
          ) : jobs.length === 0 ? (
            <div className="flex justify-center items-center h-full text-slate-500">No open requirements found.</div>
          ) : (
            jobs.map(job => (
              <div key={job.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                    <p className="text-sm text-slate-500">{job.clientName}</p>
                  </div>
                  <Link href={`/crm/recruiter`} className="text-sm font-medium text-blue-600 hover:underline">
                    View Details
                  </Link>
                </div>
                
                {/* Pipeline visual */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="bg-slate-50 p-3 rounded-lg border border-gray-100 text-center">
                    <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Sourced</p>
                    <p className="text-xl font-bold text-slate-700">{job.applicantCount}</p>
                  </div>
                  <div className="bg-purple-50 p-3 rounded-lg border border-purple-100 text-center">
                    <p className="text-xs font-semibold text-purple-600 uppercase mb-1">Applied</p>
                    <p className="text-xl font-bold text-purple-700">{job.applicantCount}</p>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-lg border border-amber-100 text-center">
                    <p className="text-xs font-semibold text-amber-600 uppercase mb-1">Interviewing</p>
                    <p className="text-xl font-bold text-amber-700">{job.interviewCount}</p>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100 text-center">
                    <p className="text-xs font-semibold text-emerald-600 uppercase mb-1">Hired</p>
                    <p className="text-xl font-bold text-emerald-700">{job.hiredCount}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
