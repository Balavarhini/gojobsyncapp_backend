import CampaignManager from '@/components/marketing/CampaignManager';

export default function CampaignsPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
        <p className="text-gray-500">Create, manage, and track your marketing campaigns.</p>
      </div>
      <CampaignManager />
    </div>
  );
}
