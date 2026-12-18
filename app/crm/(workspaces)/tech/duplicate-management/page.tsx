import DuplicateManagement from '@/components/tech/DuplicateManagement';

export default function DuplicateManagementPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Duplicate Management</h1>
        <p className="text-gray-500">Find and resolve duplicate entries in the database to maintain data hygiene.</p>
      </div>
      <DuplicateManagement />
    </div>
  );
}
