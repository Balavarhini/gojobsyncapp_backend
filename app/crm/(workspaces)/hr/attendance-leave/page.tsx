import React from 'react';
import AttendanceLeaveManager from '@/components/crm/hr/AttendanceLeaveManager';

export const metadata = {
  title: 'Attendance & Leave | GoJobSync CRM',
};

export default function AttendanceLeavePage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance & Leave</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review employee attendance logs and manage pending time-off requests.
        </p>
      </div>
      
      <AttendanceLeaveManager />
    </div>
  );
}
