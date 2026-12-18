'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { Users, UserCheck, Briefcase, Clock, CheckCircle2, TrendingUp, AlertCircle, RefreshCw, LogIn } from 'lucide-react';

export default function OperationsDashboardPage() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/support-metrics`);
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      } else {
        toast.error('Failed to load operations metrics');
      }
    } catch {
      toast.error('Error fetching metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const totalFresh = metrics.reduce((acc, m) => acc + (m.fresh || 0), 0);
  const totalPending = metrics.reduce((acc, m) => acc + (m.pending || 0), 0);
  const totalCompletedToday = metrics.reduce((acc, m) => acc + (m.completedToday || 0), 0);
  
  // An employee is considered "active/logged in" today if they have completed at least one call, 
  // or they just have metrics assigned to them. 
  // Note: For a strict login check, we would check the Attendance/LoginLogs table, 
  // but showing active taskers is usually what HR wants.
  const activeMembers = metrics.filter(m => m.completedToday > 0 || m.fresh > 0).length;

  if (loading) return <div className="p-10 flex justify-center"><div className="spinner" style={{width: 40, height: 40}} /></div>;

  return (
    <div className="pb-10">
      <div className="animate-fade-in mb-8 flex flex-col md:flex-row justify-between md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-[var(--foreground)]">
            <TrendingUp size={24} className="text-[#2563EB]" />
            Operations Dashboard
          </h1>
          <p className="text-[var(--muted-foreground)]">Monitor your Operations team's daily activity and performance</p>
        </div>
        <button 
          onClick={fetchMetrics} 
          className="btn btn-secondary btn-sm flex items-center gap-2 bg-white shadow-sm"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh Data
        </button>
      </div>

      {/* Overall Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 animate-fade-in-up">
        <div className="card p-6 border border-[var(--border)] bg-gradient-to-br from-blue-50 to-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Users size={20} /></div>
            <h3 className="font-bold text-slate-700">Ops Team</h3>
          </div>
          <div className="text-3xl font-black text-slate-800">{metrics.length}</div>
          <p className="text-xs text-slate-500 mt-1">{activeMembers} active today</p>
        </div>

        <div className="card p-6 border border-[var(--border)] bg-gradient-to-br from-indigo-50 to-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><Briefcase size={20} /></div>
            <h3 className="font-bold text-slate-700">Total Fresh Today</h3>
          </div>
          <div className="text-3xl font-black text-indigo-700">{totalFresh}</div>
          <p className="text-xs text-indigo-500/70 mt-1">Assigned & waiting for action</p>
        </div>

        <div className="card p-6 border border-[var(--border)] bg-gradient-to-br from-amber-50 to-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-100 text-amber-600 rounded-lg"><Clock size={20} /></div>
            <h3 className="font-bold text-slate-700">Total Pending</h3>
          </div>
          <div className="text-3xl font-black text-amber-600">{totalPending}</div>
          <p className="text-xs text-amber-500/70 mt-1">Needs follow up across all days</p>
        </div>

        <div className="card p-6 border border-[var(--border)] bg-gradient-to-br from-emerald-50 to-white">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><CheckCircle2 size={20} /></div>
            <h3 className="font-bold text-slate-700">Completed Today</h3>
          </div>
          <div className="text-3xl font-black text-emerald-600">{totalCompletedToday}</div>
          <p className="text-xs text-emerald-500/70 mt-1">Total successful calls today</p>
        </div>
      </div>

      <h2 className="text-lg font-bold mb-4 text-slate-800">Team Performance</h2>
      
      {/* Team Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
        {metrics.map((member) => (
          <div key={member.id} className="card p-5 border border-slate-200 hover:border-indigo-200 transition-colors bg-white relative overflow-hidden group">
            {/* Active Indicator removed as requested */}

            <div className="flex items-center gap-4 mb-5">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-black text-lg border-2 border-slate-200 group-hover:border-indigo-500 group-hover:text-indigo-600 transition-colors">
                {member.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-slate-800 leading-tight">{member.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5 capitalize">{member.role.replace('_', ' ')}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 rounded bg-indigo-50/50">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5"><Briefcase size={14} className="text-indigo-400"/> Fresh Today</span>
                <span className="font-black text-indigo-700">{member.fresh || 0}</span>
              </div>
              
              <div className="flex justify-between items-center p-2 rounded bg-amber-50/50">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5"><Clock size={14} className="text-amber-500"/> Pending</span>
                <span className="font-black text-amber-600">{member.pending || 0}</span>
              </div>
              
              <div className="flex justify-between items-center p-2 rounded bg-emerald-50/50">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-500"/> Completed (Today)</span>
                <span className="font-black text-emerald-600">{member.completedToday || 0}</span>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center">
              <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Total All Time</span>
              <span className="text-xs font-bold text-slate-600">{member.completedTotal || 0}</span>
            </div>
          </div>
        ))}

        {metrics.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center p-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <AlertCircle size={40} className="mb-4 opacity-30 text-slate-400" />
            <p className="font-medium">No operations team members found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
