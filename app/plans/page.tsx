import Navbar from '@/components/landing/Navbar';
import Pricing from '@/components/landing/Pricing';
import Footer from '@/components/landing/Footer';

export default function PlansPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0B0B14] font-sans flex flex-col">
      <Navbar />
      <div className="pt-20 flex-grow">
        <Pricing />
      </div>
      <Footer />
    </main>
  );
}
