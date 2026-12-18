'use client';

import React, { useState, useEffect } from 'react';
import { Filter, Loader2, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import toast from 'react-hot-toast';

export default function ConversionAnalytics() {
  const [funnelData, setFunnelData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/marketing/conversion-analytics')
      .then(res => res.json())
      .then(data => {
        setFunnelData(data.funnel || []);
        setLoading(false);
      })
      .catch(() => {
        toast.error('Failed to load analytics');
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="flex justify-center p-12"><Loader2 className="animate-spin text-purple-600" size={32} /></div>;

  const maxCount = Math.max(...funnelData.map(d => d.count), 1);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-purple-100 text-purple-600 p-2.5 rounded-lg">
            <Target size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Conversion Funnel</h2>
            <p className="text-sm text-slate-500">Track candidate journey from registration to selection.</p>
          </div>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Funnel Chart */}
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData} layout="vertical" margin={{ top: 20, right: 30, left: 40, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
              <XAxis type="number" hide />
              <YAxis dataKey="step" type="category" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 13, fontWeight: 500}} width={140} />
              <Tooltip 
                cursor={{fill: '#f8fafc'}}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={40}>
                {funnelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Funnel Stats */}
        <div className="flex flex-col justify-center space-y-6">
          <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Drop-off Analysis</h3>
          
          <div className="space-y-4">
            {funnelData.map((step, index) => {
              const percentage = Math.round((step.count / maxCount) * 100) || 0;
              const prevStep = index > 0 ? funnelData[index - 1].count : step.count;
              const dropOff = index > 0 ? Math.round(((prevStep - step.count) / (prevStep || 1)) * 100) : 0;
              
              return (
                <div key={index} className="flex flex-col gap-1">
                  <div className="flex justify-between items-end">
                    <span className="font-semibold text-slate-700">{step.step}</span>
                    <span className="text-xl font-bold text-slate-900">{step.count.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${percentage}%`, backgroundColor: step.color }} />
                  </div>
                  {index > 0 && (
                    <div className="text-xs text-right text-slate-500 font-medium">
                      {dropOff > 0 ? `▼ ${dropOff}% drop-off from previous step` : 'No drop-off'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
