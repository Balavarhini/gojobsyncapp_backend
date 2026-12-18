import React from 'react';
import FollowUpsList from '@/components/crm/sales/FollowUpsList';

export const metadata = {
  title: 'Follow-ups | GoJobSync CRM',
};

export default function FollowUpsPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden">
      <div className="p-4 md:p-6 pb-4 shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Follow-ups</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track and schedule communication with your active prospects and candidates.
        </p>
      </div>
      
      <div className="flex-1 overflow-hidden px-4 md:px-6 pb-6">
        <FollowUpsList />
      </div>
    </div>
  );
}
