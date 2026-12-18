import BugTracker from '@/components/tech/BugTracker';

export default function BugManagementPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bug Management</h1>
        <p className="text-gray-500">Track and manage bugs across projects.</p>
      </div>
      <BugTracker />
    </div>
  );
}
