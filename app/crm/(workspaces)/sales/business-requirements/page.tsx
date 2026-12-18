"use client";

import React from 'react';
import BusinessRequirementsBoard from '@/components/sales/BusinessRequirementsBoard';

export default function BusinessRequirementsPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Business Requirements</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track and manage active job requirements and recruitment progress for your clients.
        </p>
      </div>
      
      <div className="flex-1 p-4 md:p-6 pt-0 overflow-hidden">
        <BusinessRequirementsBoard />
      </div>
    </div>
  );
}
