"use client";

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import CompanyProfilesTable from '@/components/sales/CompanyProfilesTable';
import AddCompanyModal from '@/components/sales/AddCompanyModal';

export default function CompanyProfilesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Company Profiles</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage and view profiles for partner companies and clients.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm flex items-center gap-2"
        >
          <Plus size={16} />
          Add Company
        </button>
      </div>
      
      <div className="flex-1 p-4 md:p-6 pt-0 overflow-y-auto custom-scrollbar">
        <CompanyProfilesTable refreshTrigger={refreshTrigger} />
      </div>

      <AddCompanyModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={handleSuccess} 
      />
    </div>
  );
}
