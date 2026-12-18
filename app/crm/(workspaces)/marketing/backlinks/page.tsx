'use client';

import { useState, useEffect } from 'react';
import { Link as LinkIcon, Plus, Trash2, Loader2, X } from 'lucide-react';

type Backlink = {
  id: string;
  source: string;
  page: string;
  da: number;
  type: 'DoFollow' | 'NoFollow';
  createdAt: string;
};

export default function BacklinksPage() {
  const [backlinks, setBacklinks] = useState<Backlink[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [source, setSource] = useState('');
  const [page, setPage] = useState('');
  const [da, setDa] = useState('');
  const [type, setType] = useState<'DoFollow' | 'NoFollow'>('DoFollow');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchBacklinks();
  }, []);

  const fetchBacklinks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/marketing/backlinks');
      if (res.ok) {
        const data = await res.json();
        setBacklinks(data);
      }
    } catch (error) {
      console.error('Failed to fetch backlinks', error);
    } finally {
      setLoading(false);
    }
  };

  const addBacklink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!source.trim() || !page.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/marketing/backlinks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, page, da, type }),
      });
      if (res.ok) {
        const created = await res.json();
        setBacklinks([created, ...backlinks]);
        setSource('');
        setPage('');
        setDa('');
        setType('DoFollow');
        setShowForm(false);
      }
    } catch (error) {
      console.error('Failed to add backlink', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteBacklink = async (id: string) => {
    if (!confirm('Remove this backlink from tracking?')) return;
    setBacklinks(backlinks.filter(b => b.id !== id));
    try {
      await fetch(`/api/marketing/backlinks/${id}`, { method: 'DELETE' });
    } catch (error) {
      console.error('Failed to delete', error);
      fetchBacklinks();
    }
  };

  // Metrics calculation
  const totalBacklinks = backlinks.length;
  const uniqueDomains = new Set(backlinks.map(b => b.source)).size;
  const avgDa = totalBacklinks > 0 
    ? Math.round(backlinks.reduce((sum, b) => sum + b.da, 0) / totalBacklinks) 
    : 0;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Backlink Tracker</h1>
          <p className="text-gray-500">Manually track external websites linking back to your domain.</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-xl font-medium transition-colors"
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
          {showForm ? 'Cancel' : 'Add Backlink'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col justify-center h-28">
          <p className="text-3xl font-bold text-slate-800">{loading ? '...' : totalBacklinks}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Total Tracked Links</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col justify-center h-28">
          <p className="text-3xl font-bold text-slate-800">{loading ? '...' : uniqueDomains}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Unique Domains</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 text-center flex flex-col justify-center h-28">
          <p className="text-3xl font-bold text-slate-800">{loading ? '...' : avgDa}</p>
          <p className="text-xs text-slate-500 mt-1 font-medium">Average Domain Authority</p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={addBacklink} className="bg-white p-5 rounded-2xl border border-orange-100 shadow-sm grid grid-cols-1 md:grid-cols-5 gap-4 items-end animate-in fade-in slide-in-from-top-4">
          <div className="space-y-1 md:col-span-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Source Domain</label>
            <input 
              type="text"
              value={source}
              onChange={e => setSource(e.target.value)}
              placeholder="e.g. linkedin.com"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>
          <div className="space-y-1 md:col-span-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Target Page URL</label>
            <input 
              type="text"
              value={page}
              onChange={e => setPage(e.target.value)}
              placeholder="e.g. /jobs/chennai"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>
          <div className="space-y-1 md:col-span-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Domain Auth (0-100)</label>
            <input 
              type="number"
              min="0"
              max="100"
              value={da}
              onChange={e => setDa(e.target.value)}
              placeholder="e.g. 92"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              required
            />
          </div>
          <div className="space-y-1 md:col-span-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Link Type</label>
            <select 
              value={type}
              onChange={e => setType(e.target.value as any)}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="DoFollow">DoFollow</option>
              <option value="NoFollow">NoFollow</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <LinkIcon size={18} className="text-orange-500" />
          <h2 className="text-base font-semibold text-slate-800">Tracked Links</h2>
          {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
        </div>
        
        <div className="flex-1 overflow-x-auto">
          {backlinks.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 py-12">
              <LinkIcon size={48} className="text-slate-200 mb-4" />
              <p>No backlinks tracked yet. Click "Add Backlink" to start.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3 text-left font-semibold">Source Domain</th>
                  <th className="px-6 py-3 text-left font-semibold">Linked Page</th>
                  <th className="px-6 py-3 text-center font-semibold">Domain Authority</th>
                  <th className="px-6 py-3 text-center font-semibold">Link Type</th>
                  <th className="px-6 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {backlinks.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 font-medium text-slate-800">{row.source}</td>
                    <td className="px-6 py-4 text-slate-500 text-xs">{row.page}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`font-bold text-sm ${row.da >= 80 ? 'text-emerald-600' : row.da >= 50 ? 'text-blue-600' : 'text-slate-500'}`}>
                        {row.da}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${row.type === 'DoFollow' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                        {row.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => deleteBacklink(row.id)}
                        className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 inline-flex"
                        title="Delete backlink"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
