"use client";
import { useState } from "react";
import { Plus, X, Trash2, Calendar, FileText, CheckCircle2, Clock } from "lucide-react";
import { addAssessment, deleteAssessment } from "./actions";

const STATUS_COLOR: Record<string, string> = {
  Upcoming: "bg-blue-100 text-blue-700",
  Ongoing: "bg-yellow-100 text-yellow-700",
  Completed: "bg-emerald-100 text-emerald-700",
};

const TYPE_ICONS: Record<string, any> = {
  "Aptitude Test": <FileText size={16} />,
  "Technical Round": <CheckCircle2 size={16} />,
  "HR Interview": <Clock size={16} />,
};

export default function AssessmentClient({ assessments, drives }: { assessments: any[], drives: any[] }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [form, setForm] = useState({ 
    driveId: drives.length > 0 ? drives[0].id : "", 
    title: "", 
    type: "Aptitude Test", 
    date: "",
    status: "Upcoming" 
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.driveId) return alert("Please select a drive first.");
    setLoading(true);
    await addAssessment(form);
    setLoading(false);
    setShowAddModal(false);
    setForm({ driveId: drives.length > 0 ? drives[0].id : "", title: "", type: "Aptitude Test", date: "", status: "Upcoming" });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this assessment?")) {
      await deleteAssessment(id);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assessments</h1>
          <p className="text-gray-500">Schedule and manage tests and interview rounds for campus drives.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition shrink-0"
        >
          <Plus size={16} /> Schedule Assessment
        </button>
      </div>
      
      {assessments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-500">
          <FileText className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <p>No assessments scheduled.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assessments.map((assessment) => (
            <div key={assessment.id} className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-all relative">
              <button 
                onClick={() => handleDelete(assessment.id)} 
                className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 size={16} />
              </button>
              
              <div className="flex items-start justify-between gap-2 mb-3 pr-6">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${STATUS_COLOR[assessment.status] || 'bg-slate-100 text-slate-500'}`}>
                    {TYPE_ICONS[assessment.type] || <FileText size={16} />}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800 line-clamp-1">{assessment.title}</h3>
                    <p className="text-xs text-slate-500 font-medium">{assessment.type}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 mb-4 mt-4">
                <div className="text-xs text-slate-700 font-medium mb-1 line-clamp-1">
                  {assessment.drive.college.name}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Calendar size={12} className="text-slate-400" />
                  {assessment.date}
                </div>
              </div>

              <div className="flex justify-end">
                <span className={`px-2 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider ${STATUS_COLOR[assessment.status] || 'bg-slate-100 text-slate-600'}`}>
                  {assessment.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Schedule Assessment</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Campus Drive</label>
                <select required value={form.driveId} onChange={e => setForm({...form, driveId: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                  {drives.map(d => (
                    <option key={d.id} value={d.id}>{d.college.name} ({d.date})</option>
                  ))}
                  {drives.length === 0 && <option value="">No drives available</option>}
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assessment Title</label>
                <input required value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Initial Screening Test" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assessment Type</label>
                  <select required value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                    <option value="Aptitude Test">Aptitude Test</option>
                    <option value="Technical Round">Technical Round</option>
                    <option value="HR Interview">HR Interview</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input required type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select required value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="Upcoming">Upcoming</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading || drives.length === 0} className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50">
                  {loading ? "Scheduling..." : "Schedule Assessment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
