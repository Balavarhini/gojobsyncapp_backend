import MarketingDashboard from '@/components/marketing/MarketingDashboard';

export default function MarketingDashboardPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Marketing Dashboard</h1>
        <p className="text-gray-500">Overview of marketing metrics and system traffic.</p>
      </div>
      <MarketingDashboard />
    </div>
  );
}
