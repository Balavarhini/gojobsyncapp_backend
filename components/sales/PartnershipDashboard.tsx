"use client";

import React, { useEffect, useState } from 'react';
import { Loader2, TrendingUp, Users, HeartPulse, AlertCircle, Phone, Calendar } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import toast from 'react-hot-toast';

interface Client {
  id: string;
  companyName: string;
  healthStatus: string;
  status: string;
  lastContacted: string | null;
}

interface Interaction {
  id: string;
  type: string;
  notes: string;
  date: string;
  client: { companyName: string };
  user: { name: string };
}

export default function PartnershipDashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [clientsRes, interactionsRes] = await Promise.all([
          fetch('/api/crm/clients'),
          // Assuming an API exists to fetch client interactions. If not, we fall back to empty array
          fetch('/api/crm/clients/interactions').catch(() => ({ ok: false, json: () => [] }))
        ]);

        if (clientsRes.ok) {
          setClients(await clientsRes.json());
        }
        
        if ('ok' in interactionsRes && interactionsRes.ok) {
          setInteractions(await (interactionsRes as Response).json());
        } else {
          setInteractions([]); // Mock or empty
        }
      } catch (error) {
        console.error(error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  const activeClients = clients.filter(c => c.status === 'active');
  
  const healthData = [
    { name: 'Excellent', value: activeClients.filter(c => c.healthStatus === 'excellent').length, color: '#10b981' },
    { name: 'Good', value: activeClients.filter(c => c.healthStatus === 'good').length, color: '#3b82f6' },
    { name: 'Needs Attention', value: activeClients.filter(c => c.healthStatus === 'needs_attention').length, color: '#f59e0b' },
    { name: 'At Risk', value: activeClients.filter(c => c.healthStatus === 'at_risk').length, color: '#ef4444' }
  ].filter(item => item.value > 0);

  const atRiskClients = activeClients.filter(c => c.healthStatus === 'at_risk' || c.healthStatus === 'needs_attention');

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-400">
        <Loader2 className="animate-spin mb-4 text-blue-500" size={32} />
        <p>Loading partnership analytics...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto custom-scrollbar p-2">
      
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Total Partnerships</p>
            <h3 className="text-3xl font-bold text-slate-900">{clients.length}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
            <Users size={24} />
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Active Clients</p>
            <h3 className="text-3xl font-bold text-emerald-600">{activeClients.length}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
            <TrendingUp size={24} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Accounts at Risk</p>
            <h3 className="text-3xl font-bold text-red-500">{atRiskClients.length}</h3>
          </div>
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-600">
            <AlertCircle size={24} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart */}
        <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col min-h-[350px]">
          <h3 className="font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <HeartPulse size={18} className="text-blue-500" /> Partnership Health
          </h3>
          
          <div className="flex-1 relative min-h-[250px]">
            {healthData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={healthData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {healthData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                No health data available
              </div>
            )}
          </div>
        </div>

        {/* Action Items */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <h3 className="font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <AlertCircle size={18} className="text-orange-500" /> Requires Attention
          </h3>
          
          <div className="flex-1 overflow-auto custom-scrollbar">
            {atRiskClients.length > 0 ? (
              <div className="space-y-4">
                {atRiskClients.map(client => (
                  <div key={client.id} className="flex items-center justify-between p-4 rounded-xl border border-red-100 bg-red-50/30">
                    <div>
                      <h4 className="font-semibold text-slate-900">{client.companyName}</h4>
                      <div className="flex items-center gap-3 mt-1 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <HeartPulse size={14} className={client.healthStatus === 'at_risk' ? 'text-red-500' : 'text-orange-500'} />
                          {client.healthStatus === 'at_risk' ? 'At Risk' : 'Needs Attention'}
                        </span>
                        {client.lastContacted && (
                          <span className="flex items-center gap-1">
                            <Calendar size={14} className="text-slate-400" />
                            Last sync: {new Date(client.lastContacted).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <a href="/crm/sales/client-management" className="px-4 py-2 bg-white border border-slate-200 text-sm font-medium rounded-lg text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
                      Manage Account
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-emerald-600">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-4">
                  <TrendingUp size={24} />
                </div>
                <p className="font-medium text-lg text-slate-800">All partnerships are healthy!</p>
                <p className="text-sm text-slate-500 mt-1">No accounts are currently at risk.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
