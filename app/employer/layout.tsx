'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Crown } from 'lucide-react';

function FounderReturnBanner() {
  const searchParams = useSearchParams();
  const fromAllWorkspaces = searchParams.get('from') === 'all-workspaces';

  if (!fromAllWorkspaces) return null;

  return (
    <div className="bg-slate-950 border-b border-purple-500/30 px-4 py-2.5 flex items-center justify-between text-xs sticky top-0 z-50 shadow-md">
      <div className="flex items-center gap-2.5">
        <span className="px-2.5 py-0.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-extrabold uppercase text-[10px] rounded-full flex items-center gap-1 shadow-xs tracking-wider">
          <Crown size={11} className="text-amber-300" /> Founder Mode
        </span>
        <span className="text-slate-300 font-medium hidden sm:inline">
          Viewing Employer Hiring Portal in Founder Preview
        </span>
      </div>
      <Link
        href="/crm/founder/all-workspaces"
        className="inline-flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg font-bold text-xs shadow-sm transition-all hover:scale-[1.02]"
      >
        <ArrowLeft size={13} />
        <span>Back to All Workspaces</span>
      </Link>
    </div>
  );
}

export default function EmployerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <FounderReturnBanner />
      </Suspense>
      {children}
    </>
  );
}
