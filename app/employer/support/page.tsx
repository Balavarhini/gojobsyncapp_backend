import { redirect } from 'next/navigation';

export default function EmployerSupportPage() {
  redirect('/employer/dashboard?tab=support');
}
