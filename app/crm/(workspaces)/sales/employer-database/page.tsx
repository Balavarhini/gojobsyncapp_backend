"use client";

import React, { useEffect, useState } from 'react';
import {
  Search, Building2, Mail, Phone, Globe, Loader2,
  Plus, ExternalLink, Filter, X
} from 'lucide-react';
import toast from 'react-hot-toast';
import AddCompanyModal from '@/components/sales/AddCompanyModal';

interface Employer {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  website: string | null;
  status: string;
  healthStatus: string;
  createdAt: string;
}

export default function EmployerDatabasePage() {
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [industries, setIndustries] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchEmployers = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/crm/clients', window.location.origin);
      if (search) url.searchParams.set('search', search);
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error('Failed to fetch');
      const data: Employer[] = await res.json();
      setEmployers(data);
      const uniqueIndustries = [...new Set(data.map(e => e.industry).filter(Boolean))];
      setIndustries(uniqueIndustries);
    } catch {
      toast.error('Failed to load employer database');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchEmployers(), 400);
    return () => clearTimeout(t);
  }, [search, refreshTrigger]);

  const filtered = industryFilter
    ? employers.filter(e => e.industry === industryFilter)
    : employers;

  const getHealthBadge = (h: string) => {
    const map: Record<string, string> = {
      excellent: 'bg-emerald-100 text-emerald-700',
      good: 'bg-blue-100 text-blue-700',
      needs_attention: 'bg-amber-100 text-amber-700',
      at_risk: 'bg-red-100 text-red-700',
    };
    return map[h] ?? 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      {/* Header */}
      <div className="p-4 md:p-6 pb-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employer Database</h1>
            <p className="text-sm text-slate-500 mt-1">
              Directory of all employer accounts and their onboarding status.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
          >
            <Plus size={16} /> Add Employer
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search employers..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Filter size={15} className="text-slate-400 shrink-0" />
            <select
              value={industryFilter}
              onChange={e => setIndustryFilter(e.target.value)}
              className="text-sm border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-700"
            >
              <option value="">All Industries</option>
              {industries.map(ind => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto custom-scrollbar px-4 md:px-6 pb-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Loader2 className="animate-spin mb-2 text-blue-500" size={24} />
            <p className="text-sm">Loading employer database...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <Building2 size={48} className="text-slate-200 mb-3" />
            <p className="font-medium text-slate-700">No employers found</p>
            <p className="text-sm mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(emp => (
              <div key={emp.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5 flex flex-col gap-4">
                {/* Company name & status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg shrink-0">
                      {emp.companyName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 leading-tight">{emp.companyName}</h3>
                      <span className="text-xs text-slate-500">{emp.industry}</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase shrink-0 ${getHealthBadge(emp.healthStatus)}`}>
                    {emp.healthStatus.replace('_', ' ')}
                  </span>
                </div>

                {/* Contact info */}
                <div className="space-y-2 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[11px] font-bold text-slate-600 shrink-0">
                      {emp.contactPerson?.charAt(0).toUpperCase()}
                    </div>
                    <span className="truncate">{emp.contactPerson}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Mail size={13} className="shrink-0" />
                    <span className="truncate text-xs">{emp.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Phone size={13} className="shrink-0" />
                    <span className="text-xs">{emp.phone}</span>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className={`text-xs px-2.5 py-1 rounded-lg font-medium ${emp.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {emp.status.toUpperCase()}
                  </span>
                  {emp.website && (
                    <a href={emp.website.startsWith('http') ? emp.website : `https://${emp.website}`}
                      target="_blank" rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                    >
                      <Globe size={12} /> Website <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddCompanyModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => { setShowAddModal(false); setRefreshTrigger(p => p + 1); }}
        />
      )}
    </div>
  );
}
