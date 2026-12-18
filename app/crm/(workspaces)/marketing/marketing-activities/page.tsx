import MarketingActivities from '@/components/marketing/MarketingActivities';

export default function MarketingActivitiesPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Marketing Activities</h1>
        <p className="text-gray-500">Monitor all active, paused, and completed campaign activities.</p>
      </div>
      <MarketingActivities />
    </div>
  );
}
