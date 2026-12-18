import React from 'react';
import AttendanceDashboard from '@/components/hr/AttendanceDashboard';

export const metadata = {
  title: 'Attendance | GoJobSync CRM',
  description: 'Track internal employee attendance',
};

export default function HrAttendancePage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Attendance Tracker</h1>
        <p className="text-sm text-gray-500 mt-1">
          Monitor employee daily punch-ins, punch-outs, and total working hours.
        </p>
      </div>
      
      <AttendanceDashboard />
    </div>
  );
}
