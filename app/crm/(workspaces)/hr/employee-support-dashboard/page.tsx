import React from 'react';
import HRSupportDesk from '@/components/crm/hr/HRSupportDesk';

export const metadata = {
  title: 'Employee Support Dashboard | GoJobSync CRM',
};

export default function EmployeeSupportDashboardPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employee Support Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">
          Overview of all employee tickets, issues, and support requests.
        </p>
      </div>
      
      <HRSupportDesk defaultTab="all" />
    </div>
  );
}
