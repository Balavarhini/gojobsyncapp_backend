import { redirect } from 'next/navigation';

export default function EmployerProfilePage() {
  redirect('/employer/dashboard?tab=profile');
}
