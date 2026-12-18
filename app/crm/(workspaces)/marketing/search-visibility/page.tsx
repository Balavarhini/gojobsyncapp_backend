'use client';

import { useEffect, useState } from 'react';
import { Search, TrendingUp, Globe, ShieldCheck, Link, AlertCircle, Loader2 } from 'lucide-react';

type Page = { page: string; sessions: number; impressions: number; ctr: string; position: number };

const SAMPLE_PAGES: Page[] = [
  { page: '/jobs/it-jobs-chennai', sessions: 6240, impressions: 14800, ctr: '8.4%', position: 3.2 },
  { page: '/jobs/fresher-jobs', sessions: 4810, impressions: 10200, ctr: '6.1%', position: 5.7 },
  { page: '/campus-drive', sessions: 3100, impressions: 9800, ctr: '5.9%', position: 9.4 },
  { page: '/blog/top-it-companies', sessions: 2870, impressions: 7600, ctr: '5.1%', position: 6.8 },
];

const COVERAGE = [
  { label: 'Valid Pages', count: 1186, color: 'bg-emerald-500', text: 'text-emerald-600' },
  { label: 'Warnings', count: 42, color: 'bg-yellow-400', text: 'text-yellow-600' },
  { label: 'Excluded', count: 12, color: 'bg-slate-300', text: 'text-slate-500' },
  { label: 'Errors', count: 0, color: 'bg-red-400', text: 'text-red-600' },
];

export default function SearchVisibilityPage() {
  const [pages, setPages] = useState<Page[]>(SAMPLE_PAGES);
  const [loading, setLoading] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/marketing/search-console?type=analytics&days=90')
      .then(r => r.json())
      .then(data => {
        if (data.error) { setError(data.error); return; }
        if (data.pages?.length) setPages(data.pages);
        setIsLive(true);
      })
      .catch(() => setError('Could not connect to Search Console API'))
      .finally(() => setLoading(false));
  }, []);

  // Calculate dynamic mock metrics based on fetched data
  const totalImpressions = pages.reduce((sum, p) => sum + p.impressions, 0);
  const avgPosition = pages.length ? pages.reduce((sum, p) => sum + p.position, 0) / pages.length : 40;
  
  // Calculate a fake "visibility score" based on position (closer to 1 = higher score)
  const visibilityScore = Math.max(10, Math.min(99, Math.round(100 - (avgPosition * 2))));

  const metrics = [
    { label: 'Domain Authority', value: 38, max: 100, color: 'bg-blue-500', display: '38' },
    { label: 'Page Authority', value: 42, max: 100, color: 'bg-indigo-500', display: '42' },
    { label: 'Visibility Score', value: visibilityScore, max: 100, color: 'bg-emerald-500', display: loading ? '…' : visibilityScore.toString() },
    { label: 'Tracked Pages', value: null, max: null, color: 'bg-orange-500', display: loading ? '…' : pages.length.toString() },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Search Visibility</h1>
          <p className="text-gray-500">Monitor your website&apos;s overall visibility and authority in search engines.</p>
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

      {/* Authority Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map(m => (
          <div key={m.label} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <Search size={14} className="text-slate-400" />
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{m.label}</p>
            </div>
            <p className="text-3xl font-bold text-slate-800">{m.display}</p>
            {m.max && m.value !== null && (
              <div className="mt-3">
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div className={`${m.color} h-1.5 rounded-full`} style={{ width: `${m.value}%`, transition: 'width 1s ease-in-out' }} />
                </div>
                <p className="text-xs text-slate-400 mt-1">out of {m.max}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Page Visibility Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Globe size={16} className="text-blue-500" />
            <h2 className="text-base font-semibold text-slate-800">Page Visibility Score</h2>
            {loading && <Loader2 size={16} className="ml-2 animate-spin text-slate-400" />}
          </div>
          <div className="divide-y divide-slate-100 flex-1 overflow-y-auto">
            {pages.map((row, i) => {
              // Calculate a per-page visibility score based on position (closer to 1 = 99%)
              const score = Math.max(5, Math.min(99, Math.round(100 - (row.position * 2))));
              return (
                <div key={i} className="px-6 py-3.5 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-700 truncate max-w-[200px]">{row.page}</span>
                    <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0">
                      <span>👁 {row.impressions.toLocaleString()}</span>
                      <span>🖱 {row.sessions.toLocaleString()}</span>
                      <span className="font-semibold text-slate-700">{row.ctr} CTR</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-slate-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${score >= 70 ? 'bg-emerald-500' : score >= 50 ? 'bg-blue-500' : 'bg-orange-400'}`}
                        style={{ width: `${score}%`, transition: 'width 1s ease-in-out' }}
                      />
                    </div>
                    <span className={`text-xs font-bold w-8 text-right ${score >= 70 ? 'text-emerald-600' : score >= 50 ? 'text-blue-600' : 'text-orange-500'}`}>
                      {score}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Index Coverage & Link Profile (Static for now as GSC API requires separate heavy calls for these) */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck size={16} className="text-emerald-500" />
              <h2 className="text-sm font-semibold text-slate-800">Index Coverage</h2>
            </div>
            <div className="space-y-3">
              {COVERAGE.map(c => (
                <div key={c.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${c.color}`} />
                    <span className="text-sm text-slate-600">{c.label}</span>
                  </div>
                  <span className={`text-sm font-bold ${c.text}`}>{c.count}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 w-full bg-slate-100 rounded-full h-2 flex overflow-hidden">
              <div className="bg-emerald-500 h-2" style={{ width: '95%' }} />
              <div className="bg-yellow-400 h-2" style={{ width: '3.4%' }} />
              <div className="bg-slate-300 h-2" style={{ width: '1%' }} />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <Link size={16} className="text-orange-500" />
              <h2 className="text-sm font-semibold text-slate-800">Link Profile</h2>
            </div>
            <div className="space-y-3">
              {[
                { label: 'DoFollow Links', value: '2,940', pct: 77 },
                { label: 'NoFollow Links', value: '872', pct: 23 },
                { label: 'Referring Domains', value: '247', pct: null },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>{item.label}</span>
                    <span className="font-semibold text-slate-700">{item.value}</span>
                  </div>
                  {item.pct !== null && (
                    <div className="w-full bg-slate-100 rounded-full h-1.5">
                      <div className="bg-orange-400 h-1.5 rounded-full" style={{ width: `${item.pct}%` }} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
