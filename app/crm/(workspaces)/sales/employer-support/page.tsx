"use client";

import React, { useEffect, useState } from 'react';
import {
  Search, Loader2, HelpCircle, MessageSquare,
  Building2, Clock, CheckCircle, AlertCircle, X
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Ticket {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  creator?: { name: string };
}

export default function EmployerSupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/hr/support/tickets');
        if (!res.ok) throw new Error('Failed');
        setTickets(await res.json());
      } catch {
        toast.error('Failed to load employer support tickets');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filtered = tickets.filter(t => {
    const matchSearch = !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const getStatusStyle = (s: string) => {
    const m: Record<string, { icon: React.ReactNode; badge: string }> = {
      open: { icon: <AlertCircle size={14} className="text-amber-500" />, badge: 'bg-amber-100 text-amber-700' },
      in_progress: { icon: <Clock size={14} className="text-blue-500" />, badge: 'bg-blue-100 text-blue-700' },
      resolved: { icon: <CheckCircle size={14} className="text-emerald-500" />, badge: 'bg-emerald-100 text-emerald-700' },
      closed: { icon: <X size={14} className="text-slate-400" />, badge: 'bg-slate-100 text-slate-600' },
    };
    return m[s] ?? { icon: <HelpCircle size={14} className="text-slate-400" />, badge: 'bg-slate-100 text-slate-600' };
  };

  const getPriorityColor = (p: string) => {
    const m: Record<string, string> = {
      urgent: 'bg-red-100 text-red-700',
      high: 'bg-orange-100 text-orange-700',
      medium: 'bg-blue-100 text-blue-700',
      low: 'bg-slate-100 text-slate-600',
    };
    return m[p] ?? 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employer Support</h1>
        <p className="text-sm text-slate-500 mt-1">
          Handle and resolve support tickets raised by employer accounts.
        </p>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mt-4 mb-5">
          {[
            { label: 'Total Tickets', value: tickets.length, color: 'text-slate-700', bg: 'bg-white' },
            { label: 'Open', value: tickets.filter(t => t.status === 'open').length, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'In Progress', value: tickets.filter(t => t.status === 'in_progress').length, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Resolved', value: tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          ].map(s => (
            <div key={s.label} className={`rounded-xl ${s.bg} border border-black/5 p-3`}>
              <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
              <p className={`text-xl font-bold ${s.color} mt-0.5`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search tickets..."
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
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 md:px-6 pb-6">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-slate-400">
            <Loader2 className="animate-spin mr-2 text-blue-500" size={20} /> Loading support tickets...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <MessageSquare size={40} className="text-slate-200 mb-3" />
            <p className="font-medium">No tickets found</p>
            <p className="text-sm mt-1">All clear! No support tickets at the moment.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(ticket => {
              const ss = getStatusStyle(ticket.status);
              return (
                <div key={ticket.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center shrink-0 mt-0.5">
                        <HelpCircle size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-900 truncate">{ticket.title}</h3>
                        <p className="text-sm text-slate-500 mt-1 line-clamp-2">{ticket.description}</p>
                        <div className="flex items-center gap-3 mt-3 flex-wrap">
                          <span className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-lg ${ss.badge}`}>
                            {ss.icon}
                            {ticket.status.replace('_', ' ')}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase ${getPriorityColor(ticket.priority)}`}>
                            {ticket.priority}
                          </span>
                          {ticket.creator && (
                            <span className="text-xs text-slate-400">By {ticket.creator.name}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-400">
                        {new Date(ticket.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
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
