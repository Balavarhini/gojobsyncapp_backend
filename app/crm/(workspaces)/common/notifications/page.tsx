import React from 'react';
import NotificationCenter from '@/components/crm/common/NotificationCenter';

export const metadata = {
  title: 'Notifications | GoJobSync CRM',
};

export default function NotificationsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Notifications</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Stay updated with your latest alerts, tasks, and system announcements.
        </p>
      </div>

      <NotificationCenter />
    </div>
  );
}
