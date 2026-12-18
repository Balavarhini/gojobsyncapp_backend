import LeadsGenerated from '@/components/marketing/LeadsGenerated';

export default function LeadsGeneratedPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Leads Generated</h1>
        <p className="text-gray-500">Track leads, clicks, and impressions from all marketing campaigns.</p>
      </div>
      <LeadsGenerated />
    </div>
  );
}
