'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BarChart3, Users, Briefcase, TrendingUp, Shield,
  ArrowRight, CheckCircle2, Clock, Activity, Database,
  Layers, RefreshCw, Award
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function FounderDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/founder-control');
      if (res.ok) {
        const json = await res.json();
        setStats(json);
      }
    } catch {
      toast.error('Failed to load founder metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const counts = stats?.counts;

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-blue-600/20 via-indigo-600/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-[11px] font-extrabold uppercase tracking-wider rounded-full shadow-sm flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" /> Founder & Executive Command
              </span>
              <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                Organization-wide Visibility
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2 tracking-tight">
              Executive Dashboard (All Organization Metrics)
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Consolidated real-time operational telemetry, candidate acquisition, client portfolios, placement volume, and department KPIs across GoJobSync.
            </p>
          </div>

          <button
            onClick={fetchStats}
            disabled={loading}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-colors flex items-center gap-2 shadow-sm self-start md:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            <span>Refresh All Metrics</span>
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Talent Pool</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{counts?.totalCandidates ?? '...'}</h3>
          <p className="text-[11px] text-blue-600 font-semibold mt-1 flex items-center gap-1">
            <Users className="w-3 h-3" /> Jobseekers on platform
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Paid Corporate Clients</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{counts?.totalClients ?? '...'}</h3>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Real Paid Employers (Excel Excluded)
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Job Requirements</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{counts?.totalRequirements ?? '...'}</h3>
          <p className="text-[11px] text-amber-600 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Openings in recruitment
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Confirmed Placements</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{counts?.totalPlacements ?? '...'}</h3>
          <p className="text-[11px] text-indigo-600 font-semibold mt-1 flex items-center gap-1">
            <Award className="w-3 h-3" /> Successfully placed offers
          </p>
        </div>
      </div>

      {/* Quick Launch Cards for Founder Workspace */}
      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">Founder Control Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1 */}
          <Link
            href="/crm/founder/full-system-access"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-blue-400 shadow-2xs hover:shadow-md transition-all group block space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                Full System Access
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Security matrix, user role privilege assignments, auto-logout policies, and real-time audit logs.
              </p>
            </div>
            <div className="text-xs font-bold text-blue-600 flex items-center gap-1 pt-1">
              <span>Open Security Command</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 2 */}
          <Link
            href="/crm/founder/master-data-management"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all group block space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                Master Data Management
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Centralized taxonomy for the 4 office shifts, 15+ job domains, employer pricing packages, and locations.
              </p>
            </div>
            <div className="text-xs font-bold text-emerald-600 flex items-center gap-1 pt-1">
              <span>Manage Catalogs</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Card 3 */}
          <Link
            href="/crm/founder/all-workspaces"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-purple-400 shadow-2xs hover:shadow-md transition-all group block space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">
                All Workspaces
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Unified mission control spanning HR, Recruitment, Sales, Tech, Marketing, Campus, and Support.
              </p>
            </div>
            <div className="text-xs font-bold text-purple-600 flex items-center gap-1 pt-1">
              <span>View All 8 Workspaces</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
