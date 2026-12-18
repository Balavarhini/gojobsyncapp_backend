import BugTracker from '@/components/tech/BugTracker';

export default function BugCreationPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bug Creation</h1>
        <p className="text-gray-500">Report and track new software bugs.</p>
      </div>
      <BugTracker />
    </div>
  );
}
