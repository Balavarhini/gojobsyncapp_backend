import Releases from '@/components/tech/Releases';

export default function ReleasesPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Software Releases</h1>
        <p className="text-gray-500">Track versions and plan deployments.</p>
      </div>
      <Releases />
    </div>
  );
}
