import React from 'react';
import TasksBoard from '@/components/crm/common/TasksBoard';

export const metadata = {
  title: 'Tasks & To-Do | GoJobSync CRM',
};

export default function TasksPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tasks & To-Do</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your personal daily tasks, reminders, and priorities.
        </p>
      </div>
      
      <TasksBoard />
    </div>
  );
}
