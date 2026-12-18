'use client';

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Search, Globe, MousePointerClick, Eye, AlertCircle, Loader2 } from 'lucide-react';

type Keyword = { keyword: string; clicks: number; impressions: number; ctr: string; position: number };
type Page    = { page: string; sessions: number; impressions: number; ctr: string; position: number };

const SAMPLE_KEYWORDS: Keyword[] = [
  { keyword: 'IT jobs in Chennai',       clicks: 1240, impressions: 14800, ctr: '8.4%', position: 4 },
  { keyword: 'fresher engineering jobs', clicks: 890,  impressions: 10200, ctr: '6.1%', position: 7 },
  { keyword: 'GoJobSync portal',         clicks: 720,  impressions: 5300,  ctr: '5.9%', position: 1 },
  { keyword: 'top job portals India',    clicks: 540,  impressions: 18400, ctr: '2.9%', position: 12 },
  { keyword: 'campus placement companies', clicks: 410, impressions: 9800, ctr: '4.2%', position: 9 },
];

const SAMPLE_PAGES: Page[] = [
  { page: '/jobs/it-jobs-chennai',    sessions: 6240, impressions: 14800, ctr: '8.4%', position: 3.2 },
  { page: '/jobs/fresher-jobs',       sessions: 4810, impressions: 10200, ctr: '6.1%', position: 5.7 },
  { page: '/campus-drive',            sessions: 3100, impressions: 9800,  ctr: '5.9%', position: 9.4 },
  { page: '/blog/top-it-companies',   sessions: 2870, impressions: 7600,  ctr: '5.1%', position: 6.8 },
  { page: '/company/about',           sessions: 2340, impressions: 5400,  ctr: '4.2%', position: 12.1 },
];

export default function SEODashboardPage() {
  const [keywords, setKeywords] = useState<Keyword[]>(SAMPLE_KEYWORDS);
  const [pages, setPages]       = useState<Page[]>(SAMPLE_PAGES);
  const [loading, setLoading]   = useState(true);
  const [isLive, setIsLive]     = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => {
    fetch('/api/marketing/search-console?type=analytics&days=28')
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return; }
        if (data.keywords?.length) setKeywords(data.keywords);
        if (data.pages?.length)    setPages(data.pages);
        setIsLive(true);
      })
      .catch(() => setError('Could not connect to Search Console API'))
      .finally(() => setLoading(false));
  }, []);

  const totalClicks      = keywords.reduce((s, k) => s + k.clicks, 0);
  const totalImpressions = keywords.reduce((s, k) => s + k.impressions, 0);
  const avgPosition      = keywords.length
    ? (keywords.reduce((s, k) => s + k.position, 0) / keywords.length).toFixed(1)
    : '—';

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">SEO Dashboard</h1>
          <p className="text-gray-500">Organic search performance from Google Search Console.</p>
        </div>
        <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${isLive ? 'bg-emerald-100 text-emerald-700' : 'bg-yellow-100 text-yellow-700'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-emerald-500' : 'bg-yellow-500'}`} />
          {loading ? 'Connecting…' : isLive ? 'Live GSC Data' : 'Sample Data'}
        </span>
      </div>

      {error && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          <AlertCircle size={18} className="text-amber-500 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold mb-1">Search Console not connected</p>
            <p className="text-amber-700">{error}</p>
            <p className="mt-1 text-amber-600 text-xs">Showing sample data — follow the setup guide to connect your property.</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Clicks',    value: loading ? '…' : totalClicks.toLocaleString(),      icon: <MousePointerClick size={20} />, color: 'bg-blue-50 text-blue-600' },
          { label: 'Impressions',     value: loading ? '…' : totalImpressions.toLocaleString(), icon: <Eye size={20} />,              color: 'bg-indigo-50 text-indigo-600' },
          { label: 'Tracked Keywords',value: loading ? '…' : keywords.length.toString(),         icon: <Search size={20} />,           color: 'bg-emerald-50 text-emerald-600' },
          { label: 'Avg. Position',   value: loading ? '…' : avgPosition,                        icon: <Globe size={20} />,            color: 'bg-orange-50 text-orange-600' },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${card.color}`}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : card.icon}
            </div>
            <p className="text-sm text-slate-500 font-medium">{card.label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Globe size={16} className="text-blue-500" />
            <h2 className="text-base font-semibold text-slate-800">Top Organic Pages</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3 text-left font-semibold">Page</th>
                  <th className="px-5 py-3 text-right font-semibold">Clicks</th>
                  <th className="px-5 py-3 text-right font-semibold">Pos.</th>
                  <th className="px-5 py-3 text-right font-semibold">CTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pages.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 text-xs text-slate-600 font-medium truncate max-w-[160px]">{row.page}</td>
                    <td className="px-5 py-3 text-right text-slate-700 font-semibold">{row.sessions.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right">
                      <span className={`font-bold text-sm ${row.position <= 5 ? 'text-emerald-600' : row.position <= 10 ? 'text-blue-600' : 'text-slate-500'}`}>
                        {row.position}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right text-slate-600">{row.ctr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Keywords */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Search size={16} className="text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-800">Top Keywords</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {keywords.slice(0, 10).map((kw, i) => (
              <li key={i} className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{kw.keyword}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{kw.impressions.toLocaleString()} impressions · {kw.ctr} CTR</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-3">
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">{kw.clicks.toLocaleString()}</p>
                    <p className="text-[10px] text-slate-400">clicks</p>
                  </div>
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${kw.position <= 5 ? 'bg-emerald-100 text-emerald-700' : kw.position <= 10 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                    {kw.position}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
