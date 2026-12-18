import React from 'react';
import ConversionFunnel from '@/components/crm/sales/ConversionFunnel';

export const metadata = {
  title: 'Conversion Tracking | GoJobSync CRM',
};

export default function ConversionTrackingPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Conversion Tracking</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track lead to client conversion rates and pipeline velocity.
        </p>
      </div>
      
      <ConversionFunnel />
    </div>
  );
}
