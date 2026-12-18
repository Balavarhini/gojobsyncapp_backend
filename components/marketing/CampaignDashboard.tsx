'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Megaphone, Search, BarChart2, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

type Campaign = {
  id: string;
  title: string;
  type: string;
  platform: string | null;
  budget: number;
  spent: number;
  status: string;
  _count: {
    contentTasks: number;
  };
};

export default function CampaignDashboard() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/marketing/campaigns');
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data);
      }
    } catch (error) {
      toast.error('Failed to fetch campaigns');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'planned': return <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Planned</span>;
      case 'active': return <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Active</span>;
      case 'paused': return <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Paused</span>;
      case 'completed': return <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider">Completed</span>;
      default: return null;
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center">Loading Campaigns...</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {campaigns.map((campaign) => (
        <div key={campaign.id} className="group flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden transition-all hover:shadow-md hover:border-pink-300">
          <div className="p-5 flex-1">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-50 text-pink-600">
                  <Megaphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 truncate max-w-[150px]">{campaign.title}</h3>
                  <div className="flex items-center text-xs text-gray-500 mt-0.5 capitalize">
                    {campaign.platform || campaign.type.replace('_', ' ')}
                  </div>
                </div>
              </div>
              
              {getStatusBadge(campaign.status)}
            </div>
            
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-gray-50 p-3 border border-gray-100">
                <div className="flex items-center text-xs font-medium text-gray-500 mb-1">
                  <DollarSign className="h-3 w-3 mr-1" /> Budget
                </div>
                <div className="text-lg font-bold text-gray-900">₹{campaign.budget.toLocaleString()}</div>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 border border-gray-100">
                <div className="flex items-center text-xs font-medium text-gray-500 mb-1">
                  <TrendingUp className="h-3 w-3 mr-1" /> Spent
                </div>
                <div className="text-lg font-bold text-gray-900">₹{campaign.spent.toLocaleString()}</div>
              </div>
            </div>
            
            {campaign.budget > 0 && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Spend Progress</span>
                  <span>{Math.round((campaign.spent / campaign.budget) * 100)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div 
                    className="bg-pink-500 h-1.5 rounded-full" 
                    style={{ width: `${Math.min((campaign.spent / campaign.budget) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex border-t border-gray-100 bg-gray-50 p-4 justify-between items-center">
            <div className="flex items-center text-sm text-gray-600 font-medium">
              <BarChart2 className="mr-1.5 h-4 w-4 text-gray-400" />
              {campaign._count.contentTasks} Content Tasks
            </div>
            
            <Link 
              href={`/superadmin-erp/marketing/content/${campaign.id}`}
              className="text-sm font-semibold text-pink-600 hover:text-pink-800 transition-colors"
            >
              View Content &rarr;
            </Link>
          </div>
        </div>
      ))}

      {campaigns.length === 0 && (
        <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-200 rounded-xl bg-white">
          <Megaphone className="mx-auto h-10 w-10 text-gray-300" />
          <h3 className="mt-3 text-sm font-semibold text-gray-900">No campaigns found</h3>
          <p className="mt-1 text-sm text-gray-500">Create a marketing campaign to start tracking budget and content.</p>
        </div>
      )}
    </div>
  );
}
