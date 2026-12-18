"use client";

import React, { useEffect, useState } from 'react';
import { Search, Building2, Mail, Phone, Loader2, Activity, HeartPulse } from 'lucide-react';
import toast from 'react-hot-toast';

interface Client {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  industry: string;
  status: string;
  healthStatus: string;
  lastContacted: string | null;
}

export default function ClientManagementTable() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchClients = async (searchQuery: string = "") => {
    setLoading(true);
    try {
      const url = new URL('/api/crm/clients', window.location.origin);
      if (searchQuery) {
        url.searchParams.append('search', searchQuery);
      }
      const response = await fetch(url.toString());
      if (!response.ok) throw new Error('Failed to fetch data');
      const data = await response.json();
      setClients(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchClients(search);
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const updateHealth = async (id: string, newHealth: string) => {
    setUpdatingId(id);
    try {
      const response = await fetch(`/api/crm/clients/${id}/health`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          healthStatus: newHealth,
          lastContacted: new Date().toISOString()
        })
      });

      if (!response.ok) throw new Error('Failed to update');
      
      toast.success('Health status updated');
      
      setClients(prev => prev.map(c => 
        c.id === id 
          ? { ...c, healthStatus: newHealth, lastContacted: new Date().toISOString() } 
          : c
      ));
    } catch (error) {
      toast.error('Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'excellent': return 'text-emerald-500 bg-emerald-50';
      case 'good': return 'text-blue-500 bg-blue-50';
      case 'needs_attention': return 'text-amber-500 bg-amber-50';
      case 'at_risk': return 'text-red-500 bg-red-50';
      default: return 'text-slate-500 bg-slate-50';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-slate-50/50">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search clients..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Loader2 className="animate-spin mb-2 text-blue-500" size={24} />
            <p className="text-sm">Loading clients...</p>
          </div>
        ) : clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <Building2 className="mb-2 text-slate-300" size={48} />
            <p className="text-base font-medium text-slate-700">No clients found</p>
          </div>
        ) : (
          <div className="min-w-[800px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
                  <th className="p-4 font-semibold rounded-tl-xl">Client Name</th>
                  <th className="p-4 font-semibold">Contact Info</th>
                  <th className="p-4 font-semibold">Industry</th>
                  <th className="p-4 font-semibold">Health Status</th>
                  <th className="p-4 font-semibold rounded-tr-xl">Last Contacted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <Building2 size={20} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{client.companyName}</p>
                          <span className={`inline-flex items-center px-2 py-0.5 mt-1 rounded text-[10px] font-medium ${client.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            {client.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-slate-900">{client.contactPerson}</p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Mail size={12} /> {client.email}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Phone size={12} /> {client.phone}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                        {client.industry}
                      </span>
                    </td>
                    <td className="p-4">
                      {updatingId === client.id ? (
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                          <Loader2 className="animate-spin" size={14} /> Updating...
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className={`p-1.5 rounded-full ${getHealthColor(client.healthStatus)}`}>
                            <HeartPulse size={16} />
                          </div>
                          <select
                            value={client.healthStatus}
                            onChange={(e) => updateHealth(client.id, e.target.value)}
                            className="text-sm border-0 bg-transparent text-slate-700 font-medium focus:ring-0 cursor-pointer outline-none hover:bg-slate-100 p-1 rounded transition-colors"
                          >
                            <option value="excellent">Excellent</option>
                            <option value="good">Good</option>
                            <option value="needs_attention">Needs Attention</option>
                            <option value="at_risk">At Risk</option>
                          </select>
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      {client.lastContacted ? (
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Activity size={14} className="text-slate-400" />
                          {new Date(client.lastContacted).toLocaleDateString(undefined, {
                            month: 'short', day: 'numeric', year: 'numeric'
                          })}
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400 italic">Never</span>
                      )}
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
