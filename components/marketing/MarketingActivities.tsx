'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity, Megaphone, MousePointerClick, Eye, TrendingUp,
  CheckCircle2, PauseCircle, Clock, XCircle, Loader2, BarChart2
} from 'lucide-react';
import toast from 'react-hot-toast';

type Campaign = {
  id: string;
  name: string;
  platform: string;
  status: string;
  leads: number;
  clicks: number;
  impressions: number;
  spent: number;
  budget: number;
  startDate: string;
  endDate: string | null;
};

const STATUS_META: Record<string, { icon: React.ReactNode; color: string; bg: string }> = {
  active:    { icon: <CheckCircle2 size={14} />, color: 'text-emerald-700', bg: 'bg-emerald-100' },
  paused:    { icon: <PauseCircle   size={14} />, color: 'text-yellow-700',  bg: 'bg-yellow-100'  },
  planned:   { icon: <Clock         size={14} />, color: 'text-blue-700',    bg: 'bg-blue-100'    },
  completed: { icon: <XCircle       size={14} />, color: 'text-slate-600',   bg: 'bg-slate-100'   },
};

export default function MarketingActivities() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'paused' | 'planned' | 'completed'>('all');

  useEffect(() => {
    fetch('/api/marketing/campaigns')
      .then(res => res.json())
      .then(data => { setCampaigns(data); setLoading(false); })
      .catch(() => { toast.error('Failed to load activities'); setLoading(false); });
  }, []);

  const filtered = filter === 'all'
    ? campaigns
    : campaigns.filter(c => c.status?.toLowerCase() === filter);

  const counts = {
    all: campaigns.length,
    active: campaigns.filter(c => c.status?.toLowerCase() === 'active').length,
    paused: campaigns.filter(c => c.status?.toLowerCase() === 'paused').length,
    planned: campaigns.filter(c => c.status?.toLowerCase() === 'planned').length,
    completed: campaigns.filter(c => c.status?.toLowerCase() === 'completed').length,
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-pink-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active', key: 'active',    icon: <CheckCircle2 size={20} />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Paused', key: 'paused',    icon: <PauseCircle  size={20} />, color: 'text-yellow-600',  bg: 'bg-yellow-50'  },
          { label: 'Planned', key: 'planned',  icon: <Clock        size={20} />, color: 'text-blue-600',    bg: 'bg-blue-50'    },
          { label: 'Completed', key: 'completed', icon: <BarChart2 size={20} />, color: 'text-slate-600',   bg: 'bg-slate-100'  },
        ].map(({ label, key, icon, color, bg }) => (
          <button
            key={key}
            onClick={() => setFilter(key as typeof filter)}
            className={`flex items-center gap-4 bg-white rounded-2xl border p-5 shadow-sm text-left transition-all ${
              filter === key ? 'border-pink-400 ring-1 ring-pink-300' : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className={`p-2.5 rounded-xl ${bg} ${color}`}>{icon}</div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-slate-800">{counts[key as keyof typeof counts]}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 flex-wrap">
        {(['all', 'active', 'paused', 'planned', 'completed'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${
              filter === tab
                ? 'bg-pink-600 text-white shadow'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-pink-300 hover:text-pink-600'
            }`}
          >
            {tab === 'all' ? `All (${counts.all})` : `${tab.charAt(0).toUpperCase() + tab.slice(1)} (${counts[tab]})`}
          </button>
        ))}
      </div>

      {/* Activity Cards */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-dashed border-slate-200">
          <Activity className="mx-auto h-10 w-10 text-slate-300 mb-3" />
          <p className="text-sm font-medium text-slate-600">No activities match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(campaign => {
            const meta = STATUS_META[campaign.status?.toLowerCase()] ?? STATUS_META.completed;
            const budgetUsed = campaign.budget > 0
              ? Math.min((campaign.spent / campaign.budget) * 100, 100)
              : 0;
            const ctr = campaign.impressions > 0
              ? ((campaign.clicks / campaign.impressions) * 100).toFixed(2)
              : '0.00';

            return (
              <div
                key={campaign.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-pink-200 transition-all overflow-hidden"
              >
                {/* Card Header */}
                <div className="p-5 pb-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-500 flex items-center justify-center shrink-0">
                        <Megaphone size={16} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-800 truncate">{campaign.name}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">{campaign.platform}</p>
                      </div>
                    </div>
                    <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold shrink-0 ${meta.bg} ${meta.color}`}>
                      {meta.icon}
                      <span className="capitalize">{campaign.status}</span>
                    </span>
                  </div>

                  {/* Metrics Row */}
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-center">
                      <div className="flex items-center justify-center text-slate-400 mb-1">
                        <TrendingUp size={12} />
                      </div>
                      <p className="text-base font-bold text-slate-800">{(campaign.leads || 0).toLocaleString()}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Leads</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-center">
                      <div className="flex items-center justify-center text-slate-400 mb-1">
                        <MousePointerClick size={12} />
                      </div>
                      <p className="text-base font-bold text-slate-800">{(campaign.clicks || 0).toLocaleString()}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Clicks</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-center">
                      <div className="flex items-center justify-center text-slate-400 mb-1">
                        <Eye size={12} />
                      </div>
                      <p className="text-base font-bold text-slate-800">
                        {campaign.impressions >= 1000
                          ? `${(campaign.impressions / 1000).toFixed(1)}k`
                          : (campaign.impressions || 0).toLocaleString()}
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">Impr.</p>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 pb-5">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Budget Spent</span>
                    <span className="font-medium">
                      &#8377;{(campaign.spent || 0).toLocaleString()} / &#8377;{(campaign.budget || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${budgetUsed >= 90 ? 'bg-red-400' : 'bg-pink-500'}`}
                      style={{ width: `${budgetUsed}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center mt-3 text-xs text-slate-500">
                    <span>CTR: <span className="font-medium text-slate-700">{ctr}%</span></span>
                    <span>
                      Started: <span className="font-medium text-slate-700">
                        {new Date(campaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
