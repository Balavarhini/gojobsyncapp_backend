'use client';

import React, { useState, useEffect } from 'react';
import { Plus, X, Trash2, Edit2, Tag, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

type Release = {
  id: string;
  projectId: string | null;
  version: string;
  notes: string | null;
  status: string;
  releaseDate: string | null;
  project: { name: string } | null;
};

export default function Releases() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [projects, setProjects] = useState<{id: string, name: string}[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRelease, setNewRelease] = useState({ id: '', version: '', notes: '', status: 'planned', projectId: '', releaseDate: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchReleases();
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/tech/projects');
      if (res.ok) setProjects(await res.json());
    } catch (e) {}
  };

  const fetchReleases = async () => {
    try {
      const res = await fetch('/api/tech/releases');
      if (res.ok) setReleases(await res.json());
    } catch (error) {
      toast.error('Failed to load releases');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRelease.version) return toast.error('Version is required');
    
    setIsSubmitting(true);
    try {
      const isEditing = !!newRelease.id;
      const url = isEditing ? `/api/tech/releases/${newRelease.id}` : '/api/tech/releases';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRelease)
      });
      if (!res.ok) throw new Error('Failed');
      toast.success(isEditing ? 'Release updated' : 'Release created');
      setNewRelease({ id: '', version: '', notes: '', status: 'planned', projectId: '', releaseDate: '' });
      setIsModalOpen(false);
      fetchReleases();
    } catch (error) {
      toast.error('Failed to save release');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this release?')) return;
    try {
      const res = await fetch(`/api/tech/releases/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      toast.success('Release deleted');
      fetchReleases();
    } catch (error) {
      toast.error('Failed to delete release');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'released':
        return <span className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-0.5 rounded">Released</span>;
      case 'in_progress':
        return <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded">In Progress</span>;
      case 'delayed':
        return <span className="bg-red-100 text-red-800 text-xs font-semibold px-2.5 py-0.5 rounded">Delayed</span>;
      default:
        return <span className="bg-gray-100 text-gray-800 text-xs font-semibold px-2.5 py-0.5 rounded">Planned</span>;
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-semibold text-slate-800">Software Releases</h2>
        <button onClick={() => { setNewRelease({ id: '', version: '', notes: '', status: 'planned', projectId: '', releaseDate: '' }); setIsModalOpen(true); }} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Plus size={16} /> New Release
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {releases.map(release => (
          <div key={release.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 relative group">
            <div className="absolute top-4 right-4 hidden group-hover:flex items-center gap-2">
              <button onClick={() => { setNewRelease({ id: release.id, version: release.version, notes: release.notes || '', status: release.status, projectId: release.projectId || '', releaseDate: release.releaseDate ? new Date(release.releaseDate).toISOString().split('T')[0] : '' }); setIsModalOpen(true); }} className="text-gray-400 hover:text-blue-600 transition-colors">
                <Edit2 size={16} />
              </button>
              <button onClick={() => handleDelete(release.id)} className="text-gray-400 hover:text-red-600 transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
            
            <div className="flex items-center gap-2 mb-3">
              <Tag size={18} className="text-purple-600" />
              <h3 className="text-lg font-bold text-gray-900">{release.version}</h3>
            </div>
            
            <div className="mb-4">
              {getStatusBadge(release.status)}
            </div>
            
            <div className="text-sm text-gray-600 mb-4 line-clamp-2 min-h-[40px]">
              {release.notes || 'No release notes provided.'}
            </div>
            
            <div className="flex flex-col gap-2 pt-4 border-t border-gray-100">
              <div className="flex justify-between text-xs text-gray-500">
                <span className="font-semibold text-gray-700">Project</span>
                <span>{release.project?.name || 'Unassigned'}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span className="font-semibold text-gray-700">Release Date</span>
                <span className="flex items-center gap-1">
                  <Calendar size={12} />
                  {release.releaseDate ? new Date(release.releaseDate).toLocaleDateString() : 'TBD'}
                </span>
              </div>
            </div>
          </div>
        ))}
        {releases.length === 0 && (
          <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-300">
            No releases found. Create one to get started.
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-xl font-semibold text-slate-800">{newRelease.id ? 'Edit Release' : 'Add Release'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateRelease} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Version (e.g. v1.2.0)</label>
                <input
                  type="text"
                  required
                  value={newRelease.version}
                  onChange={(e) => setNewRelease({ ...newRelease, version: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Project</label>
                <select
                  value={newRelease.projectId}
                  onChange={(e) => setNewRelease({ ...newRelease, projectId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none"
                >
                  <option value="">No Project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Release Date</label>
                <input
                  type="date"
                  value={newRelease.releaseDate}
                  onChange={(e) => setNewRelease({ ...newRelease, releaseDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={newRelease.status}
                  onChange={(e) => setNewRelease({ ...newRelease, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none"
                >
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="released">Released</option>
                  <option value="delayed">Delayed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Release Notes</label>
                <textarea
                  value={newRelease.notes}
                  onChange={(e) => setNewRelease({ ...newRelease, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2 focus:ring-2 focus:ring-purple-500 outline-none min-h-[80px]"
                ></textarea>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg disabled:opacity-50">
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
