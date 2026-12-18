import React from 'react';
import HelpdeskLeave from '@/components/crm/common/HelpdeskLeave';

export const metadata = {
  title: 'Helpdesk & Leave | GoJobSync CRM',
};

export default function HelpdeskPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Helpdesk & Leave</h1>
        <p className="text-sm text-slate-500 mt-1">
          Raise IT support tickets or request time off in one place.
        </p>
      </div>
      
      <HelpdeskLeave />
    </div>
  );
}
