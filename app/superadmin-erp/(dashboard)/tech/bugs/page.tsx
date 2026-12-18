import React from 'react';
import BugTracker from '@/components/tech/BugTracker';

export const metadata = {
  title: 'Bug Tracker | GoJobSync CRM',
  description: 'Log and track system bugs and hotfixes',
};

export default function BugTrackerPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Bug Tracker</h1>
        <p className="text-sm text-gray-500 mt-1">
          A dedicated view for QA to log, track, and manage all system bugs across projects.
        </p>
      </div>
      
      <BugTracker />
    </div>
  );
}
