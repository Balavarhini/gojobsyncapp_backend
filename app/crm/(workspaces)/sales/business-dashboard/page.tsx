import React from 'react';
import BusinessDashboard from '@/components/crm/sales/BusinessDashboard';

export const metadata = {
  title: 'Business Dashboard | GoJobSync CRM',
};

export default function BusinessDashboardPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Business Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">
          High-level metrics and KPIs for the sales organization.
        </p>
      </div>
      
      <BusinessDashboard />
    </div>
  );
}
