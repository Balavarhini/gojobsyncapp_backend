"use client";

import React, { useState, useEffect } from 'react';
import { Heart, Activity, AlertCircle, Phone, Mail, Clock, MessageSquare, Plus } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import LogInteractionModal from './LogInteractionModal';

interface Client {
  id: string;
  companyName: string;
  contactPerson: string;
  healthStatus: string;
  lastContacted: string | null;
}

export default function RelationshipDashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchClients = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/crm/clients');
      if (res.ok) {
        const data = await res.json();
        setClients(data);
      }
    } catch (error) {
      console.error("Error fetching clients:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const handleUpdateHealth = async (clientId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/crm/clients/${clientId}/health`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ healthStatus: newStatus }),
      });
      if (res.ok) {
        setClients(clients.map(c => c.id === clientId ? { ...c, healthStatus: newStatus } : c));
      }
    } catch (error) {
      console.error("Error updating health:", error);
    }
  };

  const getHealthConfig = (status: string) => {
    switch (status) {
      case 'excellent': return { color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: Heart, label: 'Excellent' };
      case 'good': return { color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', icon: Activity, label: 'Good' };
      case 'needs_attention': return { color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', icon: Clock, label: 'Needs Attention' };
      case 'at_risk': return { color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', icon: AlertCircle, label: 'At Risk' };
      default: return { color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200', icon: Activity, label: 'Unknown' };
    }
  };

  const getDaysSinceContact = (dateString: string | null) => {
    if (!dateString) return 'Never contacted';
    const days = differenceInDays(new Date(), new Date(dateString));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  };

  if (isLoading) {
    return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {['excellent', 'good', 'needs_attention', 'at_risk'].map((status) => {
          const config = getHealthConfig(status);
          const Icon = config.icon;
          const count = clients.filter(c => c.healthStatus === status).length;
          
          return (
            <div key={status} className={`p-4 rounded-xl border ${config.border} bg-white flex items-center justify-between shadow-sm`}>
              <div>
                <p className="text-sm font-medium text-slate-500">{config.label}</p>
                <p className={`text-2xl font-bold ${config.color}`}>{count}</p>
              </div>
              <div className={`p-3 rounded-lg ${config.bg} ${config.color}`}>
                <Icon size={24} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Client List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-sm text-slate-500 font-medium">
              <th className="p-4">Client</th>
              <th className="p-4">Health Status</th>
              <th className="p-4">Last Contacted</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(client => {
              const healthConfig = getHealthConfig(client.healthStatus);
              const HealthIcon = healthConfig.icon;
              const daysSince = getDaysSinceContact(client.lastContacted);
              const isOverdue = !client.lastContacted || differenceInDays(new Date(), new Date(client.lastContacted)) > 30;

              return (
                <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <p className="font-semibold text-slate-900">{client.companyName}</p>
                    <p className="text-sm text-slate-500">{client.contactPerson}</p>
                  </td>
                  <td className="p-4">
                    <select
                      value={client.healthStatus}
                      onChange={(e) => handleUpdateHealth(client.id, e.target.value)}
                      className={`text-sm font-medium px-3 py-1.5 rounded-lg border appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${healthConfig.bg} ${healthConfig.color} ${healthConfig.border}`}
                    >
                      <option value="excellent">Excellent</option>
                      <option value="good">Good</option>
                      <option value="needs_attention">Needs Attention</option>
                      <option value="at_risk">At Risk</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Clock size={16} className={isOverdue ? 'text-red-400' : 'text-slate-400'} />
                      <span className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-slate-600'}`}>
                        {daysSince}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedClient(client);
                        setIsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-md text-sm font-medium transition-colors"
                    >
                      <Plus size={14} /> Log Activity
                    </button>
                  </td>
                </tr>
              );
            })}
            
            {clients.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-slate-500">
                  No clients found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <LogInteractionModal 
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedClient(null);
        }}
        client={selectedClient}
        onSuccess={fetchClients}
      />
    </div>
  );
}
