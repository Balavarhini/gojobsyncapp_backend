import React from 'react';
import DailyReportClient from '@/components/crm/common/DailyReportClient';

export const metadata = {
  title: 'Daily Work Report | GoJobSync CRM',
  description: 'Submit your end-of-day work report before logout and review your past performance logs.',
};

export default function DailyReportPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 max-w-7xl mx-auto w-full">
      <div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Work Reporting Hub
          </span>
          <span className="text-xs text-slate-500">• Share your shift updates with management</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Daily Work Report (DWR)</h1>
        <p className="text-sm text-slate-500 mt-1">
          Log what you worked on, accomplishments, deliverables, metrics, and blockers for management visibility.
        </p>
      </div>

      <DailyReportClient />
    </div>
  );
}

