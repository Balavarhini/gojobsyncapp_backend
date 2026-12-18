import { Metadata } from 'next';
import CompaniesClient from './CompaniesClient';
import { getPublicCompanies } from '@/lib/publicCompanies';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Companies | GoJobSync',
  description: 'Explore verified partner companies hiring across industries on GoJobSync.',
};

export default async function CompaniesPage() {
  const companies = await getPublicCompanies();
  return <CompaniesClient companies={companies} />;
}
