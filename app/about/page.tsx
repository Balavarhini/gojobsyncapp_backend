import Navbar from '@/components/landing/Navbar';
import AboutUs from '@/components/landing/AboutUs';
import MissionVision from '@/components/landing/MissionVision';
import ContactUs from '@/components/landing/ContactUs';
import Footer from '@/components/landing/Footer';

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-[#0B0B14] font-sans overflow-x-clip transition-colors duration-300 relative z-0">
      {/* Background Glowing Orbs */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#4F46E5]/15 rounded-full blur-[140px] -z-10 mix-blend-multiply dark:mix-blend-screen pointer-events-none animate-pulse duration-1000"></div>
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-purple-500/15 rounded-full blur-[120px] -z-10 mix-blend-multiply dark:mix-blend-screen pointer-events-none"></div>

      <Navbar />
      
      <div className="pt-16">
        <AboutUs />
        <MissionVision />
        <ContactUs />
      </div>

      <Footer />
    </main>
  );
}
