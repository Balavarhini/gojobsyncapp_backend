"use client";
import { useState } from "react";
import { Search, Building2, Mail, Phone, Globe, CheckCircle2, XCircle, Plus, X, Trash2 } from "lucide-react";
import { addEmployer, updateEmployerVerification, deleteEmployer } from "./actions";

export default function EmployerClient({ employers }: { employers: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [form, setForm] = useState({ 
    name: "", 
    email: "", 
    phone: "", 
    companyName: "", 
    website: "" 
  });

  const filteredEmployers = employers.filter(emp => {
    const matchesSearch = 
      emp.companyName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      emp.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || emp.verificationStatus.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading("add");
    try {
      await addEmployer(form);
      setShowAddModal(false);
      setForm({ name: "", email: "", phone: "", companyName: "", website: "" });
    } catch (err) {
      alert("Error adding employer. Email might already exist.");
    }
    setLoading(null);
  };

  const handleVerify = async (id: string, status: "Verified" | "Rejected" | "Pending") => {
    setLoading(id);
    await updateEmployerVerification(id, status);
    setLoading(null);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this employer? This will also delete all their job postings.")) {
      setLoading(id);
      await deleteEmployer(id);
      setLoading(null);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employer Verification</h1>
          <p className="text-gray-500">Review and verify new employer registrations for the job portal.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search employers..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
            />
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-800 transition"
          >
            <Plus size={16} /> Add Employer
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredEmployers.map((emp) => {
          const isPending = emp.verificationStatus === "Pending";
          const isVerified = emp.verificationStatus === "Verified";
          const isRejected = emp.verificationStatus === "Rejected";

          return (
            <div key={emp.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 relative group hover:shadow-md transition-shadow">
              <button 
                onClick={() => handleDelete(emp.id)}
                className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                title="Delete Employer"
              >
                <Trash2 size={16} />
              </button>

              <div className="flex items-center gap-3 mb-4 pr-6">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <Building2 size={24} className={isVerified ? "text-emerald-500" : isRejected ? "text-red-500" : "text-slate-500"} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg leading-tight line-clamp-1">{emp.companyName}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${isPending ? 'bg-amber-100 text-amber-700' : isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {emp.verificationStatus}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 mb-5">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Mail size={14} className="text-slate-400 shrink-0" />
                  <span className="truncate">{emp.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Phone size={14} className="text-slate-400 shrink-0" />
                  <span>{emp.phone}</span>
                </div>
                {emp.website && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Globe size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate text-blue-600">{emp.website}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <div className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs text-slate-500">Contact Person: <strong className="text-slate-700">{emp.name}</strong></span>
                </div>
              </div>
              
              <div className="flex gap-2 pt-4 border-t border-slate-100">
                {isPending && (
                  <>
                    <button 
                      onClick={() => handleVerify(emp.id, "Rejected")}
                      disabled={loading === emp.id}
                      className="flex-1 py-2 bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                    >
                      <XCircle size={14} /> Reject
                    </button>
                    <button 
                      onClick={() => handleVerify(emp.id, "Verified")}
                      disabled={loading === emp.id}
                      className="flex-1 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                    >
                      <CheckCircle2 size={14} /> Verify
                    </button>
                  </>
                )}
                {!isPending && (
                  <button 
                    onClick={() => handleVerify(emp.id, "Pending")}
                    disabled={loading === emp.id}
                    className="flex-1 py-2 bg-slate-50 text-slate-600 hover:bg-slate-100 text-xs font-bold rounded-lg flex items-center justify-center transition disabled:opacity-50"
                  >
                    Move to Pending
                  </button>
                )}
              </div>
            </div>
          );
        })}
        
        {filteredEmployers.length === 0 && (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200">
            <Building2 className="mx-auto h-10 w-10 text-slate-300 mb-2" />
            <p className="text-slate-500">No employers match your criteria.</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Add Employer</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
                <input required value={form.companyName} onChange={e => setForm({...form, companyName: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Acme Corp" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Contact Person Name</label>
                <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Jane Doe" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. hr@acme.com" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input required value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. +91 9876543210" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Website (Optional)</label>
                <input type="url" value={form.website} onChange={e => setForm({...form, website: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. https://acme.com" />
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading === "add"} className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50">
                  {loading === "add" ? "Adding..." : "Add Employer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
