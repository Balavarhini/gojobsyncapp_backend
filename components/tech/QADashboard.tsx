'use client';

import React, { useState, useEffect } from 'react';
import { Activity, Bug, CheckSquare, Tag, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export default function QADashboard() {
  const [metrics, setMetrics] = useState({
    totalBugs: 0,
    openBugs: 0,
    totalTestCases: 0,
    passedTestCases: 0,
    activeReleases: 0
  });

  useEffect(() => {
    // We would fetch actual metrics from an API here.
    // For now, we will just fetch the counts by calling the APIs we created.
    const fetchMetrics = async () => {
      try {
        const [bugsRes, testsRes, releasesRes] = await Promise.all([
          fetch('/api/tech/bugs'),
          fetch('/api/tech/test-cases'),
          fetch('/api/tech/releases')
        ]);
        
        const bugs = await bugsRes.json();
        const tests = await testsRes.json();
        const releases = await releasesRes.json();

        setMetrics({
          totalBugs: bugs.length || 0,
          openBugs: bugs.filter((b: any) => b.status === 'open' || b.status === 'in_progress').length || 0,
          totalTestCases: tests.length || 0,
          passedTestCases: tests.filter((t: any) => t.status === 'passed').length || 0,
          activeReleases: releases.filter((r: any) => r.status === 'in_progress' || r.status === 'planned').length || 0
        });
      } catch (error) {
        console.error('Failed to load metrics', error);
      }
    };
    fetchMetrics();
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Total Bugs</p>
            <h3 className="text-3xl font-bold text-slate-800">{metrics.totalBugs}</h3>
          </div>
          <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center text-red-500">
            <Bug size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Open Issues</p>
            <h3 className="text-3xl font-bold text-slate-800">{metrics.openBugs}</h3>
          </div>
          <div className="h-12 w-12 rounded-full bg-orange-50 flex items-center justify-center text-orange-500">
            <AlertTriangle size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Test Cases</p>
            <h3 className="text-3xl font-bold text-slate-800">{metrics.totalTestCases}</h3>
          </div>
          <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-500">
            <CheckSquare size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Active Releases</p>
            <h3 className="text-3xl font-bold text-slate-800">{metrics.activeReleases}</h3>
          </div>
          <div className="h-12 w-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-500">
            <Tag size={24} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Link href="/crm/tech/test-cases" className="flex flex-col items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200">
              <CheckSquare className="text-blue-500 mb-2" size={28} />
              <span className="font-medium text-slate-700">Write Test Cases</span>
            </Link>
            <Link href="/crm/tech/bug-management" className="flex flex-col items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200">
              <Bug className="text-red-500 mb-2" size={28} />
              <span className="font-medium text-slate-700">Report a Bug</span>
            </Link>
            <Link href="/crm/tech/releases" className="flex flex-col items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200">
              <Tag className="text-purple-500 mb-2" size={28} />
              <span className="font-medium text-slate-700">Manage Releases</span>
            </Link>
            <Link href="/crm/tech/my-workspace" className="flex flex-col items-center justify-center p-6 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200">
              <Activity className="text-green-500 mb-2" size={28} />
              <span className="font-medium text-slate-700">Go to Workspace</span>
            </Link>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800">Quality Overview</h3>
          </div>
          <div className="space-y-4">
             <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-700">Test Pass Rate</span>
                  <span className="text-sm font-bold text-green-600">
                    {metrics.totalTestCases > 0 ? Math.round((metrics.passedTestCases / metrics.totalTestCases) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: `${metrics.totalTestCases > 0 ? (metrics.passedTestCases / metrics.totalTestCases) * 100 : 0}%` }}></div>
                </div>
             </div>
             
             <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-700">Bug Fix Rate (Resolved)</span>
                  <span className="text-sm font-bold text-blue-600">
                    {metrics.totalBugs > 0 ? Math.round(((metrics.totalBugs - metrics.openBugs) / metrics.totalBugs) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${metrics.totalBugs > 0 ? ((metrics.totalBugs - metrics.openBugs) / metrics.totalBugs) * 100 : 0}%` }}></div>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
