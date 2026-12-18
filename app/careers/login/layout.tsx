import { ReactNode } from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Candidate Login | GoJobSync',
  description: 'Sign in to your GoJobSync account to access AI job recommendations and track applications.',
  alternates: {
    canonical: 'https://www.gojobsync.com/careers/login',
  },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
