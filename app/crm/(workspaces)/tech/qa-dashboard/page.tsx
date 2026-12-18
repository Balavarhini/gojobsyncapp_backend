import QADashboard from '@/components/tech/QADashboard';

export default function QADashboardPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">QA Dashboard</h1>
        <p className="text-gray-500">Overview of quality assurance metrics and activities.</p>
      </div>
      <QADashboard />
    </div>
  );
}
