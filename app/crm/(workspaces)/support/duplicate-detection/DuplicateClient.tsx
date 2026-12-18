"use client";
import { useState } from "react";
import { Copy, Trash2, Mail, Phone, Calendar, Search } from "lucide-react";
import { deleteCandidate } from "./actions";

export default function DuplicateClient({ duplicateGroups }: { duplicateGroups: Record<string, any[]> }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const groups = Object.entries(duplicateGroups).filter(([email, candidates]) => 
    email.toLowerCase().includes(searchTerm.toLowerCase()) || 
    candidates.some(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to permanently delete this duplicate record?")) {
      setLoading(id);
      await deleteCandidate(id);
      setLoading(null);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Copy className="text-blue-600" /> Duplicate Detection
          </h1>
          <p className="text-gray-500 mt-1">Review and merge duplicate candidate profiles grouped by email.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input 
            type="text" 
            placeholder="Search by email or name..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>
      
      {groups.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Copy size={32} />
          </div>
          <h3 className="font-bold text-slate-800 text-xl">Database is Clean!</h3>
          <p className="text-slate-500 mt-2">No duplicate profiles were found based on email addresses.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map(([email, candidates]) => (
            <div key={email} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-red-100 text-red-700 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider">
                    {candidates.length} Duplicates
                  </div>
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Mail size={16} className="text-slate-400" /> {email}
                  </h3>
                </div>
                <span className="text-sm text-slate-500">Keep the most complete profile and delete the rest.</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-100 bg-white">
                      <th className="px-6 py-3 font-medium">Name</th>
                      <th className="px-6 py-3 font-medium">Phone</th>
                      <th className="px-6 py-3 font-medium">Source / Status</th>
                      <th className="px-6 py-3 font-medium">Created On</th>
                      <th className="px-6 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {candidates.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/50 transition">
                        <td className="px-6 py-4 font-semibold text-slate-800">
                          {c.name}
                        </td>
                        <td className="px-6 py-4 text-slate-600 flex items-center gap-1.5">
                          <Phone size={14} className="text-slate-400" /> {c.phone}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-xs uppercase tracking-wider font-bold text-blue-600">{c.source}</span>
                            <span className="text-xs text-slate-500">{c.status}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-slate-600 flex items-center gap-1.5">
                          <Calendar size={14} className="text-slate-400" /> {new Date(c.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => handleDelete(c.id)}
                            disabled={loading === c.id || candidates.length <= 1} // Don't delete if it's the last one somehow
                            className="px-3 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ml-auto disabled:opacity-50"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
