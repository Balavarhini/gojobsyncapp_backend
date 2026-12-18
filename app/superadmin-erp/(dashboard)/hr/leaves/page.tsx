import React from 'react';
import LeaveManagement from '@/components/hr/LeaveManagement';

export const metadata = {
  title: 'Leave Management | GoJobSync CRM',
  description: 'Manage employee leave requests',
};

export default function HrLeavesPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Leave Management</h1>
        <p className="text-sm text-gray-500 mt-1">
          Review, approve, and track employee leave requests.
        </p>
      </div>
      
      <LeaveManagement />
    </div>
  );
}
