import DataOperations from '@/components/tech/DataOperations';

export default function DataOperationsPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Data Operations</h1>
        <p className="text-gray-500">Review and manage incomplete or flagged profiles.</p>
      </div>
      <DataOperations />
    </div>
  );
}
