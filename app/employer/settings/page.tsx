import { redirect } from 'next/navigation';

export default function EmployerSettingsPage() {
  redirect('/employer/dashboard?tab=settings');
}
