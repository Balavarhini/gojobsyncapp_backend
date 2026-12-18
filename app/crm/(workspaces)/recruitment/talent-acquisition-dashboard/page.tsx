import React from 'react';
import TADashboard from '@/components/crm/recruitment/TADashboard';

export const metadata = {
  title: 'Talent Acquisition Dashboard | GoJobSync CRM',
};

export default function TalentAcquisitionDashboardPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Talent Acquisition Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">
          High-level metrics and overview of the entire recruitment lifecycle.
        </p>
      </div>
      
      <TADashboard />
    </div>
  );
}
