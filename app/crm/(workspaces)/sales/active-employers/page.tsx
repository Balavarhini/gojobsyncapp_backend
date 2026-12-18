"use client";

import React, { useEffect, useState } from 'react';
import {
  Search, Building2, Mail, Phone, Loader2,
  CheckCircle, XCircle, HeartPulse, X, Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Employer {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  industry: string;
  status: string;
  healthStatus: string;
  lastContacted: string | null;
  requirements: { id: string; status: string }[];
}

export default function ActiveEmployersPage() {
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [healthFilter, setHealthFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/crm/clients?includeRequirements=true');
        if (!res.ok) throw new Error('Failed');
        const data = await res.json();
        setEmployers(data.filter((e: Employer) => e.status === 'active'));
      } catch {
        toast.error('Failed to load active employers');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = employers.filter(e => {
    const matchSearch = !search || e.companyName.toLowerCase().includes(search.toLowerCase()) || e.contactPerson.toLowerCase().includes(search.toLowerCase());
    const matchHealth = !healthFilter || e.healthStatus === healthFilter;
    return matchSearch && matchHealth;
  });

  const getHealthStyle = (h: string) => {
    const m: Record<string, { badge: string; dot: string }> = {
      excellent: { badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
      good: { badge: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
      needs_attention: { badge: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
      at_risk: { badge: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
    };
    return m[h] ?? { badge: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' };
  };

  const openReqs = (emp: Employer) =>
    (emp.requirements ?? []).filter(r => r.status === 'open' || r.status === 'in_progress').length;

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Active Employers</h1>
        <p className="text-sm text-slate-500 mt-1">
          Monitor and manage all actively partnered employer accounts.
        </p>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4 mt-4 mb-5">
          {[
            { label: 'Total Active', value: employers.length, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'At Risk / Need Attention', value: employers.filter(e => e.healthStatus === 'at_risk' || e.healthStatus === 'needs_attention').length, color: 'text-red-600', bg: 'bg-red-50' },
            { label: 'Open Requirements', value: employers.reduce((sum, e) => sum + openReqs(e), 0), color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map(stat => (
            <div key={stat.label} className={`rounded-xl ${stat.bg} border border-black/5 p-4`}>
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color} mt-0.5`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search active employers..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={13} /></button>}
          </div>
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <select
              value={healthFilter}
              onChange={e => setHealthFilter(e.target.value)}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:border-blue-500 text-slate-700"
            >
              <option value="">All Health</option>
              <option value="excellent">Excellent</option>
              <option value="good">Good</option>
              <option value="needs_attention">Needs Attention</option>
              <option value="at_risk">At Risk</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 pb-6">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-slate-400">
            <Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading employers...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <Building2 size={40} className="text-slate-200 mb-3" />
            <p className="font-medium">No active employers found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(emp => {
              const hs = getHealthStyle(emp.healthStatus);
              const openCount = openReqs(emp);
              return (
                <div key={emp.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    {/* Left: Info */}
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 font-bold text-lg flex items-center justify-center shrink-0">
                        {emp.companyName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">{emp.companyName}</h3>
                        <p className="text-sm text-slate-500">{emp.industry} • {emp.contactPerson}</p>
                        <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400">
                          <span className="flex items-center gap-1"><Mail size={11} /> {emp.email}</span>
                          <span className="flex items-center gap-1"><Phone size={11} /> {emp.phone}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Stats + Health */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="text-center px-3 py-2 bg-slate-50 rounded-xl border border-slate-100">
                        <p className="text-lg font-bold text-slate-900">{openCount}</p>
                        <p className="text-[10px] text-slate-500 font-medium">Open Req.</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${hs.dot}`} />
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${hs.badge}`}>
                          {emp.healthStatus.replace('_', ' ')}
                        </span>
                      </div>
                      {emp.lastContacted && (
                        <span className="text-xs text-slate-400 hidden sm:block">
                          Last sync: {new Date(emp.lastContacted).toLocaleDateString()}
                        </span>
                      )}
                    </div>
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
