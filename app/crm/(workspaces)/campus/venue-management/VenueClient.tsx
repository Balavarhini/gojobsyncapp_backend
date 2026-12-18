"use client";
import { useState } from "react";
import { Plus, X, Trash2, MapPin, Users, Lightbulb } from "lucide-react";
import { addVenue, deleteVenue } from "./actions";

const STATUS_COLOR: Record<string, string> = {
  Available: "bg-emerald-100 text-emerald-700",
  Maintenance: "bg-red-100 text-red-700",
  Booked: "bg-blue-100 text-blue-700",
};

export default function VenueClient({ venues, colleges }: { venues: any[], colleges: any[] }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ 
    collegeId: colleges.length > 0 ? colleges[0].id : "", 
    name: "", 
    capacity: 0, 
    facilities: "",
    status: "Available" 
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.collegeId) return alert("Please select a college first.");
    setLoading(true);
    await addVenue(form);
    setLoading(false);
    setShowAddModal(false);
    setForm({ collegeId: colleges.length > 0 ? colleges[0].id : "", name: "", capacity: 0, facilities: "", status: "Available" });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this venue?")) {
      await deleteVenue(id);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Venue Management</h1>
          <p className="text-gray-500">Manage halls and auditoriums available for campus drives.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition"
        >
          <Plus size={16} /> Add Venue
        </button>
      </div>
      
      {venues.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center text-slate-500 text-sm">
          No venues found. Add a venue for your partnered colleges!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {venues.map((venue) => (
            <div key={venue.id} className="group bg-white rounded-2xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-all relative">
              <button 
                onClick={() => handleDelete(venue.id)} 
                className="absolute top-4 right-4 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
              >
                <Trash2 size={16} />
              </button>
              
              <div className="flex items-start justify-between gap-2 mb-4 pr-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 line-clamp-1">{venue.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{venue.college.name}</p>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold shrink-0 ${STATUS_COLOR[venue.status] || 'bg-slate-100 text-slate-600'}`}>
                  {venue.status}
                </span>
              </div>
              
              <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <div className="w-6 h-6 rounded-md bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
                    <Users size={12} />
                  </div>
                  <span>Capacity: <span className="font-medium text-slate-800">{venue.capacity}</span></span>
                </div>
                <div className="flex items-start gap-2 text-sm text-slate-600">
                  <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-500 flex items-center justify-center shrink-0 mt-0.5">
                    <Lightbulb size={12} />
                  </div>
                  <span className="flex-1 text-xs mt-1 text-slate-500 line-clamp-2">{venue.facilities || "No specific facilities listed."}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-semibold text-slate-800">Add Venue</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select College</label>
                <select required value={form.collegeId} onChange={e => setForm({...form, collegeId: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                  {colleges.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  {colleges.length === 0 && <option value="">No colleges available</option>}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Venue Name</label>
                  <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Main Auditorium" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
                  <input required type="number" value={form.capacity} onChange={e => setForm({...form, capacity: parseInt(e.target.value) || 0})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. 500" />
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Facilities</label>
                <input required value={form.facilities} onChange={e => setForm({...form, facilities: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. Projector, AC, PA System" />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                <select required value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                  <option value="Available">Available</option>
                  <option value="Booked">Booked</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={loading || colleges.length === 0} className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50">
                  {loading ? "Adding..." : "Add Venue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
