'use client';

import { useState, useEffect } from 'react';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { Settings, Save, LayoutTemplate, Quote, BarChart2, Briefcase, FileText, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast, Toaster } from 'react-hot-toast';

export default function PortfolioSettingsPage() {
  const { candidate, isLoading, refreshProfile } = useCandidateAuth();
  const router = useRouter();

  const [settings, setSettings] = useState({
    showStats: true,
    showTestimonials: true,
    showServices: true,
    showBlogs: true,
    heroTitle: '',
    heroSubtitle: '',
    services: [
      { title: 'Web Development', desc: 'Building responsive and performant websites.', icon: 'Code' },
      { title: 'UI/UX Design', desc: 'Crafting beautiful and intuitive user interfaces.', icon: 'Palette' }
    ],
    blogs: [
      { title: 'Getting Started with React', snippet: 'A quick guide to React basics.', url: '#', image: '' }
    ],
    testimonials: [
      { name: 'John Doe', role: 'CEO at TechCorp', text: 'An absolute pleasure to work with. Highly recommended!', image: '' }
    ]
  });

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (candidate) {
      if (candidate.portfolioSettings) {
        try {
          const parsed = JSON.parse(candidate.portfolioSettings);
          setSettings(prev => ({ ...prev, ...parsed }));
        } catch (e) {
          console.error("Failed to parse portfolioSettings", e);
        }
      }
    }
  }, [candidate, router]);

  const handleToggle = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key as keyof typeof settings] }));
  };

  const handleSave = async () => {
    if (!candidate) return;
    setIsSaving(true);
    try {
      const res = await fetch('/api/candidate-auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: candidate.id, // Fixed missing ID issue
          portfolioSettings: JSON.stringify(settings) 
        })
      });

      if (!res.ok) throw new Error("Failed to save settings");
      
      await refreshProfile();
      toast.success("Portfolio settings saved successfully!");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !candidate) {
    return <div className="p-8 text-center text-slate-500">Loading settings...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <Toaster position="top-right" />
      
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-[#F8FAFC] flex items-center gap-3">
              <Settings className="text-purple-600" />
              Portfolio Settings
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Customize the sections and appearance of your public portfolio website.</p>
          </div>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-colors disabled:opacity-70"
          >
            {isSaving ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save size={18} />
            )}
            Save Changes
          </button>
        </div>

        
        {/* Auto-Sync with Free AI Resume Info */}
        <div className="mb-6 p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LayoutTemplate className="text-purple-500 shrink-0" size={18} />
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium">
              <strong>Auto-Generated:</strong> Your portfolio website content (Skills, Projects, Experience, and Bio) is generated automatically from your <strong>Free AI Resume</strong>.
            </p>
          </div>
          <Link
            href="/careers/ats-score"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shrink-0 transition-colors"
          >
            <FileText size={13} />
            <span>Edit Resume Data</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="space-y-8">
          {/* Layout Toggles */}
          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC] mb-4 flex items-center gap-2">
              <LayoutTemplate size={20} className="text-purple-500" />
              Section Visibility
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <ToggleCard title="Statistics" desc="Show stat counters" icon={<BarChart2 size={24} />} isActive={settings.showStats} onClick={() => handleToggle('showStats')} />
              <ToggleCard title="Services" desc="Show offered services" icon={<Briefcase size={24} />} isActive={settings.showServices} onClick={() => handleToggle('showServices')} />
              <ToggleCard title="Blogs" desc="Show latest articles" icon={<FileText size={24} />} isActive={settings.showBlogs} onClick={() => handleToggle('showBlogs')} />
              <ToggleCard title="Testimonials" desc="Show client reviews" icon={<Quote size={24} />} isActive={settings.showTestimonials} onClick={() => handleToggle('showTestimonials')} />
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Hero Overrides */}
          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC] mb-4">Hero Section Text</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Custom Title Override</label>
                <input type="text" value={settings.heroTitle} onChange={e => setSettings({...settings, heroTitle: e.target.value})} placeholder={`e.g. "Hi, I'm ${candidate.name}"`} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC] focus:ring-2 focus:ring-purple-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Custom Subtitle Override</label>
                <input type="text" value={settings.heroSubtitle} onChange={e => setSettings({...settings, heroSubtitle: e.target.value})} placeholder="e.g. Frontend Developer" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC] focus:ring-2 focus:ring-purple-500" />
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Services Editor */}
          {settings.showServices && (
            <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC]">Manage Services</h2>
                <button onClick={() => setSettings({...settings, services: [...settings.services, { title: '', desc: '', icon: '' }]})} className="text-sm font-semibold text-purple-600 hover:text-purple-700">+ Add Service</button>
              </div>
              <div className="space-y-4">
                {settings.services.map((s, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 relative grid grid-cols-1 md:grid-cols-3 gap-4 pr-12">
                    <button onClick={() => { const newS = [...settings.services]; newS.splice(idx, 1); setSettings({...settings, services: newS}); }} className="absolute top-4 right-4 text-slate-400 hover:text-red-500 text-sm font-bold">Remove</button>
                    <input type="text" placeholder="Service Title" value={s.title} onChange={e => { const newS = [...settings.services]; newS[idx].title = e.target.value; setSettings({...settings, services: newS}); }} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                    <input type="text" placeholder="Description" value={s.desc} onChange={e => { const newS = [...settings.services]; newS[idx].desc = e.target.value; setSettings({...settings, services: newS}); }} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                    <input type="text" placeholder="Icon name (e.g. Code, Monitor)" value={s.icon} onChange={e => { const newS = [...settings.services]; newS[idx].icon = e.target.value; setSettings({...settings, services: newS}); }} className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                  </div>
                ))}
                {settings.services.length === 0 && <div className="text-center p-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-slate-500">No services added.</div>}
              </div>
            </motion.section>
          )}

          {settings.showServices && <hr className="border-slate-200 dark:border-slate-800" />}

          {/* Blogs Editor */}
          {settings.showBlogs && (
            <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC]">Manage Blogs</h2>
                <button onClick={() => setSettings({...settings, blogs: [...settings.blogs, { title: '', snippet: '', url: '', image: '' }]})} className="text-sm font-semibold text-purple-600 hover:text-purple-700">+ Add Blog</button>
              </div>
              <div className="space-y-4">
                {settings.blogs.map((b, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 relative">
                    <button onClick={() => { const newB = [...settings.blogs]; newB.splice(idx, 1); setSettings({...settings, blogs: newB}); }} className="absolute top-4 right-4 text-slate-400 hover:text-red-500 text-sm font-bold">Remove</button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3 pr-12">
                      <input type="text" placeholder="Blog Title" value={b.title} onChange={e => { const newB = [...settings.blogs]; newB[idx].title = e.target.value; setSettings({...settings, blogs: newB}); }} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                      <input type="text" placeholder="Blog URL (Link)" value={b.url} onChange={e => { const newB = [...settings.blogs]; newB[idx].url = e.target.value; setSettings({...settings, blogs: newB}); }} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                      <input type="text" placeholder="Cover Image URL (Optional)" value={b.image} onChange={e => { const newB = [...settings.blogs]; newB[idx].image = e.target.value; setSettings({...settings, blogs: newB}); }} className="w-full md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                      <textarea placeholder="Snippet/Excerpt" value={b.snippet} rows={2} onChange={e => { const newB = [...settings.blogs]; newB[idx].snippet = e.target.value; setSettings({...settings, blogs: newB}); }} className="w-full md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                    </div>
                  </div>
                ))}
                {settings.blogs.length === 0 && <div className="text-center p-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-slate-500">No blogs added.</div>}
              </div>
            </motion.section>
          )}

          {settings.showBlogs && <hr className="border-slate-200 dark:border-slate-800" />}

          {/* Testimonials Editor */}
          {settings.showTestimonials && (
            <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC]">Manage Testimonials</h2>
                <button onClick={() => setSettings({...settings, testimonials: [...settings.testimonials, { name: '', role: '', text: '', image: '' }]})} className="text-sm font-semibold text-purple-600 hover:text-purple-700">+ Add Testimonial</button>
              </div>
              <div className="space-y-4">
                {settings.testimonials.map((t, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 relative">
                    <button onClick={() => { const newT = [...settings.testimonials]; newT.splice(idx, 1); setSettings({...settings, testimonials: newT}); }} className="absolute top-4 right-4 text-slate-400 hover:text-red-500 text-sm font-bold">Remove</button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3 pr-12">
                      <input type="text" placeholder="Reviewer Name" value={t.name} onChange={e => { const newT = [...settings.testimonials]; newT[idx].name = e.target.value; setSettings({...settings, testimonials: newT}); }} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                      <input type="text" placeholder="Reviewer Role/Company" value={t.role} onChange={e => { const newT = [...settings.testimonials]; newT[idx].role = e.target.value; setSettings({...settings, testimonials: newT}); }} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                      <input type="text" placeholder="Reviewer Photo URL (Optional)" value={t.image || ''} onChange={e => { const newT = [...settings.testimonials]; newT[idx].image = e.target.value; setSettings({...settings, testimonials: newT}); }} className="w-full md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                      <textarea placeholder="Testimonial content..." value={t.text} rows={2} onChange={e => { const newT = [...settings.testimonials]; newT[idx].text = e.target.value; setSettings({...settings, testimonials: newT}); }} className="w-full md:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-[#F8FAFC]" />
                    </div>
                  </div>
                ))}
                {settings.testimonials.length === 0 && <div className="text-center p-6 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-slate-500">No testimonials added.</div>}
              </div>
            </motion.section>
          )}

        </div>
      </div>
    </div>
  );
}

function ToggleCard({ title, desc, icon, isActive, onClick }: { title: string, desc: string, icon: React.ReactNode, isActive: boolean, onClick: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={`cursor-pointer border rounded-xl p-4 flex flex-col items-center text-center gap-3 transition-all duration-200
        ${isActive ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-900/20' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'}
      `}
    >
      <div className={`p-3 rounded-full ${isActive ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
        {icon}
      </div>
      <div className="flex-1 w-full">
        <h3 className={`font-semibold mb-1 ${isActive ? 'text-purple-900 dark:text-purple-100' : 'text-slate-900 dark:text-[#F8FAFC]'}`}>{title}</h3>
        <p className={`text-xs mb-3 ${isActive ? 'text-purple-700 dark:text-purple-300' : 'text-slate-500 dark:text-slate-400'}`}>{desc}</p>
        <div className={`w-10 h-6 rounded-full mx-auto relative transition-colors ${isActive ? 'bg-purple-500' : 'bg-slate-300 dark:bg-slate-700'}`}>
          <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${isActive ? 'translate-x-4' : 'translate-x-0'}`} />
        </div>
      </div>
    </div>
  );
}
