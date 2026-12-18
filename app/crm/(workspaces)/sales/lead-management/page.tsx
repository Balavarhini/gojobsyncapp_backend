import React from 'react';
import TotalLeadsGrid from '@/components/crm/sales/TotalLeadsGrid';

export const metadata = {
  title: 'Lead Management | GoJobSync CRM',
};

export default function LeadManagementPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 h-[calc(100vh-64px)]">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Lead Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage and filter your assigned leads and prospects.
        </p>
      </div>
      
      <div className="flex-1 min-h-0">
        <TotalLeadsGrid />
      </div>
    </div>
  );
}
