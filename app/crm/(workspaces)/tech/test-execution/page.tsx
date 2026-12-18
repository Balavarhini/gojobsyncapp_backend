import TestExecution from '@/components/tech/TestExecution';

export default function TestExecutionPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Test Execution</h1>
        <p className="text-gray-500">Run and evaluate pending test cases.</p>
      </div>
      <TestExecution />
    </div>
  );
}
