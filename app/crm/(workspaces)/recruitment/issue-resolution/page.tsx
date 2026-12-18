import React from 'react';
import HRSupportDesk from '@/components/crm/hr/HRSupportDesk';

export const metadata = {
  title: 'Issue Resolution | GoJobSync CRM',
};

export default function IssueResolutionPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Issue Resolution</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track and resolve escalated candidate and platform issues.
        </p>
      </div>
      
      <HRSupportDesk defaultTab="all" />
    </div>
  );
}
