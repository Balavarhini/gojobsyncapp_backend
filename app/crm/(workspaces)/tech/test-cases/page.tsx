import TestCases from '@/components/tech/TestCases';

export default function TestCasesPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Test Cases</h1>
        <p className="text-gray-500">Manage and track software testing scenarios.</p>
      </div>
      <TestCases />
    </div>
  );
}
