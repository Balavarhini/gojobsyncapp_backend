import React from 'react';
import InterviewList from '@/components/recruitment/InterviewList';

export const metadata = {
  title: 'Interview Schedule | GoJobSync CRM',
  description: 'Manage upcoming interviews and feedback',
};

export default function RecruitmentInterviewsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Interviews</h1>
        <p className="text-sm text-gray-500 mt-1">
          View all scheduled interviews, provide feedback, and track candidate evaluations.
        </p>
      </div>
      
      <InterviewList />
    </div>
  );
}
