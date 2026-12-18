import React from 'react';
import HRSupportDesk from '@/components/crm/hr/HRSupportDesk';

export const metadata = {
  title: 'Grievances | GoJobSync CRM',
};

export default function GrievancesPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Grievances</h1>
        <p className="text-sm text-slate-500 mt-1">
          Handle escalated employee complaints, grievances, and sensitive issues.
        </p>
      </div>
      
      <HRSupportDesk defaultTab="escalated" />
    </div>
  );
}
