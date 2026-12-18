import { redirect } from 'next/navigation';

export default function EmployerPlansPage() {
  redirect('/employer/dashboard?tab=plans');
}
