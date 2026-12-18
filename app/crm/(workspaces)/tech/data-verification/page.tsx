import DataVerification from '@/components/tech/DataVerification';

export default function DataVerificationPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Data Verification</h1>
        <p className="text-gray-500">Call candidates to verify their data and mark profiles as verified or rejected.</p>
      </div>
      <DataVerification />
    </div>
  );
}
