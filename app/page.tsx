'use client';

import Navbar from '@/components/landing/Navbar';
import Hero from '@/components/landing/Hero';
import Features from '@/components/landing/Features';
import NewsBlog from '@/components/landing/NewsBlog';
import FAQ from '@/components/landing/FAQ';
import ContactUs from '@/components/landing/ContactUs';
import Footer from '@/components/landing/Footer';
import HomePopup from '@/app/components/HomePopup';

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0B0B14] text-slate-900 dark:text-[#F8FAFC] font-sans overflow-x-clip transition-colors duration-300" suppressHydrationWarning>
      <HomePopup />
      <Navbar />
      <Hero />
      <Features />
      <FAQ />
      <NewsBlog />
      <ContactUs />
      <Footer />
    </main>
  );
}
