'use client';

import React, { useState, useEffect } from 'react';
import { Database, AlertTriangle, Users, Building, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

export default function DataQualityDashboard() {
  const [stats, setStats] = useState({
    totalCandidates: 0,
    totalEmployers: 0,
    incompleteProfiles: 0,
    totalDuplicates: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/tech/data-quality/stats');
      if (res.ok) setStats(await res.json());
    } catch (error) {
      toast.error('Failed to load data quality stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
              <Users size={24} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-500">Total Candidates</h3>
              <p className="text-2xl font-bold text-slate-800">{stats.totalCandidates}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="bg-purple-100 p-3 rounded-xl text-purple-600">
              <Building size={24} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-500">Total Employers</h3>
              <p className="text-2xl font-bold text-slate-800">{stats.totalEmployers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-orange-500">
          <div className="flex items-center gap-4 mb-4">
            <div className="bg-orange-100 p-3 rounded-xl text-orange-600">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-500">Incomplete Profiles</h3>
              <p className="text-2xl font-bold text-slate-800">{stats.incompleteProfiles}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm border-l-4 border-l-red-500">
          <div className="flex items-center gap-4 mb-4">
            <div className="bg-red-100 p-3 rounded-xl text-red-600">
              <Database size={24} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-slate-500">Total Duplicates</h3>
              <p className="text-2xl font-bold text-slate-800">{stats.totalDuplicates}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center py-16">
        <Activity size={48} className="text-green-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">System Health is Normal</h2>
        <p className="text-slate-500 max-w-md">
          The database is actively being monitored. Use the <strong className="text-slate-700">Data Operations</strong> and <strong className="text-slate-700">Duplicate Management</strong> tabs on the left to resolve any flagged issues.
        </p>
      </div>
    </div>
  );
}
