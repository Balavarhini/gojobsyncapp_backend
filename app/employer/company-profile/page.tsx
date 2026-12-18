import { redirect } from 'next/navigation';

export default function EmployerCompanyProfilePage() {
  redirect('/employer/dashboard?tab=profile');
}
