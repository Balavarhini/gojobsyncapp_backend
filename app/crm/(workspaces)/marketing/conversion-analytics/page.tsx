import ConversionAnalytics from '@/components/marketing/ConversionAnalytics';

export default function ConversionAnalyticsPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Conversion Analytics</h1>
        <p className="text-gray-500">Analyze user drop-offs and funnel performance.</p>
      </div>
      <ConversionAnalytics />
    </div>
  );
}
