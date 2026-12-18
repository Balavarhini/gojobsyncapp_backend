'use client';

import React, { useState, useEffect } from 'react';
import { Search, MapPin, Building2, UserCircle, Phone, Mail, FileText, Globe, CheckCircle, Clock, XCircle, ArrowRightCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

type Lead = {
  id: string;
  companyName: string;
  email: string | null;
  phone: string | null;
  status: string;
  contactPerson: string | null;
  position: string | null;
  website: string | null;
  address: string | null;
  createdAt: string;
  dms: { name: string } | null;
  coordinator: { name: string } | null;
};

export default function TotalLeadsGrid() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    fetchLeads();
  }, [page, statusFilter]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (page !== 1) {
        setPage(1);
      } else {
        fetchLeads();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/sales/leads?page=${page}&limit=10&q=${encodeURIComponent(search)}&status=${statusFilter}`);
      if (!res.ok) throw new Error('Failed to fetch leads');
      const data = await res.json();
      setLeads(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.total || 0);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load leads');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'fresh': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"><ArrowRightCircle size={12} /> Fresh</span>;
      case 'interested': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"><CheckCircle size={12} /> Interested</span>;
      case 'not_interested': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800"><XCircle size={12} /> Not Interested</span>;
      case 'call_back': return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800"><Clock size={12} /> Call Back</span>;
      default: return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden">
      {/* Header & Controls */}
      <div className="p-4 md:p-5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
            <Building2 size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Total Leads</h2>
            <p className="text-sm text-slate-500">{totalItems} records found</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row w-full sm:w-auto gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search companies, emails..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="fresh">Fresh</option>
            <option value="interested">Interested</option>
            <option value="not_interested">Not Interested</option>
            <option value="call_back">Call Back</option>
            <option value="rnr">RNR</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
            <tr>
              <th className="px-6 py-4">Company</th>
              <th className="px-6 py-4">Contact</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">DMS Rep</th>
              <th className="px-6 py-4">Added On</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div><div className="h-3 bg-slate-200 rounded w-1/2"></div></td>
                  <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-full"></div></td>
                  <td className="px-6 py-5"><div className="h-6 bg-slate-200 rounded-full w-24"></div></td>
                  <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                  <td className="px-6 py-5"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                </tr>
              ))
            ) : leads.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  No leads found matching your criteria.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{lead.companyName}</div>
                    <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <Globe size={12} /> {lead.website || 'No website'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-slate-700">
                      <UserCircle size={14} className="text-slate-400" />
                      {lead.contactPerson || 'N/A'} {lead.position ? `(${lead.position})` : ''}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex gap-3">
                      <span className="flex items-center gap-1"><Phone size={10} /> {lead.phone || 'N/A'}</span>
                      <span className="flex items-center gap-1"><Mail size={10} /> {lead.email || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {getStatusBadge(lead.status)}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      {lead.dms?.name || 'Unassigned'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {format(new Date(lead.createdAt), 'MMM dd, yyyy')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
        <span className="text-sm text-slate-600">
          Showing <span className="font-medium">{leads.length}</span> of <span className="font-medium">{totalItems}</span> leads
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-md bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || totalPages === 0}
            className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-md bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
