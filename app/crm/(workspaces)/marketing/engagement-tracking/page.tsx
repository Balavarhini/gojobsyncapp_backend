'use client';

import { useState, useEffect } from 'react';
import { Heart, RefreshCw, Loader2 } from 'lucide-react';

const PLATFORM_COLORS: Record<string, string> = {
  'Instagram': 'bg-pink-500',
  'LinkedIn': 'bg-blue-600',
  'Twitter/X': 'bg-sky-500',
  'Facebook': 'bg-indigo-600',
  'YouTube': 'bg-red-500',
};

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

export default function EngagementTrackingPage() {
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
        // Ensure all default platforms exist in the state, even if they aren't in the DB yet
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

  const saveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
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
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Engagement Tracking</h1>
          <p className="text-gray-500">Monitor likes, comments, shares, and engagement rates across platforms.</p>
        </div>
        <button
          onClick={fetchMetrics}
          className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-xl font-medium transition-colors"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {metrics.map(p => {
          const isEditing = editingPlatform === p.platform;
          const engagementRate = p.followers > 0 
            ? (((p.likes + p.comments + p.shares) / p.followers) * 100).toFixed(1) + '%'
            : '0.0%';

          return (
            <div key={p.platform} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className={`${PLATFORM_COLORS[p.platform] || 'bg-slate-500'} h-1.5 w-full`} />
              
              {isEditing ? (
                <form onSubmit={saveMetrics} className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-slate-800">Update {p.platform}</h3>
                  </div>
                  
                  <div className="space-y-3 flex-1">
                    <div>
                      <label className="text-xs text-slate-500 font-semibold uppercase">Followers</label>
                      <input 
                        type="number" 
                        value={editForm.followers} 
                        onChange={e => setEditForm({...editForm, followers: parseInt(e.target.value) || 0})}
                        className="w-full mt-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-xs text-slate-500 font-semibold uppercase">Likes</label>
                        <input 
                          type="number" 
                          value={editForm.likes} 
                          onChange={e => setEditForm({...editForm, likes: parseInt(e.target.value) || 0})}
                          className="w-full mt-1 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 font-semibold uppercase">Comments</label>
                        <input 
                          type="number" 
                          value={editForm.comments} 
                          onChange={e => setEditForm({...editForm, comments: parseInt(e.target.value) || 0})}
                          className="w-full mt-1 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 font-semibold uppercase">Shares</label>
                        <input 
                          type="number" 
                          value={editForm.shares} 
                          onChange={e => setEditForm({...editForm, shares: parseInt(e.target.value) || 0})}
                          className="w-full mt-1 px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => setEditingPlatform(null)} className="flex-1 py-2 text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
                      Cancel
                    </button>
                    <button type="submit" disabled={isSubmitting} className="flex-1 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
                      {isSubmitting ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-slate-800">{p.platform}</h3>
                    <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full font-semibold">{engagementRate} rate</span>
                  </div>
                  
                  <div className="flex-1">
                    <p className="text-3xl font-bold text-slate-800 mb-1">{formatNumber(p.followers)}</p>
                    <p className="text-xs text-slate-400 mb-6">Total Followers</p>
                    
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                        <p className="text-sm font-bold text-slate-800">{formatNumber(p.likes)}</p>
                        <p className="text-[10px] text-slate-400 font-medium">Likes</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                        <p className="text-sm font-bold text-slate-800">{formatNumber(p.comments)}</p>
                        <p className="text-[10px] text-slate-400 font-medium">Comments</p>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-2 border border-slate-100">
                        <p className="text-sm font-bold text-slate-800">{formatNumber(p.shares)}</p>
                        <p className="text-[10px] text-slate-400 font-medium">Shares</p>
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => startEditing(p)}
                    className="w-full mt-4 py-2 border border-slate-200 text-slate-600 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Update Metrics
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
