"use client";
import { useState } from "react";
import { Search, Briefcase, MapPin, DollarSign, Building2, Plus, X, Trash2, CheckCircle2, StopCircle } from "lucide-react";
import { addJob, updateJobStatus, deleteJob } from "./actions";

export default function JobClient({ jobs, verifiedEmployers }: { jobs: any[], verifiedEmployers: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  const [form, setForm] = useState({ 
    employerId: verifiedEmployers.length > 0 ? verifiedEmployers[0].id : "", 
    title: "", 
    location: "", 
    jobType: "Full-time", 
    salary: "",
    status: "Active"
  });

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = 
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      job.employer.companyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || job.status.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employerId) return alert("Please select a verified employer.");
    setLoading("add");
    await addJob(form);
    setShowAddModal(false);
    setForm({ employerId: verifiedEmployers.length > 0 ? verifiedEmployers[0].id : "", title: "", location: "", jobType: "Full-time", salary: "", status: "Active" });
    setLoading(null);
  };

  const handleStatusUpdate = async (id: string, status: "Active" | "Closed" | "Draft") => {
    setLoading(id);
    await updateJobStatus(id, status);
    setLoading(null);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this job posting?")) {
      setLoading(id);
      await deleteJob(id);
      setLoading(null);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Job Management</h1>
          <p className="text-gray-500">Monitor and manage all job postings across the portal.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="closed">Closed</option>
            <option value="draft">Draft</option>
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search jobs..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
            />
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
          >
            <Plus size={16} /> Post Job
          </button>
        </div>
      </div>
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <th className="px-6 py-4 font-semibold">Job Details</th>
                <th className="px-6 py-4 font-semibold">Employer</th>
                <th className="px-6 py-4 font-semibold">Location / Salary</th>
                <th className="px-6 py-4 font-semibold text-center">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.map((job) => {
                const isActive = job.status === "Active";
                return (
                  <tr key={job.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-800 text-base">{job.title}</div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <Briefcase size={12} /> {job.jobType}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Building2 size={16} className="text-slate-400" />
                        <span className="font-medium">{job.employer.companyName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <MapPin size={14} className="text-slate-400" /> {job.location}
                      </div>
                      {job.salary && (
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <DollarSign size={14} className="text-slate-400" /> {job.salary}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${isActive ? 'bg-emerald-100 text-emerald-700' : job.status === 'Draft' ? 'bg-slate-100 text-slate-600' : 'bg-red-100 text-red-700'}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {isActive ? (
                          <button 
                            onClick={() => handleStatusUpdate(job.id, "Closed")}
                            disabled={loading === job.id}
                            className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 rounded-lg transition"
                            title="Close Job"
                          >
                            <StopCircle size={18} />
                          </button>
                        ) : (
                          <button 
                            onClick={() => handleStatusUpdate(job.id, "Active")}
                            disabled={loading === job.id}
                            className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition"
                            title="Activate Job"
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        <button 
                          onClick={() => handleDelete(job.id)}
                          disabled={loading === job.id}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                          title="Delete Job"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredJobs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    <Briefcase className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                    No jobs match your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Post New Job</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employer</label>
                <select required value={form.employerId} onChange={e => setForm({...form, employerId: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  {verifiedEmployers.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.companyName}</option>
                  ))}
                  {verifiedEmployers.length === 0 && <option value="">No verified employers available</option>}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Job Title</label>
                <input required value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Senior Frontend Developer" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                  <input required value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Bangalore, Remote" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Job Type</label>
                  <select required value={form.jobType} onChange={e => setForm({...form, jobType: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Salary Range (Optional)</label>
                  <input value={form.salary} onChange={e => setForm({...form, salary: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. $50k - $70k" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select required value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading === "add" || verifiedEmployers.length === 0} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50">
                  {loading === "add" ? "Posting..." : "Post Job"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
