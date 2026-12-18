"use client";
import { useState } from "react";
import { Lightbulb, Plus, X, Trash2 } from "lucide-react";
import { addIdea, deleteIdea } from "./actions";

const PRIORITY_COLOR: Record<string, string> = {
  High: "bg-red-100 text-red-600",
  Medium: "bg-orange-100 text-orange-600",
  Low: "bg-slate-100 text-slate-500",
};

const CATEGORY_COLOR: Record<string, string> = {
  Video: "bg-pink-100 text-pink-700",
  Social: "bg-blue-100 text-blue-700",
  Blog: "bg-violet-100 text-violet-700",
  Newsletter: "bg-emerald-100 text-emerald-700",
};

export default function IdeasClient({ ideas }: { ideas: any[] }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ idea: "", category: "Social", priority: "Medium" });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await addIdea(form);
    setLoading(false);
    setShowAddModal(false);
    setForm({ idea: "", category: "Social", priority: "Medium" });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this idea?")) {
      await deleteIdea(id);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Ideas</h1>
          <p className="text-gray-500">Brainstorm and manage your content idea backlog.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-yellow-600 transition"
        >
          <Plus size={16} /> Add Idea
        </button>
      </div>
      
      {ideas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-slate-500 text-sm">
          No ideas found. Add one!
        </div>
      ) : (
        <div className="space-y-3">
          {ideas.map((item) => (
            <div key={item.id} className="group bg-white rounded-xl border border-slate-200 shadow-sm px-5 py-4 flex items-center gap-4 hover:shadow-md hover:border-violet-200 transition-all relative">
              <div className="w-9 h-9 rounded-xl bg-yellow-50 text-yellow-500 flex items-center justify-center shrink-0">
                <Lightbulb size={16} />
              </div>
              <p className="text-sm font-medium text-slate-800 flex-1">{item.idea}</p>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${CATEGORY_COLOR[item.category] || 'bg-slate-100 text-slate-700'}`}>{item.category}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${PRIORITY_COLOR[item.priority] || 'bg-slate-100 text-slate-500'}`}>{item.priority}</span>
              </div>
              <button 
                onClick={() => handleDelete(item.id)} 
                className="ml-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Add New Idea</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Idea Description</label>
                <textarea required rows={3} value={form.idea} onChange={e => setForm({...form, idea: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none" placeholder="e.g. 'A Day in the Life' reel series" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select required value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none">
                    <option value="Social">Social</option>
                    <option value="Video">Video</option>
                    <option value="Blog">Blog</option>
                    <option value="Newsletter">Newsletter</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select required value={form.priority} onChange={e => setForm({...form, priority: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none">
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading} className="px-4 py-2 text-sm font-semibold text-white bg-yellow-500 hover:bg-yellow-600 rounded-lg disabled:opacity-50">
                  {loading ? "Adding..." : "Add Idea"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
