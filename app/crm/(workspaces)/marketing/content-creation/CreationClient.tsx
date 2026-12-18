"use client";
import { useState } from "react";
import { PenLine, Plus, X, Trash2 } from "lucide-react";
import { addContentItem, deleteContentItem } from "./actions";

const STATUS_COLOR: Record<string, string> = {
  Approved: "bg-emerald-100 text-emerald-700",
  "In Review": "bg-yellow-100 text-yellow-700",
  Draft: "bg-slate-100 text-slate-600",
};

export default function CreationClient({ items }: { items: any[] }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ title: "", type: "Web Copy", words: 0, status: "Draft" });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await addContentItem(form);
    setLoading(false);
    setShowAddModal(false);
    setForm({ title: "", type: "Web Copy", words: 0, status: "Draft" });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this content item?")) {
      await deleteContentItem(id);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Creation</h1>
          <p className="text-gray-500">Manage all copywriting and content creation tasks.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-violet-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-violet-700 transition"
        >
          <Plus size={16} /> Add Content
        </button>
      </div>
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <PenLine size={18} className="text-violet-500" />
          <h2 className="text-base font-semibold text-slate-800">Content Items</h2>
        </div>
        {items.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">No content items found. Add one!</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors group">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-500 flex items-center justify-center shrink-0">
                    <PenLine size={14} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.type} · {item.words} words</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLOR[item.status] || 'bg-slate-100 text-slate-600'}`}>{item.status}</span>
                  <button 
                    onClick={() => handleDelete(item.id)} 
                    className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Add Content Task</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                <input required value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-violet-500 outline-none" placeholder="e.g. Homepage Hero Headline" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                  <select required value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-violet-500 outline-none">
                    <option value="Web Copy">Web Copy</option>
                    <option value="Email">Email</option>
                    <option value="Template">Template</option>
                    <option value="Ad Copy">Ad Copy</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Words (Approx)</label>
                  <input required type="number" value={form.words} onChange={e => setForm({...form, words: parseInt(e.target.value) || 0})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-violet-500 outline-none" placeholder="e.g. 120" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select required value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-violet-500 outline-none">
                  <option value="Draft">Draft</option>
                  <option value="In Review">In Review</option>
                  <option value="Approved">Approved</option>
                </select>
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading} className="px-4 py-2 text-sm font-semibold text-white bg-violet-600 hover:bg-violet-700 rounded-lg disabled:opacity-50">
                  {loading ? "Adding..." : "Add Content"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
