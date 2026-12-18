'use client';

import { useState, useEffect } from 'react';
import { BarChart2, Loader2, Edit2, X, Save } from 'lucide-react';

type SocialMetric = {
  id?: string;
  platform: string;
  followers: number;
  likes: number;
  comments: number;
  shares: number;
  reach: number;
  impressions: number;
  profileVisits: number;
  linkClicks: number;
  growthRate: string;
};

const DEFAULT_PLATFORMS = ['Instagram', 'LinkedIn', 'Twitter/X', 'Facebook', 'YouTube'];

export default function PlatformPerformancePage() {
  const [metrics, setMetrics] = useState<SocialMetric[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Update mode state
  const [editingPlatform, setEditingPlatform] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<SocialMetric>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/marketing/social-metrics');
      if (res.ok) {
        const data = await res.json();
        // Ensure all default platforms exist in the state
        const fullMetrics = DEFAULT_PLATFORMS.map(p => {
          const existing = data.find((d: any) => d.platform === p);
          return existing || {
            platform: p, followers: 0, likes: 0, comments: 0, shares: 0, 
            reach: 0, impressions: 0, profileVisits: 0, linkClicks: 0, growthRate: '+0.0%'
          };
        });
        setMetrics(fullMetrics);
      }
    } catch (error) {
      console.error('Failed to fetch metrics', error);
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (metric: SocialMetric) => {
    setEditingPlatform(metric.platform);
    setEditForm(metric);
  };

  const saveMetrics = async () => {
    if (!editingPlatform) return;
    setIsSubmitting(true);
    
    try {
      const res = await fetch('/api/marketing/social-metrics', {
        method: 'POST', // POST acts as upsert in our API
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      
      if (res.ok) {
        const updated = await res.json();
        setMetrics(metrics.map(m => m.platform === updated.platform ? updated : m));
        setEditingPlatform(null);
      }
    } catch (error) {
      console.error('Failed to update metrics', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Performance</h1>
          <p className="text-gray-500">Compare reach, impressions, and growth across all social platforms.</p>
        </div>
      </div>
      
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <BarChart2 size={18} className="text-indigo-500" />
          <h2 className="text-base font-semibold text-slate-800">Platform Metrics</h2>
          {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3 text-left font-semibold">Platform</th>
                <th className="px-6 py-3 text-right font-semibold">Reach</th>
                <th className="px-6 py-3 text-right font-semibold">Impressions</th>
                <th className="px-6 py-3 text-right font-semibold">Profile Visits</th>
                <th className="px-6 py-3 text-right font-semibold">Link Clicks</th>
                <th className="px-6 py-3 text-right font-semibold">Growth</th>
                <th className="px-6 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {metrics.map(p => {
                const isEditing = editingPlatform === p.platform;
                
                if (isEditing) {
                  return (
                    <tr key={p.platform} className="bg-blue-50/50">
                      <td className="px-6 py-4 font-semibold text-slate-800">{p.platform}</td>
                      <td className="px-4 py-3">
                        <input type="number" value={editForm.reach} onChange={e => setEditForm({...editForm, reach: parseInt(e.target.value) || 0})} className="w-24 text-right px-2 py-1 rounded border border-slate-200" />
                      </td>
                      <td className="px-4 py-3">
                        <input type="number" value={editForm.impressions} onChange={e => setEditForm({...editForm, impressions: parseInt(e.target.value) || 0})} className="w-24 text-right px-2 py-1 rounded border border-slate-200" />
                      </td>
                      <td className="px-4 py-3">
                        <input type="number" value={editForm.profileVisits} onChange={e => setEditForm({...editForm, profileVisits: parseInt(e.target.value) || 0})} className="w-24 text-right px-2 py-1 rounded border border-slate-200" />
                      </td>
                      <td className="px-4 py-3">
                        <input type="number" value={editForm.linkClicks} onChange={e => setEditForm({...editForm, linkClicks: parseInt(e.target.value) || 0})} className="w-24 text-right px-2 py-1 rounded border border-slate-200" />
                      </td>
                      <td className="px-4 py-3">
                        <input type="text" value={editForm.growthRate} onChange={e => setEditForm({...editForm, growthRate: e.target.value})} className="w-20 text-right px-2 py-1 rounded border border-slate-200" />
                      </td>
                      <td className="px-6 py-3 text-right space-x-2">
                        <button onClick={() => setEditingPlatform(null)} className="p-1.5 text-slate-400 hover:bg-slate-200 rounded">
                          <X size={16} />
                        </button>
                        <button onClick={saveMetrics} disabled={isSubmitting} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded">
                          <Save size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                }
                
                const isPositiveGrowth = p.growthRate.includes('+');

                return (
                  <tr key={p.platform} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 font-semibold text-slate-800">{p.platform}</td>
                    <td className="px-6 py-4 text-right text-slate-600">{formatNumber(p.reach)}</td>
                    <td className="px-6 py-4 text-right text-slate-600">{formatNumber(p.impressions)}</td>
                    <td className="px-6 py-4 text-right text-slate-600">{formatNumber(p.profileVisits)}</td>
                    <td className="px-6 py-4 text-right text-slate-600">{formatNumber(p.linkClicks)}</td>
                    <td className={`px-6 py-4 text-right font-semibold ${isPositiveGrowth ? 'text-emerald-600' : 'text-red-500'}`}>
                      {p.growthRate}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => startEditing(p)}
                        className="p-1.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 inline-flex"
                        title="Edit metrics"
                      >
                        <Edit2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
