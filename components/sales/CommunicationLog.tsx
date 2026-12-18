import React, { useEffect, useState } from 'react';
import { Search, Loader2, Phone, Mail, FileText, Users, Calendar, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

interface Interaction {
  id: string;
  type: string;
  notes: string;
  date: string;
  lead: {
    companyName: string;
    status: string;
  };
  user: {
    name: string;
  };
}

export default function CommunicationLog() {
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const fetchInteractions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/crm/leads/interactions`);
      if (!response.ok) throw new Error('Failed to fetch interactions');
      const data = await response.json();
      setInteractions(data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load communication history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInteractions();
  }, []);

  const getIcon = (type: string) => {
    switch(type.toLowerCase()) {
      case 'call': return <Phone size={16} className="text-blue-500" />;
      case 'email': return <Mail size={16} className="text-emerald-500" />;
      case 'meeting': return <Users size={16} className="text-purple-500" />;
      case 'note':
      default: return <FileText size={16} className="text-amber-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'fresh': return 'bg-blue-100 text-blue-700';
      case 'interested': return 'bg-green-100 text-green-700';
      case 'not_interested': return 'bg-red-100 text-red-700';
      case 'call_back': return 'bg-amber-100 text-amber-700';
      case 'rnr': return 'bg-orange-100 text-orange-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const filteredInteractions = interactions.filter(interaction => {
    const matchesSearch = interaction.lead.companyName.toLowerCase().includes(search.toLowerCase()) || 
                          interaction.notes.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter ? interaction.type.toLowerCase() === typeFilter.toLowerCase() : true;
    return matchesSearch && matchesType;
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-slate-50/50">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search companies or notes..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
        
        <select 
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="w-full sm:w-auto px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-700"
        >
          <option value="">All Types</option>
          <option value="call">Calls</option>
          <option value="email">Emails</option>
          <option value="meeting">Meetings</option>
          <option value="note">Notes</option>
        </select>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar p-4 md:p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Loader2 className="animate-spin mb-2 text-blue-500" size={24} />
            <p className="text-sm">Loading communication history...</p>
          </div>
        ) : filteredInteractions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Activity size={24} className="text-slate-400" />
            </div>
            <p className="text-base font-medium text-slate-700 mb-1">No interactions found</p>
            <p className="text-sm">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
            {filteredInteractions.map((interaction, idx) => (
              <div key={interaction.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-50 text-slate-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 transition-colors group-hover:bg-blue-50">
                  {getIcon(interaction.type)}
                </div>
                
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h3 className="font-bold text-slate-900">{interaction.lead.companyName}</h3>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border border-current border-opacity-20 ${getStatusColor(interaction.lead.status)}`}>
                      {interaction.lead.status?.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                  
                  <p className="text-sm text-slate-600 mb-3 whitespace-pre-wrap leading-relaxed">
                    {interaction.notes}
                  </p>
                  
                  <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-1.5 font-medium text-slate-600">
                      <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-[10px]">
                        {interaction.user.name.charAt(0).toUpperCase()}
                      </span>
                      {interaction.user.name}
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar size={12} className="text-slate-400" />
                      {new Date(interaction.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
