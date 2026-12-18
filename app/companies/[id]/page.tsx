import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CompanyProfileClient from './CompanyProfileClient';
import { getPublicCompanyById } from '@/lib/publicCompanies';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const company = await getPublicCompanyById(params.id);
  if (!company) {
    return {
      title: 'Company Not Found | GoJobSync',
    };
  }
  return {
    title: `${company.name} Careers & Profile | GoJobSync`,
    description: `Explore jobs and career opportunities at ${company.name} on GoJobSync.`,
  };
}

export default async function CompanyProfilePage(props: Props) {
  const params = await props.params;
  const company = await getPublicCompanyById(params.id);

  if (!company) {
    notFound();
  }

  return <CompanyProfileClient company={company} />;
}
