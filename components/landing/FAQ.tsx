'use client';
import { Plus, Minus } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

const tabs = ['General', 'Job Seekers', 'Employers', 'Account & Security', 'Technical'];

const faqsData: Record<string, {question: string, answer: string}[]> = {
  'General': [
    { question: "What is The jobsync?", answer: "The jobsync is a comprehensive global recruitment platform that connects job seekers with top employers across India and beyond." },
    { question: "What is the main goal of The jobsync?", answer: "Our main goal is to be the trusted bridge between ambition and opportunity — empowering job seekers and employers to create success stories every day." },
    { question: "Is The jobsync free to use?", answer: "Yes, basic job seeking features are free to use. Employers can explore premium plans for advanced hiring tools." },
  ],
  'Job Seekers': [
    { question: "How do I create a profile?", answer: "To create a profile, click on Register and follow the steps to complete your resume and professional details." },
    { question: "Can I hide my profile from current employers?", answer: "Yes, you can manage your privacy settings in your dashboard to hide your profile from specific companies." },
  ],
  'Employers': [
    { question: "How can my company post jobs on The jobsync?", answer: "You can post jobs by navigating to the Job Posting section under Employers and selecting a plan that fits your needs." },
    { question: "Can employers search for candidates directly?", answer: "Yes, our RESDEX database allows direct candidate search based on skills, location, and experience." },
  ],
  'Account & Security': [
    { question: "I forgot my password. How do I reset it?", answer: "Click on 'Forgot Password' on the login page and enter your email to receive a reset link." },
    { question: "What is my Registration Number (JS-XXXXXX)?", answer: "Your registration number is a unique identifier found in your profile settings, used for tracking applications." },
  ],
  'Technical': [
    { question: "Which browsers does The jobsync support?", answer: "We support all modern browsers including Chrome, Safari, Edge, and Firefox." },
    { question: "What file formats are accepted for resume upload?", answer: "You can upload resumes in PDF, DOCX, or DOC formats up to 5MB." },
  ]
};

export default function FAQ() {
  const [activeTab, setActiveTab] = useState('General');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const currentFaqs = faqsData[activeTab] || [];

  return (
    <section id="faq" className="relative py-16 bg-slate-50 dark:bg-[#0B0B14] overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#4F46E5]/20 dark:via-[#6366F1]/30 to-transparent pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-0 w-[450px] h-[450px] rounded-full bg-[radial-gradient(circle,rgba(202,240,248,0.5)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(99,102,241,0.15)_0%,transparent_70%)] -translate-y-1/2 blur-2xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">

          {/* Left Column: Heading + Support CTA */}
          <div className="lg:col-span-5">
            <motion.p initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              className="text-xs font-bold tracking-[0.25em] uppercase text-[#4F46E5] mb-3">FAQ</motion.p>
            <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} viewport={{ once: true }}
              className="text-3xl md:text-4xl font-black text-slate-900 mb-4 leading-tight tracking-tight">
              How Can We{' '}
              <span className="bg-gradient-to-r from-[#4F46E5] to-[#818CF8] bg-clip-text text-transparent">Help You?</span>
            </motion.h2>
            <motion.p initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} viewport={{ once: true }}
              className="text-slate-500 font-medium mb-6 text-base leading-relaxed">
              Find answers to the most common questions. Can&apos;t find what you&apos;re looking for? Contact our support team.
            </motion.p>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} viewport={{ once: true }}
              className="rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] p-6 text-white shadow-lg shadow-indigo-500/15">
              <h3 className="text-lg font-extrabold mb-1.5">Still have questions?</h3>
              <p className="text-white/85 text-sm font-medium mb-4 leading-relaxed">
                Our support team is happy to help you directly.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/contact" className="inline-flex items-center px-4 py-2 rounded-xl font-bold text-xs text-[#4F46E5] bg-white hover:bg-slate-50 transition-colors shadow-sm">
                  Contact Support
                </Link>
                <Link href="/register" className="inline-flex items-center px-4 py-2 rounded-xl font-bold text-xs text-white border border-white/40 hover:bg-white/10 transition-colors">
                  Create Free Account
                </Link>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Tabs + Compact Accordion */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap gap-2 mb-5">
              {tabs.map((tab) => (
                <button key={tab} onClick={() => { setActiveTab(tab); setOpenFaq(null); }}
                  className={`px-4 py-2 rounded-full font-semibold text-xs sm:text-sm transition-all duration-300 ${
                    activeTab === tab
                      ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-[0_0_16px_rgba(99,102,241,0.3)]'
                      : 'border border-slate-300 text-slate-600 hover:border-[#6366F1]/50 hover:text-[#4F46E5] bg-white'
                  }`}>
                  {tab}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {currentFaqs.map((faq, idx) => (
                <motion.div key={`${activeTab}-${idx}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="border border-slate-200 rounded-2xl bg-white hover:border-[#4F46E5]/30 transition-all duration-300 overflow-hidden shadow-xs">
                  <button onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full flex items-center justify-between px-5 py-4 text-left">
                    <span className="text-slate-900 font-bold text-sm sm:text-base pr-4">{faq.question}</span>
                    <span className={`flex-shrink-0 w-7 h-7 rounded-full border flex items-center justify-center transition-all duration-300 ${
                      openFaq === idx ? 'border-[#4F46E5] text-[#4F46E5] bg-[#4F46E5]/10' : 'border-slate-300 text-slate-400'
                    }`}>
                      {openFaq === idx ? <Minus size={14} /> : <Plus size={14} />}
                    </span>
                  </button>
                  <AnimatePresence>
                    {openFaq === idx && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                        <div className="px-5 pb-4 text-slate-500 text-sm font-medium leading-relaxed border-t border-slate-100 pt-3">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
