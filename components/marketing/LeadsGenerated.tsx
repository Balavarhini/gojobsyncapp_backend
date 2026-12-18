'use client';

import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, MousePointerClick, Eye, Target, Megaphone, Loader2 } from 'lucide-react';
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
};

export default function LeadsGenerated() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/marketing/campaigns')
      .then(res => res.json())
      .then(data => {
        setCampaigns(data);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Failed to load leads data');
        setLoading(false);
      });
  }, []);

  const totalLeads = campaigns.reduce((sum, c) => sum + (c.leads || 0), 0);
  const totalClicks = campaigns.reduce((sum, c) => sum + (c.clicks || 0), 0);
  const totalImpressions = campaigns.reduce((sum, c) => sum + (c.impressions || 0), 0);
  const avgCPL = totalLeads > 0
    ? campaigns.reduce((sum, c) => sum + (c.spent || 0), 0) / totalLeads
    : 0;

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active': return 'bg-emerald-100 text-emerald-700';
      case 'paused': return 'bg-yellow-100 text-yellow-700';
      case 'completed': return 'bg-blue-100 text-blue-700';
      default: return 'bg-slate-100 text-slate-600';
    }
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
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 bg-pink-50 text-pink-600 rounded-xl">
            <Users size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Leads</p>
            <h3 className="text-2xl font-bold text-slate-800">{totalLeads.toLocaleString()}</h3>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <MousePointerClick size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Clicks</p>
            <h3 className="text-2xl font-bold text-slate-800">{totalClicks.toLocaleString()}</h3>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Eye size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Impressions</p>
            <h3 className="text-2xl font-bold text-slate-800">{totalImpressions.toLocaleString()}</h3>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
            <Target size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Avg. Cost / Lead</p>
            <h3 className="text-2xl font-bold text-slate-800">&#8377;{Math.round(avgCPL).toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {/* Campaign Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <TrendingUp size={18} className="text-pink-500" />
          <h2 className="text-base font-semibold text-slate-800">Leads by Campaign</h2>
        </div>

        {campaigns.length === 0 ? (
          <div className="py-16 text-center">
            <Megaphone className="mx-auto h-10 w-10 text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-600">No campaigns found</p>
            <p className="text-xs text-slate-400 mt-1">Create campaigns to start tracking leads.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3 text-left font-semibold">Campaign</th>
                  <th className="px-6 py-3 text-left font-semibold">Platform</th>
                  <th className="px-6 py-3 text-left font-semibold">Status</th>
                  <th className="px-6 py-3 text-right font-semibold">Leads</th>
                  <th className="px-6 py-3 text-right font-semibold">Clicks</th>
                  <th className="px-6 py-3 text-right font-semibold">Impressions</th>
                  <th className="px-6 py-3 text-right font-semibold">CTR</th>
                  <th className="px-6 py-3 text-right font-semibold">Cost / Lead</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.map(campaign => {
                  const ctr = campaign.impressions > 0
                    ? ((campaign.clicks / campaign.impressions) * 100).toFixed(2)
                    : '0.00';
                  const cpl = campaign.leads > 0
                    ? Math.round(campaign.spent / campaign.leads)
                    : 0;

                  return (
                    <tr key={campaign.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-pink-50 flex items-center justify-center text-pink-500">
                            <Megaphone size={14} />
                          </div>
                          <span className="font-medium text-slate-800 truncate max-w-[160px]">
                            {campaign.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{campaign.platform}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(campaign.status)}`}>
                          {campaign.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-slate-800">
                        {(campaign.leads || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-600">
                        {(campaign.clicks || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-600">
                        {(campaign.impressions || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-600">{ctr}%</td>
                      <td className="px-6 py-4 text-right font-medium text-slate-700">
                        {campaign.leads > 0 ? `&#8377;${cpl.toLocaleString()}` : '&#8212;'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
