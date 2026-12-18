import React from 'react';
import CollegeDirectory from '@/components/campus/CollegeDirectory';

export const metadata = {
  title: 'College Directory | Campus Drives | GoJobSync CRM',
  description: 'Manage college partnerships and contacts for campus recruitment',
};

export default function CollegesPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">College Directory</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage partnerships with universities and placement cells.
        </p>
      </div>
      
      <CollegeDirectory />
    </div>
  );
}
