import React from 'react';
import ProfileSettings from '@/components/crm/common/ProfileSettings';

export const metadata = {
  title: 'Profile Settings | GoJobSync CRM',
};

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your personal details, password, and security preferences.
        </p>
      </div>
      
      <ProfileSettings />
    </div>
  );
}
