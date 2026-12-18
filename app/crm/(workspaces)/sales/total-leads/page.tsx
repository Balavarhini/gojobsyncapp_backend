import React from 'react';
import TotalLeadsGrid from '@/components/crm/sales/TotalLeadsGrid';

export const metadata = {
  title: 'Total Leads | GoJobSync CRM',
};

export default function TotalLeadsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 h-[calc(100vh-64px)]">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Total Leads</h1>
        <p className="text-sm text-slate-500 mt-1">
          Master view of all generated and acquired leads in the system.
        </p>
      </div>
      
      <div className="flex-1 min-h-0">
        <TotalLeadsGrid />
      </div>
    </div>
  );
}
