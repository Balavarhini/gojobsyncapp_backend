import React from 'react';
import EmployeeDirectory from '@/components/hr/EmployeeDirectory';

export const metadata = {
  title: 'Employee Directory | GoJobSync CRM',
  description: 'Internal staff directory and contact information',
};

export default function HrDirectoryPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Employee Directory</h1>
        <p className="text-sm text-gray-500 mt-1">
          View all internal CRM users, their roles, and contact information.
        </p>
      </div>
      
      <EmployeeDirectory />
    </div>
  );
}
