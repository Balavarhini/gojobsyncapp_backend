import { ReactNode } from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Candidate Registration | GoJobSync',
  description: 'Create a candidate account on GoJobSync to apply for jobs and track your applications.',
  alternates: {
    canonical: 'https://www.gojobsync.com/careers/register',
  },
};

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
