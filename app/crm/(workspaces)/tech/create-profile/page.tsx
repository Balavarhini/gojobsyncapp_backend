import CreateProfile from '@/components/tech/CreateProfile';

export default function CreateProfilePage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Create Profile</h1>
        <p className="text-gray-500">Manually add new candidate profiles to the GoJobSync database.</p>
      </div>
      <CreateProfile />
    </div>
  );
}
