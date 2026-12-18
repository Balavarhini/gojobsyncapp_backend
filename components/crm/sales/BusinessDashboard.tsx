'use client';

import React, { useState, useEffect } from 'react';
import { Users, Building2, Target, TrendingUp, Briefcase } from 'lucide-react';
import toast from 'react-hot-toast';

export default function BusinessDashboard() {
  const [metrics, setMetrics] = useState({
    totalLeads: 0,
    newLeads30Days: 0,
    interestedLeads: 0,
    conversionRate: "0.0",
    totalSalesReps: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/sales/dashboard');
      if (!res.ok) throw new Error('Failed to fetch dashboard metrics');
      const data = await res.json();
      setMetrics(data.metrics);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Total Leads', value: metrics.totalLeads, icon: Building2, color: 'bg-blue-500', trend: `+${metrics.newLeads30Days} this month` },
    { label: 'Interested Leads', value: metrics.interestedLeads, icon: Target, color: 'bg-green-500', trend: 'High intent' },
    { label: 'Conversion Rate', value: `${metrics.conversionRate}%`, icon: TrendingUp, color: 'bg-indigo-500', trend: 'Interested / Total' },
    { label: 'Active Sales Reps', value: metrics.totalSalesReps, icon: Users, color: 'bg-orange-500', trend: 'Across all teams' },
  ];

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white ${stat.color}`}>
                <stat.icon size={24} />
              </div>
              <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                All Time
              </span>
            </div>
            
            <div className="mt-auto">
              <p className="text-sm font-medium text-slate-500 mb-1">{stat.label}</p>
              {loading ? (
                <div className="h-8 w-24 bg-slate-200 rounded animate-pulse mb-2"></div>
              ) : (
                <h3 className="text-3xl font-bold text-slate-800 mb-2">{stat.value}</h3>
              )}
              <p className="text-sm text-slate-500 flex items-center gap-1">
                {stat.trend}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions / Getting Started */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Quick Insights</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-indigo-50 rounded-xl p-6 border border-indigo-100">
            <h4 className="font-semibold text-indigo-900 mb-2 flex items-center gap-2">
              <TrendingUp size={18} /> Lead Velocity
            </h4>
            <p className="text-sm text-indigo-700">
              You've added <strong>{metrics.newLeads30Days}</strong> new leads in the last 30 days. Maintain this momentum to build a strong pipeline.
            </p>
          </div>
          <div className="bg-green-50 rounded-xl p-6 border border-green-100">
            <h4 className="font-semibold text-green-900 mb-2 flex items-center gap-2">
              <Target size={18} /> Conversion Focus
            </h4>
            <p className="text-sm text-green-700">
              Currently, <strong>{metrics.interestedLeads}</strong> leads are marked as 'Interested'. Focus your sales reps on these high-intent prospects.
            </p>
          </div>
          <div className="bg-orange-50 rounded-xl p-6 border border-orange-100">
            <h4 className="font-semibold text-orange-900 mb-2 flex items-center gap-2">
              <Users size={18} /> Team Capacity
            </h4>
            <p className="text-sm text-orange-700">
              You have <strong>{metrics.totalSalesReps}</strong> active sales reps. Distribute the {metrics.totalLeads} leads effectively among them to maximize outreach.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
