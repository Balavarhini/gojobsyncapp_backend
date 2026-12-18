'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileText, Video, Palette, Send, CheckSquare, Sparkles } from 'lucide-react';

interface MarketingNavProps {
  currentTab?: 'posts' | 'reels' | 'creatives' | 'publishing' | 'team-tasks';
  counts?: {
    posts?: number;
    reels?: number;
    creatives?: number;
    publishing?: number;
    tasks?: number;
  };
}

export default function MarketingNav({ currentTab, counts }: MarketingNavProps) {
  const pathname = usePathname();

  const tabs = [
    {
      id: 'posts',
      label: 'Posts',
      href: '/crm/marketing/posts',
      icon: FileText,
      count: counts?.posts,
      activeColor: 'from-pink-500/20 to-pink-500/5 text-pink-600 border-pink-500',
      badgeColor: 'bg-pink-100 text-pink-700',
    },
    {
      id: 'reels',
      label: 'Reels',
      href: '/crm/marketing/reels',
      icon: Video,
      count: counts?.reels,
      activeColor: 'from-purple-500/20 to-purple-500/5 text-purple-600 border-purple-500',
      badgeColor: 'bg-purple-100 text-purple-700',
    },
    {
      id: 'creatives',
      label: 'Creatives',
      href: '/crm/marketing/creatives',
      icon: Palette,
      count: counts?.creatives,
      activeColor: 'from-amber-500/20 to-amber-500/5 text-amber-600 border-amber-500',
      badgeColor: 'bg-amber-100 text-amber-700',
    },
    {
      id: 'publishing',
      label: 'Publishing',
      href: '/crm/marketing/publishing',
      icon: Send,
      count: counts?.publishing,
      activeColor: 'from-blue-500/20 to-blue-500/5 text-blue-600 border-blue-500',
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      id: 'team-tasks',
      label: 'Team Tasks',
      href: '/crm/marketing/team-tasks',
      icon: CheckSquare,
      count: counts?.tasks,
      activeColor: 'from-emerald-500/20 to-emerald-500/5 text-emerald-600 border-emerald-500',
      badgeColor: 'bg-emerald-100 text-emerald-700',
      highlight: true,
    },
  ];

  return (
    <div className="bg-white border-b border-slate-200 -mx-6 -mt-6 px-6 pt-5 pb-0 mb-6 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-pulse" />
            <span className="text-xs font-bold tracking-wider uppercase text-slate-400">Marketing Workspace</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Content & Social Media Suite</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/crm/marketing/team-tasks"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition shadow-sm"
          >
            <CheckSquare size={14} />
            <span>Assign Team Task</span>
          </Link>
        </div>
      </div>

      <nav className="flex space-x-2 overflow-x-auto no-scrollbar border-t border-slate-100 pt-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id || pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-150 ${
                isActive
                  ? `border-pink-600 text-pink-600 font-semibold bg-gradient-to-t from-pink-50/50 to-transparent`
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon size={16} className={isActive ? 'text-pink-600' : 'text-slate-400'} />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                  isActive ? 'bg-pink-100 text-pink-700' : 'bg-slate-100 text-slate-600'
                }`}>
                  {tab.count}
                </span>
              )}
              {tab.highlight && !isActive && (
                <span className="px-1.5 py-0.2 bg-emerald-500 text-white text-[10px] rounded-full font-bold uppercase tracking-wider">
                  New
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

