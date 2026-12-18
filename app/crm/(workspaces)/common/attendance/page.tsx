import React from 'react';
import MyAttendance from '@/components/crm/common/MyAttendance';

export const metadata = {
  title: 'My Attendance | GoJobSync CRM',
};

export default function MyAttendancePage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Attendance</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track your daily working hours, check-ins, and attendance history.
        </p>
      </div>
      
      <MyAttendance />
    </div>
  );
}
