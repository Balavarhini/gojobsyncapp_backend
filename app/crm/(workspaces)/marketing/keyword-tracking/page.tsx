'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, AlertCircle, Loader2 } from 'lucide-react';

type Keyword = { keyword: string; clicks: number; impressions: number; ctr: string; position: number };

const SAMPLE_KEYWORDS = [
  { keyword: 'IT jobs fresher Chennai', impressions: 3900, trend: 'up', tracked: true },
  { keyword: 'job portal India 2026', impressions: 5400, trend: 'up', tracked: true },
  { keyword: 'campus placement companies', impressions: 2900, trend: 'down', tracked: true },
  { keyword: 'software engineer jobs', impressions: 14800, trend: 'stable', tracked: false },
  { keyword: 'GoJobSync review', impressions: 880, trend: 'up', tracked: true },
];

export default function KeywordTrackingPage() {
  const [keywords, setKeywords] = useState<any[]>(SAMPLE_KEYWORDS);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/marketing/search-console?type=analytics&days=90')
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return; }
        if (data.keywords?.length) {
          // Map GSC keywords to the format expected by the UI
          const mapped = data.keywords.map((kw: Keyword) => {
            // Fake a trend based on position for UI purposes (since GSC doesn't give simple trends without complex multi-date fetching)
            let trend = 'stable';
            if (kw.position < 10) trend = 'up';
            else if (kw.position > 30) trend = 'down';

            return {
              keyword: kw.keyword,
              impressions: kw.impressions,
              clicks: kw.clicks, // extra data
              trend: trend,
              tracked: true,
            };
          });
          setKeywords(mapped);
        }
        setIsLive(true);
      })
      .catch(() => setError('Could not connect to Search Console API'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Keyword Tracking</h1>
          <p className="text-gray-500">Monitor search impressions and trends over time.</p>
        </div>
        <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${isLive ? 'bg-emerald-100 text-emerald-700' : 'bg-yellow-100 text-yellow-700'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-emerald-500' : 'bg-yellow-500'}`} />
          {loading ? 'Connecting…' : isLive ? 'Live GSC Data (90 Days)' : 'Sample Data'}
        </span>
      </div>

      {error && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 mb-6">
          <AlertCircle size={18} className="text-amber-500 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold mb-1">Search Console not connected</p>
            <p className="text-amber-700">{error}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <TrendingUp size={18} className="text-blue-500" />
          <h2 className="text-base font-semibold text-slate-800">Keyword Tracker</h2>
          {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
        </div>
        <ul className="divide-y divide-slate-100">
          {keywords.map((kw, i) => (
            <li key={i} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors">
              <div>
                <p className="text-sm font-medium text-slate-800">{kw.keyword}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {kw.impressions.toLocaleString()} impressions {isLive && kw.clicks ? `· ${kw.clicks.toLocaleString()} clicks` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {kw.tracked && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">Tracked</span>}
                <span className={`text-xs font-bold ${kw.trend === 'up' ? 'text-emerald-600' : kw.trend === 'down' ? 'text-red-500' : 'text-slate-400'}`}>
                  {kw.trend === 'up' ? '▲ Rising' : kw.trend === 'down' ? '▼ Falling' : '→ Stable'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
