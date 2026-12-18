'use client';

import React, { useState, useEffect } from 'react';
import { Search, Phone, Mail, Clock, CheckCircle, XCircle, UserCircle, Building2, Calendar, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

type CompanyLead = {
  id: string;
  companyName: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  remark: string | null;
  updatedAt: string;
  dms?: { name: string };
};

type CandidateFollowUp = {
  id: string;
  status: string;
  remarks: string | null;
  createdAt: string;
  candidate: {
    name: string;
    email: string;
    phone: string;
    currentRole: string | null;
  };
  hr?: { name: string };
};

export default function FollowUpsList() {
  const [activeTab, setActiveTab] = useState<'companies' | 'candidates'>('companies');
  
  const [companyLeads, setCompanyLeads] = useState<CompanyLead[]>([]);
  const [candidateFollowUps, setCandidateFollowUps] = useState<CandidateFollowUp[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, [activeTab, search]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (activeTab === 'companies') {
        const res = await fetch(`/api/sales/follow-ups/companies?q=${encodeURIComponent(search)}`);
        if (!res.ok) throw new Error('Failed to fetch companies');
        const data = await res.json();
        setCompanyLeads(data.data || []);
      } else {
        const res = await fetch(`/api/sales/follow-ups/candidates?q=${encodeURIComponent(search)}`);
        if (!res.ok) throw new Error('Failed to fetch candidates');
        const data = await res.json();
        setCandidateFollowUps(data.data || []);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load follow-ups');
    } finally {
      setLoading(false);
    }
  };

  const updateCompanyStatus = async (id: string, newStatus: string) => {
    try {
      toast.loading('Updating...', { id: 'update' });
      const res = await fetch(`/api/sales/follow-ups/companies`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Updated successfully', { id: 'update' });
      // Remove from list if it's no longer a follow-up
      if (['interested', 'not_interested', 'fresh'].includes(newStatus)) {
        setCompanyLeads(prev => prev.filter(lead => lead.id !== id));
      } else {
        fetchData(); // reload
      }
    } catch (error) {
      toast.error('Failed to update status', { id: 'update' });
    }
  };

  const updateCandidateStatus = async (id: string, newStatus: string) => {
    try {
      toast.loading('Updating...', { id: 'update' });
      const res = await fetch(`/api/sales/follow-ups/candidates`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Updated successfully', { id: 'update' });
      if (['completed', 'closed'].includes(newStatus)) {
        setCandidateFollowUps(prev => prev.filter(f => f.id !== id));
      } else {
        fetchData();
      }
    } catch (error) {
      toast.error('Failed to update status', { id: 'update' });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden">
      {/* Header & Tabs */}
      <div className="border-b border-slate-200 bg-slate-50/50 pt-4 px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => { setActiveTab('companies'); setSearch(''); }}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'companies' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'}`}
            >
              <div className="flex items-center gap-2">
                <Building2 size={16} /> Company Leads
              </div>
            </button>
            <button
              onClick={() => { setActiveTab('candidates'); setSearch(''); }}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'candidates' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'}`}
            >
              <div className="flex items-center gap-2">
                <UserCircle size={16} /> Candidates
              </div>
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder={`Search ${activeTab === 'companies' ? 'companies' : 'candidates'}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/30">
        {loading ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 animate-pulse flex justify-between">
                <div className="space-y-3 w-1/2">
                  <div className="h-5 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                </div>
                <div className="space-y-3 w-1/4">
                  <div className="h-8 bg-slate-200 rounded-lg w-full"></div>
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'companies' && companyLeads.length === 0 ? (
          <div className="text-center py-20">
            <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
              <CheckCircle size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1">Inbox Zero!</h3>
            <p className="text-slate-500">You have no company leads requiring a follow-up right now.</p>
          </div>
        ) : activeTab === 'candidates' && candidateFollowUps.length === 0 ? (
          <div className="text-center py-20">
            <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
              <CheckCircle size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1">Inbox Zero!</h3>
            <p className="text-slate-500">You have no candidate follow-ups pending.</p>
          </div>
        ) : activeTab === 'companies' ? (
          <div className="grid grid-cols-1 gap-4">
            {companyLeads.map(lead => (
              <div key={lead.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="text-lg font-bold text-slate-800">{lead.companyName}</h4>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 flex items-center gap-1 border border-amber-200">
                      <Clock size={12} /> {lead.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 mb-3">
                    <span className="flex items-center gap-1.5"><UserCircle size={16} className="text-slate-400" /> {lead.contactPerson || 'N/A'}</span>
                    <span className="flex items-center gap-1.5"><Phone size={16} className="text-slate-400" /> {lead.phone || 'N/A'}</span>
                    <span className="flex items-center gap-1.5"><Mail size={16} className="text-slate-400" /> {lead.email || 'N/A'}</span>
                  </div>
                  
                  {lead.remark && (
                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm text-slate-700 flex gap-2">
                      <FileText size={16} className="text-slate-400 shrink-0 mt-0.5" />
                      <p>{lead.remark}</p>
                    </div>
                  )}
                </div>
                
                <div className="flex flex-row md:flex-col gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 mt-2 md:mt-0">
                  <button onClick={() => updateCompanyStatus(lead.id, 'interested')} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 rounded-lg text-sm font-medium transition-colors">
                    <CheckCircle size={16} /> Mark Interested
                  </button>
                  <button onClick={() => updateCompanyStatus(lead.id, 'not_interested')} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 rounded-lg text-sm font-medium transition-colors">
                    <XCircle size={16} /> Not Interested
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {candidateFollowUps.map(followup => (
              <div key={followup.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="text-lg font-bold text-slate-800">{followup.candidate.name}</h4>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                      {followup.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 mb-3">
                    <span className="flex items-center gap-1.5"><Building2 size={16} className="text-slate-400" /> {followup.candidate.currentRole || 'Candidate'}</span>
                    <span className="flex items-center gap-1.5"><Phone size={16} className="text-slate-400" /> {followup.candidate.phone || 'N/A'}</span>
                    <span className="flex items-center gap-1.5"><Mail size={16} className="text-slate-400" /> {followup.candidate.email || 'N/A'}</span>
                  </div>
                  
                  {followup.remarks && (
                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-sm text-slate-700 flex gap-2">
                      <FileText size={16} className="text-slate-400 shrink-0 mt-0.5" />
                      <p>{followup.remarks}</p>
                    </div>
                  )}
                  <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                    <Calendar size={12} /> Logged {format(new Date(followup.createdAt), 'MMM dd, yyyy')}
                  </div>
                </div>
                
                <div className="flex flex-row md:flex-col gap-2 shrink-0 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 mt-2 md:mt-0">
                  <button onClick={() => updateCandidateStatus(followup.id, 'completed')} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 rounded-lg text-sm font-medium transition-colors">
                    <CheckCircle size={16} /> Mark Completed
                  </button>
                  <button onClick={() => updateCandidateStatus(followup.id, 'closed')} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg text-sm font-medium transition-colors">
                    <XCircle size={16} /> Close
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
