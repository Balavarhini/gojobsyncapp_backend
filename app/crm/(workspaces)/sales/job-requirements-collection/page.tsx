"use client";

import React, { useEffect, useState } from 'react';
import {
  Search, Loader2, Briefcase, MapPin, Users,
  CheckCircle, Clock, XCircle, PauseCircle, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import { parseLocation } from '@/lib/parseLocation';

interface Requirement {
  id: string;
  title: string;
  location: string;
  positions: number;
  filledPositions: number;
  status: string;
  priority: string;
  createdAt: string;
  client: { companyName: string };
}

export default function JobRequirementsCollectionPage() {
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const url = new URL('/api/crm/requirements', window.location.origin);
        if (search) url.searchParams.set('search', search);
        if (statusFilter) url.searchParams.set('status', statusFilter);
        const res = await fetch(url.toString());
        if (!res.ok) throw new Error('Failed');
        setRequirements(await res.json());
      } catch {
        toast.error('Failed to load job requirements');
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <CheckCircle size={14} className="text-emerald-500" />;
      case 'in_progress': return <Clock size={14} className="text-blue-500" />;
      case 'on_hold': return <PauseCircle size={14} className="text-amber-500" />;
      default: return <XCircle size={14} className="text-slate-400" />;
    }
  };

  const getPriorityColor = (p: string) => {
    const m: Record<string, string> = {
      urgent: 'bg-red-100 text-red-700 border-red-200',
      high: 'bg-orange-100 text-orange-700 border-orange-200',
      medium: 'bg-blue-100 text-blue-700 border-blue-200',
      low: 'bg-slate-100 text-slate-600 border-slate-200',
    };
    return m[p] ?? 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Job Requirements Collection</h1>
        <p className="text-sm text-slate-500 mt-1">
          All active and pending job requirements collected from employer accounts.
        </p>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-3 mt-4 mb-5">
          {[
            { label: 'Total', value: requirements.length, color: 'text-slate-700', bg: 'bg-white' },
            { label: 'Open', value: requirements.filter(r => r.status === 'open').length, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'In Progress', value: requirements.filter(r => r.status === 'in_progress').length, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'On Hold', value: requirements.filter(r => r.status === 'on_hold').length, color: 'text-amber-600', bg: 'bg-amber-50' },
          ].map(s => (
            <div key={s.label} className={`rounded-xl ${s.bg} border border-black/5 p-3`}>
              <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
              <p className={`text-xl font-bold ${s.color} mt-0.5`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search by role or company..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={13} /></button>}
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-blue-500 text-slate-700"
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar px-4 md:px-6 pb-6">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-slate-400">
            <Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading requirements...
          </div>
        ) : requirements.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <Briefcase size={40} className="text-slate-200 mb-3" />
            <p className="font-medium">No job requirements found</p>
          </div>
        ) : (
          <div className="min-w-[700px]">
            <table className="w-full border-collapse">
              <thead>
                <tr className="text-xs text-slate-500 uppercase tracking-wider bg-slate-100/80 rounded-lg">
                  <th className="p-3 text-left font-semibold rounded-l-xl">Role / Company</th>
                  <th className="p-3 text-left font-semibold">Location</th>
                  <th className="p-3 text-left font-semibold">Status</th>
                  <th className="p-3 text-left font-semibold">Priority</th>
                  <th className="p-3 text-left font-semibold rounded-r-xl">Filled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requirements.map(req => (
                  <tr key={req.id} className="bg-white hover:bg-slate-50 transition-colors group">
                    <td className="p-4">
                      <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">{req.title}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <div className="w-4 h-4 rounded bg-blue-100 text-blue-700 flex items-center justify-center text-[9px] font-bold">
                          {req.client?.companyName?.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs text-slate-500">{req.client?.companyName}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="flex items-center gap-1 text-sm text-slate-600">
                        <MapPin size={13} className="text-slate-400 shrink-0" />
                        {parseLocation(req.location) || req.location}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="flex items-center gap-1.5 text-sm text-slate-700 font-medium">
                        {getStatusIcon(req.status)}
                        {req.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`text-[10px] font-bold px-2 py-1 rounded border uppercase ${getPriorityColor(req.priority)}`}>
                        {req.priority}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${Math.min(100, (req.filledPositions / req.positions) * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                          {req.filledPositions}/{req.positions}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
