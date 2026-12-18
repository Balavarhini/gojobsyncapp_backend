"use client";

import React from 'react';
import { Bug } from 'lucide-react';
import BugTracker from '@/components/tech/BugTracker';

export default function BugFixesPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar bg-slate-50/50">
      <div className="p-4 md:p-6 pb-0">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
            <Bug size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bug Fixes</h1>
            <p className="text-sm text-slate-500">Track, triage, and resolve system issues</p>
          </div>
        </div>
      </div>
      <div className="px-4 md:px-6">
        <BugTracker />
      </div>
    </div>
  );
}
