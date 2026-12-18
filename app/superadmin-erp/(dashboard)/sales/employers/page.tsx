import React from 'react';
import EmployerTable from '@/components/sales/EmployerTable';

export const metadata = {
  title: 'Employer Directory | GoJobSync CRM',
  description: 'Manage registered employers and clients',
};

export default function SalesEmployersPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Employers</h1>
        <p className="text-sm text-gray-500 mt-1">
          View and manage all registered employers in the system.
        </p>
      </div>
      
      <EmployerTable />
    </div>
  );
}
