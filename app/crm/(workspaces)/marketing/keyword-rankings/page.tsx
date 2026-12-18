'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, AlertCircle, Loader2 } from 'lucide-react';

type Keyword = { keyword: string; clicks: number; impressions: number; ctr: string; position: number };

const MOCK_KEYWORDS: Keyword[] = [
  { keyword: 'IT jobs in Chennai', position: 4, impressions: 8100, clicks: 1200, ctr: '14.8%' },
  { keyword: 'engineering jobs 2026', position: 7, impressions: 6600, clicks: 800, ctr: '12.1%' },
  { keyword: 'top job portal India', position: 12, impressions: 4400, clicks: 200, ctr: '4.5%' },
  { keyword: 'fresher jobs Chennai', position: 9, impressions: 3900, clicks: 450, ctr: '11.5%' },
  { keyword: 'software developer jobs', position: 18, impressions: 12100, clicks: 300, ctr: '2.4%' },
  { keyword: 'GoJobSync careers', position: 1, impressions: 1300, clicks: 900, ctr: '69.2%' },
];

export default function KeywordRankingsPage() {
  const [keywords, setKeywords] = useState<Keyword[]>(MOCK_KEYWORDS);
  const [loading, setLoading]   = useState(true);
  const [isLive, setIsLive]     = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => {
    fetch('/api/marketing/search-console?type=analytics&days=90')
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return; }
        if (data.keywords?.length) {
          // Sort by clicks descending for this page
          const sorted = [...data.keywords].sort((a, b) => b.clicks - a.clicks);
          setKeywords(sorted);
        }
        setIsLive(true);
      })
      .catch(() => setError('Could not connect to Search Console API'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Keyword Rankings</h1>
          <p className="text-gray-500">Track your SEO keyword positions and search volumes.</p>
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
          <h2 className="text-base font-semibold text-slate-800">Top Performing Keywords</h2>
          {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3 text-left font-semibold">Keyword</th>
                <th className="px-6 py-3 text-center font-semibold">Position</th>
                <th className="px-6 py-3 text-right font-semibold">Impressions</th>
                <th className="px-6 py-3 text-right font-semibold">Clicks</th>
                <th className="px-6 py-3 text-right font-semibold">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {keywords.map(row => (
                <tr key={row.keyword} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-800">{row.keyword}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${row.position <= 5 ? 'bg-emerald-100 text-emerald-700' : row.position <= 15 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                      {row.position}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-slate-600">{row.impressions.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right font-semibold text-slate-700">{row.clicks.toLocaleString()}</td>
                  <td className="px-6 py-4 text-right text-slate-500">{row.ctr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
