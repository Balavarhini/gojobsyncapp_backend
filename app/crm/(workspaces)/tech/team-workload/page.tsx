"use client";

import React, { useEffect, useState } from 'react';
import { Loader2, Users, CheckSquare, Bug, Activity, Star } from 'lucide-react';
import toast from 'react-hot-toast';

interface TeamMember {
  id: string;
  name: string;
  designation: string | null;
  isActive: boolean;
}

interface Task { assigneeId: string | null; status: string; }
interface BugItem { assigneeId: string | null; status: string; }

export default function TeamWorkloadPage() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [bugs, setBugs] = useState<BugItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/crm/tech')
      .then(r => r.json())
      .then(data => {
        setTeam(data.users);
        setTasks(data.tasks);
        setBugs(data.bugs);
      })
      .catch(() => toast.error('Failed to load team data'))
      .finally(() => setLoading(false));
  }, []);

  const getWorkload = (memberId: string) => {
    const memberTasks = tasks.filter(t => t.assigneeId === memberId);
    const memberBugs = bugs.filter(b => b.assigneeId === memberId);
    const activeTasks = memberTasks.filter(t => t.status !== 'done').length;
    const openBugs = memberBugs.filter(b => b.status !== 'resolved' && b.status !== 'closed').length;
    const completedTasks = memberTasks.filter(t => t.status === 'done').length;
    const total = activeTasks + openBugs;
    return { activeTasks, openBugs, completedTasks, total };
  };

  const getWorkloadLevel = (total: number) => {
    if (total === 0) return { label: 'Free', color: 'text-slate-400', bg: 'bg-slate-50', bar: 'bg-slate-200', pct: 5 };
    if (total <= 2) return { label: 'Light', color: 'text-emerald-600', bg: 'bg-emerald-50', bar: 'bg-emerald-500', pct: 25 };
    if (total <= 5) return { label: 'Normal', color: 'text-blue-600', bg: 'bg-blue-50', bar: 'bg-blue-500', pct: 60 };
    if (total <= 8) return { label: 'Heavy', color: 'text-amber-600', bg: 'bg-amber-50', bar: 'bg-amber-500', pct: 85 };
    return { label: 'Overloaded', color: 'text-red-600', bg: 'bg-red-50', bar: 'bg-red-500', pct: 100 };
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400">
      <Loader2 className="animate-spin mr-2 text-blue-500" size={22} /> Loading team workload...
    </div>
  );

  const unassignedTasks = tasks.filter(t => !t.assigneeId && t.status !== 'done').length;
  const unassignedBugs = bugs.filter(b => !b.assigneeId && b.status !== 'resolved').length;

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Team Workload</h1>
        <p className="text-sm text-slate-500 mt-1">Monitor individual workloads and task distribution across the tech team.</p>

        {/* Alerts */}
        {(unassignedTasks > 0 || unassignedBugs > 0) && (
          <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3">
            <Activity size={18} className="text-amber-500 shrink-0" />
            <p className="text-sm text-amber-800 font-medium">
              {unassignedTasks > 0 && `${unassignedTasks} unassigned task${unassignedTasks > 1 ? 's' : ''}`}
              {unassignedTasks > 0 && unassignedBugs > 0 && ' and '}
              {unassignedBugs > 0 && `${unassignedBugs} unassigned bug${unassignedBugs > 1 ? 's' : ''}`}
              {' need to be assigned.'}
            </p>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 pb-6">
        {team.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <Users size={44} className="text-slate-200 mb-3" />
            <p className="font-medium">No tech team members found</p>
            <p className="text-sm text-slate-400 mt-1">Add users with tech roles in the Super Admin panel.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {team.map(member => {
              const wl = getWorkload(member.id);
              const level = getWorkloadLevel(wl.total);
              return (
                <div key={member.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-900 truncate">{member.name}</p>
                      <p className="text-xs text-slate-500 truncate">{member.designation || 'Tech Team'}</p>
                    </div>
                    <span className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg ${level.bg} ${level.color}`}>
                      <Star size={10} /> {level.label}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { label: 'Active Tasks', value: wl.activeTasks, color: 'text-blue-600' },
                      { label: 'Open Bugs', value: wl.openBugs, color: 'text-red-500' },
                      { label: 'Completed', value: wl.completedTasks, color: 'text-emerald-600' },
                    ].map(stat => (
                      <div key={stat.label} className="bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
                        <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Workload Bar */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                      <span>Workload</span>
                      <span className={level.color}>{level.label}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${level.bar}`} style={{ width: `${level.pct}%` }} />
                    </div>
                  </div>

                  {/* Status badge */}
                  <div className="mt-3 flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${member.isActive ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    <span className="text-xs text-slate-500">{member.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
