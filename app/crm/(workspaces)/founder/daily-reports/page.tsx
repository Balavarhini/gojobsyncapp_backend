import React from 'react';
import SuperAdminReportsHub from '@/components/reports/SuperAdminReportsHub';

export const metadata = {
  title: 'Employee Daily Work Reports | Super Admin CRM',
  description: 'View all employee daily work reports, track performance, verify logged hours, and send management reviews.',
};

export default function FounderDailyReportsPage() {
  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto w-full">
      <SuperAdminReportsHub />
    </div>
  );
}
