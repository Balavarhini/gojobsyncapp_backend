"use client";

import React from 'react';
import ClientManagementTable from '@/components/sales/ClientManagementTable';

export default function ClientManagementPage() {
  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Client Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your client portfolio, update relationship health, and track interactions.
        </p>
      </div>
      
      <div className="flex-1 p-4 md:p-6 pt-0 overflow-hidden">
        <ClientManagementTable />
      </div>
    </div>
  );
}
