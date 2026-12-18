import React from 'react';
import DriveCalendar from '@/components/campus/DriveCalendar';

export const metadata = {
  title: 'Campus Drives | GoJobSync CRM',
  description: 'Schedule and track campus recruitment drives',
};

export default function CampusDrivesPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Campus Drives Schedule</h1>
        <p className="text-sm text-gray-500 mt-1">
          Plan upcoming placement events and track past drive turnouts.
        </p>
      </div>
      
      <DriveCalendar />
    </div>
  );
}
