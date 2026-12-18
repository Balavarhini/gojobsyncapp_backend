'use client';

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import toast from 'react-hot-toast';

export default function ConversionFunnel() {
  const [funnelData, setFunnelData] = useState<any[]>([]);
  const [breakdown, setBreakdown] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/sales/conversion');
      if (!res.ok) throw new Error('Failed to fetch conversion data');
      const data = await res.json();
      setFunnelData(data.funnelData);
      setBreakdown(data.breakdown);
    } catch (error) {
      console.error(error);
      toast.error('Failed to load conversion tracking');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#94a3b8', '#6366f1', '#22c55e']; // Slate for total, Indigo for contacted, Green for interested

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Funnel Chart */}
      <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-6">Conversion Funnel</h3>
        
        <div className="h-[400px] w-full">
          {loading ? (
            <div className="w-full h-full bg-slate-50 rounded-lg animate-pulse flex items-center justify-center">
              <span className="text-slate-400">Loading chart...</span>
            </div>
          ) : funnelData.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-slate-500">
              No conversion data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ top: 20, right: 30, left: 40, bottom: 5 }}
                barSize={40}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="stage" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#475569', fontSize: 14, fontWeight: 500 }} 
                />
                <Tooltip 
                  cursor={{fill: 'transparent'}}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {funnelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Breakdown Metrics */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full">
        <h3 className="text-lg font-semibold text-slate-800 mb-6">Pipeline Breakdown</h3>
        
        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-lg"></div>
            ))}
          </div>
        ) : (
          <div className="space-y-4 flex-1">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-100 flex justify-between items-center">
              <span className="font-medium text-slate-600">Fresh Leads</span>
              <span className="text-xl font-bold text-slate-800">{breakdown.fresh}</span>
            </div>
            <div className="p-4 rounded-lg bg-indigo-50 border border-indigo-100 flex justify-between items-center">
              <span className="font-medium text-indigo-700">Contacted (In Progress)</span>
              <span className="text-xl font-bold text-indigo-900">{breakdown.contacted}</span>
            </div>
            <div className="p-4 rounded-lg bg-green-50 border border-green-100 flex justify-between items-center">
              <span className="font-medium text-green-700">Interested (Converted)</span>
              <span className="text-xl font-bold text-green-900">{breakdown.interested}</span>
            </div>
            <div className="p-4 rounded-lg bg-red-50 border border-red-100 flex justify-between items-center mt-auto">
              <span className="font-medium text-red-700">Not Interested (Lost)</span>
              <span className="text-xl font-bold text-red-900">{breakdown.notInterested}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
