import React from 'react';
import DocumentManager from '@/components/crm/common/DocumentManager';

export const metadata = {
  title: 'Document Manager | GoJobSync CRM',
};

export default function DocumentsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Document Manager</h1>
        <p className="text-sm text-slate-500 mt-1">
          Securely store, manage, and download your personal and work-related files.
        </p>
      </div>
      
      <DocumentManager />
    </div>
  );
}
