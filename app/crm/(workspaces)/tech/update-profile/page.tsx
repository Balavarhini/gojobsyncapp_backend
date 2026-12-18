import UpdateProfile from '@/components/tech/UpdateProfile';

export default function UpdateProfilePage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Update Profile</h1>
        <p className="text-gray-500">Search and modify existing candidate profiles.</p>
      </div>
      <UpdateProfile />
    </div>
  );
}
