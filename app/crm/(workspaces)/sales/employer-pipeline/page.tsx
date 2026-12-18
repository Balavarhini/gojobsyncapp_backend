"use client";

import React, { useEffect, useState } from 'react';
import {
  Search, Loader2, Building2, ChevronRight,
  TrendingUp, Users, Briefcase, Activity
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Employer {
  id: string;
  companyName: string;
  industry: string;
  status: string;
  healthStatus: string;
  contactPerson: string;
  createdAt: string;
  requirements: { id: string; status: string }[];
}

const PIPELINE_STAGES = [
  { id: 'prospect', label: 'Prospect', color: 'bg-slate-400', bg: 'bg-slate-50', border: 'border-slate-200' },
  { id: 'active', label: 'Active Partner', color: 'bg-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  { id: 'inactive', label: 'Inactive', color: 'bg-red-400', bg: 'bg-red-50', border: 'border-red-200' },
];

const getStageFromStatus = (emp: Employer): string => {
  if (emp.status === 'inactive') return 'inactive';
  if (emp.requirements?.length > 0) return 'active';
  return 'prospect';
};

export default function EmployerPipelinePage() {
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/crm/clients?includeRequirements=true');
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        setEmployers(data);
      } catch {
        toast.error('Failed to load employer pipeline');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = employers.filter(e =>
    !search || e.companyName.toLowerCase().includes(search.toLowerCase())
  );

  const getHealthColor = (h: string) => {
    const m: Record<string, string> = {
      excellent: 'text-emerald-600',
      good: 'text-blue-600',
      needs_attention: 'text-amber-600',
      at_risk: 'text-red-600',
    };
    return m[h] ?? 'text-slate-400';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)] text-slate-400">
        <Loader2 className="animate-spin mr-2 text-blue-500" size={22} />
        Loading employer pipeline...
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employer Pipeline</h1>
        <p className="text-sm text-slate-500 mt-1">
          View employer accounts categorized by their acquisition pipeline stage.
        </p>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4 mt-5 mb-4">
          {PIPELINE_STAGES.map(stage => {
            const count = filtered.filter(e => getStageFromStatus(e) === stage.id).length;
            return (
              <div key={stage.id} className={`rounded-xl border ${stage.border} ${stage.bg} p-4 flex items-center justify-between`}>
                <div>
                  <p className="text-xs font-medium text-slate-500">{stage.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-0.5">{count}</p>
                </div>
                <div className={`w-3 h-3 rounded-full ${stage.color}`} />
              </div>
            );
          })}
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search employers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex-1 overflow-x-auto custom-scrollbar px-4 md:px-6 pb-6">
        <div className="flex gap-6 h-full min-w-max">
          {PIPELINE_STAGES.map(stage => {
            const stageEmployers = filtered.filter(e => getStageFromStatus(e) === stage.id);
            return (
              <div key={stage.id} className={`flex flex-col w-[300px] rounded-2xl border ${stage.border} ${stage.bg} overflow-hidden`}>
                <div className="p-4 border-b border-black/5 bg-white/60 backdrop-blur-sm flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${stage.color}`} />
                    <span className="font-bold text-slate-800 text-sm">{stage.label}</span>
                  </div>
                  <span className="bg-white text-slate-700 text-xs font-bold px-2 py-0.5 rounded-full border border-slate-200">
                    {stageEmployers.length}
                  </span>
                </div>

                <div className="flex-1 p-3 overflow-y-auto custom-scrollbar space-y-3">
                  {stageEmployers.map(emp => (
                    <div key={emp.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0">
                          {emp.companyName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 text-sm truncate">{emp.companyName}</p>
                          <p className="text-xs text-slate-500 truncate">{emp.industry}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <div className="flex items-center gap-1">
                          <Briefcase size={11} />
                          <span>{emp.requirements?.length ?? 0} requirement{(emp.requirements?.length ?? 0) !== 1 ? 's' : ''}</span>
                        </div>
                        <div className={`flex items-center gap-1 font-medium ${getHealthColor(emp.healthStatus)}`}>
                          <Activity size={11} />
                          <span>{emp.healthStatus.replace('_', ' ')}</span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {stageEmployers.length === 0 && (
                    <div className="h-24 border-2 border-dashed border-slate-200/60 rounded-xl flex items-center justify-center text-xs text-slate-400 bg-white/30">
                      No employers in this stage
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
