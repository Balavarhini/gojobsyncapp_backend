import { prisma } from '@/lib/db';
import { notFound } from 'next/navigation';
import PortfolioClient from './PortfolioClient';
import { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const candidate = await (prisma as any).candidateAccount.findUnique({
    where: { portfolioSlug: slug },
    select: { name: true, headline: true, summary: true, photoUrl: true }
  });

  if (!candidate) return { title: 'Portfolio Not Found | GoJobSync' };

  const title = `${candidate.name} | Professional Portfolio`;
  const description = candidate.headline || candidate.summary || `Explore the professional portfolio and verified achievements of ${candidate.name} on GoJobSync.`;
  const url = `https://www.gojobsync.com/portfolio/${slug}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'GoJobSync Portfolio Network',
      type: 'profile',
      images: candidate.photoUrl ? [{ url: candidate.photoUrl, alt: candidate.name }] : [{ url: 'https://www.gojobsync.com/og-portfolio.png', alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: candidate.photoUrl ? [candidate.photoUrl] : [],
    },
  };
}

export default async function PortfolioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const candidate = await (prisma as any).candidateAccount.findUnique({
    where: { portfolioSlug: slug },
  });

  if (!candidate) {
    notFound();
  }

  // Parse JSON fields safely
  let skills = [];
  try { skills = JSON.parse(candidate.skills || '[]'); } catch (e) {}

  let experience = [];
  try { experience = JSON.parse(candidate.experience || '[]'); } catch (e) {}

  let education = [];
  try { education = JSON.parse(candidate.education || '[]'); } catch (e) {}
  
  let languages = [];
  try { languages = JSON.parse(candidate.languages || '[]'); } catch (e) {}

  const safeCandidate = {
    ...candidate,
    skills,
    experience,
    education,
    languages
  };

  return <PortfolioClient candidate={safeCandidate} />;
}
