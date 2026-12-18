import React from 'react';
import SuperAdminReportsHub from '@/components/reports/SuperAdminReportsHub';

export const metadata = {
  title: 'Reports & Work Analytics | Super Admin ERP',
  description: 'View all employee daily work reports submitted before logout, track shift output, and management feedback.',
};

export default function SuperAdminReportsPage() {
  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto w-full">
      <SuperAdminReportsHub />
    </div>
  );
}
