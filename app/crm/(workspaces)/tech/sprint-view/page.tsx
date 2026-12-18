"use client";

import React from 'react';
import { Route } from 'lucide-react';
import SprintBoard from '@/components/tech/SprintBoard';

export default function SprintViewPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar bg-slate-50/50">
      <div className="p-4 md:p-6 pb-0">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <Route size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sprint View</h1>
            <p className="text-sm text-slate-500">Current active tasks across your projects</p>
          </div>
        </div>
      </div>
      <div className="px-4 md:px-6">
        <SprintBoard />
      </div>
    </div>
  );
}
