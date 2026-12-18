"use client";
import { useState } from "react";
import { Calendar, Plus, X, Trash2, Users, FileText } from "lucide-react";
import { addDrive, deleteDrive } from "./actions";

const STATUS_COLOR: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700",
  ongoing: "bg-yellow-100 text-yellow-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function DriveClient({ drives, colleges }: { drives: any[], colleges: any[] }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ 
    collegeId: colleges.length > 0 ? colleges[0].id : "", 
    date: "", 
    status: "scheduled", 
    expectedStudents: 0, 
    requirements: "" 
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.collegeId) return alert("Please select a college first.");
    setLoading(true);
    await addDrive(form);
    setLoading(false);
    setShowAddModal(false);
    setForm({ collegeId: colleges.length > 0 ? colleges[0].id : "", date: "", status: "scheduled", expectedStudents: 0, requirements: "" });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to cancel and delete this drive?")) {
      await deleteDrive(id);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Drive Management</h1>
          <p className="text-gray-500">Schedule and track upcoming campus recruitment drives.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
        >
          <Plus size={16} /> Schedule Drive
        </button>
      </div>
      
      {drives.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-slate-500 text-sm">
          No campus drives scheduled. Start by scheduling one!
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {drives.map((drive) => (
            <div key={drive.id} className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-all relative">
              <button 
                onClick={() => handleDelete(drive.id)} 
                className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 size={16} />
              </button>
              
              <div className="flex items-start justify-between gap-2 mb-4 pr-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center shrink-0">
                    <Calendar size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{drive.college.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{drive.college.location}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize shrink-0 ${STATUS_COLOR[drive.status] || 'bg-slate-100 text-slate-600'}`}>
                  {drive.status}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-4 text-sm bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Drive Date</p>
                  <p className="font-medium text-slate-700">{drive.date}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><Users size={12}/> Expected Students</p>
                  <p className="font-medium text-slate-700">{drive.expectedStudents}</p>
                </div>
              </div>

              {drive.requirements && (
                <div className="text-xs text-slate-600 bg-blue-50/50 p-3 rounded-lg border border-blue-100/50 flex gap-2">
                  <FileText size={14} className="text-blue-500 shrink-0 mt-0.5" />
                  <p><span className="font-semibold">Requirements:</span> {drive.requirements}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Schedule Campus Drive</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select College</label>
                <select required value={form.collegeId} onChange={e => setForm({...form, collegeId: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  {colleges.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.location})</option>
                  ))}
                  {colleges.length === 0 && <option value="">No colleges available</option>}
                </select>
                {colleges.length === 0 && <p className="text-xs text-red-500 mt-1">Please add a college in the College Database first.</p>}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input required type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Expected Students</label>
                  <input required type="number" value={form.expectedStudents} onChange={e => setForm({...form, expectedStudents: parseInt(e.target.value) || 0})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. 150" />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select required value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="scheduled">Scheduled</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Target Roles / Requirements</label>
                <textarea required rows={2} value={form.requirements} onChange={e => setForm({...form, requirements: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. Software Developer, QA Tester (Min 7.0 CGPA)" />
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading || colleges.length === 0} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50">
                  {loading ? "Scheduling..." : "Schedule Drive"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
