import Retesting from '@/components/tech/Retesting';

export default function RetestingPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bug Retesting</h1>
        <p className="text-gray-500">Verify resolved bugs and close them if fixed.</p>
      </div>
      <Retesting />
    </div>
  );
}
