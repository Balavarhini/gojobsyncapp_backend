"use client";

import React, { useEffect, useState } from 'react';
import { Loader2, FolderKanban, Bug, Users, CheckSquare, TrendingUp, AlertCircle, Clock } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import Link from 'next/link';

interface TechData {
  projects: any[];
  tasks: any[];
  bugs: any[];
  users: any[];
}

export default function TechnologyDashboardPage() {
  const [data, setData] = useState<TechData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/crm/tech')
      .then(r => r.json())
      .then(setData)
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400">
      <Loader2 className="animate-spin mr-2 text-blue-500" size={22} /> Loading technology dashboard...
    </div>
  );

  const projects = data?.projects ?? [];
  const tasks = data?.tasks ?? [];
  const bugs = data?.bugs ?? [];
  const users = data?.users ?? [];

  const activeProjects = projects.filter(p => p.status === 'active').length;
  const openBugs = bugs.filter(b => b.status === 'open' || b.status === 'in_progress').length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const totalTasks = tasks.length;

  const projectStatusData = [
    { name: 'Active', value: projects.filter(p => p.status === 'active').length, color: '#3b82f6' },
    { name: 'On Hold', value: projects.filter(p => p.status === 'on_hold').length, color: '#f59e0b' },
    { name: 'Completed', value: projects.filter(p => p.status === 'completed').length, color: '#10b981' },
  ].filter(d => d.value > 0);

  const bugSeverityData = [
    { name: 'Critical', value: bugs.filter(b => b.severity === 'critical').length, color: '#ef4444' },
    { name: 'High', value: bugs.filter(b => b.severity === 'high').length, color: '#f97316' },
    { name: 'Medium', value: bugs.filter(b => b.severity === 'medium').length, color: '#f59e0b' },
    { name: 'Low', value: bugs.filter(b => b.severity === 'low').length, color: '#94a3b8' },
  ].filter(d => d.value > 0);

  const statCards = [
    { label: 'Active Projects', value: activeProjects, icon: <FolderKanban size={22} />, color: 'text-blue-600', bg: 'bg-blue-50', href: '/crm/tech/active-projects' },
    { label: 'Open Bugs', value: openBugs, icon: <Bug size={22} />, color: 'text-red-600', bg: 'bg-red-50', href: '/crm/tech/development-progress' },
    { label: 'Tasks Done', value: `${completedTasks}/${totalTasks}`, icon: <CheckSquare size={22} />, color: 'text-emerald-600', bg: 'bg-emerald-50', href: '/crm/tech/development-progress' },
    { label: 'Team Members', value: users.length, icon: <Users size={22} />, color: 'text-violet-600', bg: 'bg-violet-50', href: '/crm/tech/team-workload' },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar bg-slate-50/50">
      <div className="p-4 md:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Technology Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">Overview of all active projects, development progress, and team performance.</p>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {statCards.map(stat => (
            <Link key={stat.label} href={stat.href} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-xs font-medium text-slate-500 mt-0.5">{stat.label}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <FolderKanban size={18} className="text-blue-500" /> Project Status Breakdown
            </h3>
            {projectStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={projectStatusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={4}>
                    {projectStatusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-slate-400 text-sm">
                No project data yet. <Link href="/crm/tech/active-projects" className="ml-1 text-blue-500 hover:underline">Create one →</Link>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Bug size={18} className="text-red-500" /> Bug Severity Breakdown
            </h3>
            {bugSeverityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={bugSeverityData} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={4}>
                    {bugSeverityData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgb(0 0 0 / 0.1)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-slate-400 text-sm">
                No bugs logged yet. All clear! 🎉
              </div>
            )}
          </div>
        </div>

        {/* Recent Projects */}
        <div className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-blue-500" /> Recent Projects
          </h3>
          {projects.length === 0 ? (
            <p className="text-slate-400 text-sm text-center py-8">No projects found. <Link href="/crm/tech/active-projects" className="text-blue-500 hover:underline">Create a project →</Link></p>
          ) : (
            <div className="space-y-3">
              {projects.slice(0, 5).map((p: any) => (
                <div key={p.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{p.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><CheckSquare size={11} /> {p.tasks?.filter((t: any) => t.status === 'done').length}/{p.tasks?.length} tasks</span>
                      <span className="flex items-center gap-1"><Bug size={11} /> {p.bugs?.length} bugs</span>
                    </div>
                  </div>
                  <div className="w-24">
                    <div className="flex justify-between text-xs text-slate-500 mb-1">
                      <span>Progress</span><span>{p.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${p.progress}%` }} />
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase shrink-0 ${p.status === 'active' ? 'bg-blue-100 text-blue-700' : p.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
