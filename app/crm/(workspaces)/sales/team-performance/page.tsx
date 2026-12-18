import React from 'react';
import TeamPerformanceBoard from '@/components/crm/sales/TeamPerformanceBoard';

export const metadata = {
  title: 'Team Performance | GoJobSync CRM',
};

export default function TeamPerformancePage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Team Performance</h1>
        <p className="text-sm text-slate-500 mt-1">
          Evaluate sales team performance, quotas, and activities.
        </p>
      </div>
      
      <TeamPerformanceBoard />
    </div>
  );
}
