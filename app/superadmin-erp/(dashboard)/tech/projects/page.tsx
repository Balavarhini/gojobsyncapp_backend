import React from 'react';
import ProjectList from '@/components/tech/ProjectList';

export const metadata = {
  title: 'IT Projects | GoJobSync CRM',
  description: 'Manage internal engineering projects',
};

export default function TechProjectsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">IT Projects Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Track active software development projects and tools.
        </p>
      </div>
      
      <ProjectList />
    </div>
  );
}
