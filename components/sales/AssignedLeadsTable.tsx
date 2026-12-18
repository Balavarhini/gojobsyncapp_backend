import React, { useEffect, useState } from 'react';
import { Search, Building2, Mail, Phone, MapPin, Loader2, Upload, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import ExcelUploadModal from './ExcelUploadModal';

interface Lead {
  id: string;
  companyName: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  remark: string | null;
  createdAt: string;
}

export default function AssignedLeadsTable() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const fetchLeads = async (searchQuery: string = "", filterStatus: string = "") => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (filterStatus) params.append('status', filterStatus);

      const response = await fetch(`/api/crm/leads?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch leads');
      const data = await response.json();
      setLeads(data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load assigned leads');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads(search, statusFilter);
  }, [search, statusFilter, refreshTrigger]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'fresh': return 'bg-blue-100 text-blue-700';
      case 'interested': return 'bg-green-100 text-green-700';
      case 'not_interested': return 'bg-red-100 text-red-700';
      case 'call_back': return 'bg-amber-100 text-amber-700';
      case 'rnr': return 'bg-orange-100 text-orange-700'; // Ring no response
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const formatStatus = (status: string) => {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-slate-50/50">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search leads..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
        
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="fresh">Fresh</option>
            <option value="interested">Interested</option>
            <option value="call_back">Call Back</option>
            <option value="rnr">Ring No Response</option>
            <option value="not_interested">Not Interested</option>
          </select>
          
          <button 
            onClick={() => setIsUploadOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm whitespace-nowrap"
          >
            <Upload size={16} />
            <span className="hidden sm:inline">Upload Excel</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-400">
            <Loader2 className="animate-spin mb-2 text-blue-500" size={24} />
            <p className="text-sm">Loading assigned leads...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Building2 size={24} className="text-slate-400" />
            </div>
            <p className="text-base font-medium text-slate-700 mb-1">No leads found</p>
            <p className="text-sm">Try adjusting your filters or upload a new Excel file.</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-6 py-4 font-semibold">Company</th>
                <th className="px-6 py-4 font-semibold">Contact Info</th>
                <th className="px-6 py-4 font-semibold">Location</th>
                <th className="px-6 py-4 font-semibold">Latest Remark</th>
                <th className="px-6 py-4 font-semibold text-center">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 mt-1 font-bold">
                        {lead.companyName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-slate-900 line-clamp-1">{lead.companyName}</p>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                          {lead.contactPerson || "No contact person"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="space-y-1.5">
                      {lead.email && (
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Mail size={14} className="text-slate-400" />
                          <span className="truncate max-w-[150px]">{lead.email}</span>
                        </div>
                      )}
                      {lead.phone && (
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Phone size={14} className="text-slate-400" />
                          <span>{lead.phone}</span>
                        </div>
                      )}
                      {!lead.email && !lead.phone && (
                        <span className="text-sm text-slate-400 italic">No contact info</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    {lead.address ? (
                      <div className="flex items-start gap-2 text-sm text-slate-600 max-w-[200px]">
                        <MapPin size={14} className="text-slate-400 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">{lead.address}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-slate-400 italic">Not provided</span>
                    )}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <div className="text-sm text-slate-600 max-w-[200px]">
                      <span className="line-clamp-2">{lead.remark || <span className="italic text-slate-400">No remarks</span>}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top text-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border border-current border-opacity-20 ${getStatusColor(lead.status)}`}>
                      {formatStatus(lead.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-right text-sm text-slate-500">
                    <div className="flex items-center justify-end gap-1.5">
                      <Calendar size={14} className="text-slate-400" />
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      <ExcelUploadModal 
        isOpen={isUploadOpen} 
        onClose={() => setIsUploadOpen(false)} 
        onSuccess={() => setRefreshTrigger(prev => prev + 1)} 
      />
    </div>
  );
}
