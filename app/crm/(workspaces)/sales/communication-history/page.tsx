"use client";

import React from 'react';
import CommunicationLog from '@/components/sales/CommunicationLog';

export default function CommunicationHistoryPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Communication History</h1>
        <p className="text-sm text-slate-500 mt-1">
          Timeline of all interactions, calls, and meetings with your assigned leads.
        </p>
      </div>
      
      <div className="flex-1 p-4 md:p-6 pt-0 overflow-y-auto custom-scrollbar">
        <CommunicationLog />
      </div>
    </div>
  );
}
