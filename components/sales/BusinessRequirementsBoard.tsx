"use client";

import React, { useEffect, useState } from 'react';
import { Search, Loader2, Briefcase, MapPin, Users, Calendar, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { parseLocation } from '@/lib/parseLocation';

interface JobRequirement {
  id: string;
  title: string;
  location: string;
  positions: number;
  filledPositions: number;
  status: string;
  priority: string;
  createdAt: string;
  client: {
    companyName: string;
    healthStatus: string;
  };
}

const STAGES = [
  { id: 'open', title: 'Open Requirements', color: 'bg-emerald-500', bg: 'bg-emerald-50' },
  { id: 'in_progress', title: 'In Progress', color: 'bg-blue-500', bg: 'bg-blue-50' },
  { id: 'on_hold', title: 'On Hold', color: 'bg-amber-500', bg: 'bg-amber-50' },
  { id: 'closed', title: 'Closed/Filled', color: 'bg-slate-500', bg: 'bg-slate-50' }
];

export default function BusinessRequirementsBoard() {
  const [requirements, setRequirements] = useState<JobRequirement[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchRequirements = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/crm/requirements', window.location.origin);
      if (search) url.searchParams.append('search', search);
      
      const response = await fetch(url.toString());
      if (!response.ok) throw new Error('Failed to fetch data');
      const data = await response.json();
      setRequirements(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load business requirements");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchRequirements();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-700 bg-red-100 border-red-200';
      case 'high': return 'text-orange-700 bg-orange-100 border-orange-200';
      case 'medium': return 'text-blue-700 bg-blue-100 border-blue-200';
      case 'low': return 'text-slate-700 bg-slate-100 border-slate-200';
      default: return 'text-slate-700 bg-slate-100 border-slate-200';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search roles or companies..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
          />
        </div>
        
        <div className="flex items-center gap-2 text-sm text-slate-600 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
          <Briefcase size={16} className="text-blue-500" />
          <span className="font-medium">{requirements.length}</span> Total Requirements
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
          <Loader2 className="animate-spin mb-2 text-blue-500" size={24} />
          <p className="text-sm">Loading business requirements...</p>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto custom-scrollbar pb-4">
          <div className="flex gap-6 h-full min-w-max px-1">
            {STAGES.map(stage => {
              const columnReqs = requirements.filter(r => r.status === stage.id);
              
              return (
                <div key={stage.id} className={`flex flex-col w-[320px] rounded-xl border border-slate-200 ${stage.bg} overflow-hidden shadow-sm`}>
                  <div className="p-3 border-b border-slate-200/50 bg-white/50 flex items-center justify-between sticky top-0 backdrop-blur-sm z-10">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${stage.color}`} />
                      <h3 className="font-bold text-slate-800 text-sm">{stage.title}</h3>
                    </div>
                    <span className="bg-white text-slate-600 text-xs font-bold px-2 py-0.5 rounded-full border border-slate-200 shadow-sm">
                      {columnReqs.length}
                    </span>
                  </div>

                  <div className="flex-1 p-3 overflow-y-auto custom-scrollbar space-y-3">
                    {columnReqs.map(req => (
                      <div key={req.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all group cursor-pointer">
                        <div className="flex justify-between items-start mb-2 gap-2">
                          <h4 className="font-semibold text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">
                            {req.title}
                          </h4>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${getPriorityColor(req.priority)}`}>
                            {req.priority.toUpperCase()}
                          </span>
                        </div>
                        
                        <div className="text-sm font-medium text-slate-700 mb-3 flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold shrink-0">
                            {req.client.companyName.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate">{req.client.companyName}</span>
                        </div>

                        <div className="space-y-2 text-xs text-slate-500">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5"><MapPin size={12} className="text-slate-400" /> {parseLocation(req.location) || req.location}</span>
                            <span className="flex items-center gap-1.5"><Calendar size={12} className="text-slate-400" /> {new Date(req.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                          </div>
                          
                          <div className="pt-3 mt-1 border-t border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <Users size={12} className="text-slate-400" />
                              <span className="font-medium text-slate-700">{req.filledPositions} / {req.positions}</span> Filled
                            </div>
                            
                            {req.client.healthStatus === 'at_risk' && (
                              <div className="flex items-center gap-1 text-red-500 bg-red-50 px-1.5 py-0.5 rounded" title="Client is at risk">
                                <AlertCircle size={10} />
                                <span className="text-[9px] font-bold uppercase">At Risk</span>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Progress bar */}
                        <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-500 rounded-full transition-all"
                            style={{ width: `${Math.min(100, Math.max(0, (req.filledPositions / req.positions) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                    
                    {columnReqs.length === 0 && (
                      <div className="h-24 border-2 border-dashed border-slate-200/60 rounded-xl flex items-center justify-center text-xs font-medium text-slate-400 bg-white/30">
                        No requirements in this stage
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
