import React from 'react';
import ActivityLogView from '@/components/crm/common/ActivityLogView';

export const metadata = {
  title: 'Activity Logs | GoJobSync CRM',
};

export default function ActivityLogsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Activity Logs</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Review your recent actions and system events.
        </p>
      </div>
      
      <ActivityLogView />
    </div>
  );
}
