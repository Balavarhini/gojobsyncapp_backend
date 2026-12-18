"use client";

import React, { useEffect, useState } from 'react';
import { Search, Building2, Mail, Phone, MapPin, Loader2, MoreVertical, Edit, Trash } from 'lucide-react';
import toast from 'react-hot-toast';
import AddCompanyModal from '@/components/sales/AddCompanyModal';

interface Client {
  id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  website: string | null;
  status: string;
  createdAt: string;
}

interface CompanyProfilesTableProps {
  refreshTrigger: number;
}

export default function CompanyProfilesTable({ refreshTrigger }: CompanyProfilesTableProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);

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
      toast.error("Failed to load company profiles");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this company profile? All associated meetings and interactions will also be deleted.')) return;
    
    try {
      setIsDeleting(id);
      const response = await fetch(`/api/crm/clients/${id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        toast.success("Company profile deleted");
        fetchClients(search);
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete company profile");
    } finally {
      setIsDeleting(null);
    }
  };

  useEffect(() => {
    fetchClients(search);
  }, [search, refreshTrigger]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Search Bar */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by company, industry or contact person..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
        <div className="text-sm text-slate-500 font-medium">
          Total: {clients.length} Profiles
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 font-semibold">Company Details</th>
              <th className="px-6 py-4 font-semibold">Contact Person</th>
              <th className="px-6 py-4 font-semibold">Industry</th>
              <th className="px-6 py-4 font-semibold">Status</th>
              <th className="px-6 py-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500 gap-2">
                    <Loader2 size={24} className="animate-spin text-blue-500" />
                    <span>Loading profiles...</span>
                  </div>
                </td>
              </tr>
            ) : clients.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500 gap-3">
                    <Building2 size={32} className="text-slate-300" />
                    <span>No company profiles found.</span>
                  </div>
                </td>
              </tr>
            ) : (
              clients.map((client) => (
                <tr key={client.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-lg">
                        {client.companyName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {client.companyName}
                        </p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                          <MapPin size={12} />
                          <span className="truncate max-w-[200px]" title={client.address}>{client.address}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-800">{client.contactPerson}</p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
                      <Mail size={12} />
                      <a href={`mailto:${client.email}`} className="hover:text-blue-600 hover:underline">{client.email}</a>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-500">
                      <Phone size={12} />
                      <a href={`tel:${client.phone}`} className="hover:text-blue-600 hover:underline">{client.phone}</a>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                      {client.industry}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      client.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50' : 'bg-slate-100 text-slate-700'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${client.status === 'active' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                      {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => setClientToEdit(client)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors" title="Edit"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(client.id)}
                        disabled={isDeleting === client.id}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors" title="Delete"
                      >
                        {isDeleting === client.id ? <Loader2 size={16} className="animate-spin" /> : <Trash size={16} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AddCompanyModal 
        isOpen={!!clientToEdit} 
        onClose={() => setClientToEdit(null)} 
        onSuccess={() => {
          setClientToEdit(null);
          fetchClients(search);
        }} 
        clientToEdit={clientToEdit}
      />
    </div>
  );
}
