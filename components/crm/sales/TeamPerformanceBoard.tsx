'use client';

import React, { useState, useEffect } from 'react';
import { Trophy, TrendingUp, Target, UserCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';

type RepPerformance = {
  id: string;
  name: string;
  designation: string;
  avatar: string | null;
  metrics: {
    totalAssigned: number;
    contacted: number;
    interested: number;
    conversionRate: string;
  };
};

export default function TeamPerformanceBoard() {
  const [team, setTeam] = useState<RepPerformance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/sales/performance');
      if (!res.ok) throw new Error('Failed to fetch team performance');
      const data = await res.json();
      setTeam(data.data);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load team performance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-4 md:p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-orange-100 p-2 rounded-lg text-orange-600">
            <Trophy size={20} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Sales Leaderboard</h3>
            <p className="text-sm text-slate-500">Ranked by interested leads and conversion rate</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-white border-b border-slate-100 text-slate-500 font-medium uppercase text-xs tracking-wider">
            <tr>
              <th className="px-6 py-4">Rank</th>
              <th className="px-6 py-4">Sales Representative</th>
              <th className="px-6 py-4 text-center">Leads Assigned</th>
              <th className="px-6 py-4 text-center">Contacted</th>
              <th className="px-6 py-4 text-center">Interested (Won)</th>
              <th className="px-6 py-4 text-right">Conversion %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              [...Array(4)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-6 py-4"><div className="w-6 h-6 bg-slate-200 rounded-full"></div></td>
                  <td className="px-6 py-4 flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-200 rounded-full"></div>
                    <div><div className="w-32 h-4 bg-slate-200 rounded mb-1"></div><div className="w-20 h-3 bg-slate-200 rounded"></div></div>
                  </td>
                  <td className="px-6 py-4"><div className="w-12 h-4 bg-slate-200 rounded mx-auto"></div></td>
                  <td className="px-6 py-4"><div className="w-12 h-4 bg-slate-200 rounded mx-auto"></div></td>
                  <td className="px-6 py-4"><div className="w-12 h-4 bg-slate-200 rounded mx-auto"></div></td>
                  <td className="px-6 py-4"><div className="w-16 h-4 bg-slate-200 rounded ml-auto"></div></td>
                </tr>
              ))
            ) : team.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                  No team performance data available.
                </td>
              </tr>
            ) : (
              team.map((rep, index) => (
                <tr key={rep.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    {index === 0 ? (
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-yellow-100 text-yellow-600 font-bold">1</span>
                    ) : index === 1 ? (
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-200 text-slate-600 font-bold">2</span>
                    ) : index === 2 ? (
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold">3</span>
                    ) : (
                      <span className="flex items-center justify-center w-8 h-8 rounded-full text-slate-400 font-medium">{index + 1}</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {rep.avatar ? (
                        <Image src={rep.avatar} alt={rep.name} width={40} height={40} className="rounded-full object-cover border border-slate-200" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                          <UserCircle size={24} />
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-slate-900">{rep.name}</div>
                        <div className="text-xs text-slate-500">{rep.designation}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center font-medium text-slate-600">
                    {rep.metrics.totalAssigned}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full text-xs font-medium">
                      {rep.metrics.contacted}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 border border-green-100 px-2.5 py-1 rounded-full text-xs font-bold">
                      {rep.metrics.interested}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="font-bold text-slate-800">{rep.metrics.conversionRate}%</span>
                      {parseFloat(rep.metrics.conversionRate) > 15 ? (
                        <TrendingUp size={16} className="text-green-500" />
                      ) : (
                        <Target size={16} className="text-slate-400" />
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
