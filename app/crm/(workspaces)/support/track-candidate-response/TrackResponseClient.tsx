"use client";
import { useState } from "react";
import { Search, Building2, UserCircle, MessageSquare, Clock, Phone, ChevronRight } from "lucide-react";
import { updateShareStatus } from "./actions";

export default function TrackResponseClient({ shares }: { shares: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("All");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const statuses = ["All", "Shared", "Interested", "Not Interested", "Applied", "No Response"];

  const filteredShares = shares.filter(share => {
    const matchesSearch = 
      share.candidateAccount.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      share.portalJob.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      share.portalJob.employer.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filter === "All" || share.status === filter;
    
    return matchesSearch && matchesFilter;
  });

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setLoadingId(id);
    await updateShareStatus(id, newStatus);
    setLoadingId(null);
    window.location.reload();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Interested": return "bg-emerald-100 text-emerald-700";
      case "Applied": return "bg-blue-100 text-blue-700";
      case "Not Interested": return "bg-red-100 text-red-700";
      case "No Response": return "bg-slate-100 text-slate-700";
      default: return "bg-amber-100 text-amber-700"; // Shared
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-100px)] flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="text-blue-600" /> Track Candidate Response
          </h1>
          <p className="text-gray-500 mt-1">Monitor and update candidates' responses to jobs you've shared.</p>
        </div>
        
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search candidate or job..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-64 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-6 py-4 font-bold">Candidate</th>
                <th className="px-6 py-4 font-bold">Shared Job</th>
                <th className="px-6 py-4 font-bold">Shared Date</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold text-right">Update Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredShares.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredShares.map(share => (
                  <tr key={share.id} className="hover:bg-slate-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                          <UserCircle size={16} className="text-slate-500" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{share.candidateAccount.name}</p>
                          <p className="text-xs text-slate-500">{share.candidateAccount.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-700">{share.portalJob.title}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <Building2 size={12} /> {share.portalJob.employer.companyName}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Date(share.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded ${getStatusColor(share.status)}`}>
                        {share.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <select 
                        disabled={loadingId === share.id}
                        value={share.status}
                        onChange={(e) => handleUpdateStatus(share.id, e.target.value)}
                        className="border border-slate-200 rounded text-xs px-2 py-1 focus:ring-1 focus:ring-blue-500 outline-none disabled:opacity-50"
                      >
                        {statuses.filter(s => s !== "All").map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
