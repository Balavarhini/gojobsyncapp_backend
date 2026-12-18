import DataQualityDashboard from '@/components/tech/DataQualityDashboard';

export default function DataQualityDashboardPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Data Quality Dashboard</h1>
        <p className="text-gray-500">Monitor the health and completeness of your CRM data.</p>
      </div>
      <DataQualityDashboard />
    </div>
  );
}
