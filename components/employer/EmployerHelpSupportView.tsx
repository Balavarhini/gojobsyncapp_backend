'use client';

import React, { useState } from 'react';
import {
  Search,
  ChevronDown,
  MessageSquare,
  Mail,
  Phone,
  MapPin,
  Headphones,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import SupportChatModal from './SupportChatModal';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'How do I post a new job vacancy on GoJobSync?',
    answer:
      'To post a new job, navigate to "Post a Job" or click the "Post a New Job" button from your Dashboard. Fill in the job title, requirements, experience criteria, location, and salary package, then click submit. Your vacancy is immediately verified and published across our global network of active job seekers.'
  },
  {
    id: 'faq-2',
    question: 'What is the difference between Hot Vacancy, Classified, and Standard listings?',
    answer:
      'Hot Vacancy offers maximum hiring velocity with broadcast scheduling, job boosting, 4 + 1 job postings/month (1 Free), and 100 CV views. Classified includes 3 + 1 job postings (1 Free) and 40 CV views with job boosting, and Standard gives you 1 + 1 listings/month (1 Free) for steady hiring.'
  },
  {
    id: 'faq-3',
    question: 'How do I review candidate applications and download resumes?',
    answer:
      'Go to the "Applications" tab from your left sidebar navigation. You can review all candidate details, ATS match percentages, phone numbers, and experience. Click "View CV" on any applicant card to inspect their verified resume in our full-screen reader or download the original PDF directly.'
  },
  {
    id: 'faq-4',
    question: 'How do I update applicant status or schedule interviews?',
    answer:
      'In the Candidate Applications dashboard, click the status pill next to any applicant to transition them between Shortlisted, Under Review, Interview Scheduled, Hired, or Rejected. Automated notifications and status emails will be synchronized directly to the candidate.'
  },
  {
    id: 'faq-5',
    question: 'How do I update our company logo, culture photos, and employee benefits?',
    answer:
      'Click "Company Profile" from the sidebar navigation. There you can update your official brand logo, office headquarters, industry sector, website URL, company size, and employee perks to present a compelling employer brand to candidates.'
  },
  {
    id: 'faq-6',
    question: 'How do I get GST tax invoices for job posting purchases?',
    answer:
      'Official GST-compliant tax invoices with your registered GSTIN and company address are automatically generated and emailed to your billing contact immediately following successful payment for any employer package in Explore Plans.'
  }
];

export default function EmployerHelpSupportView({
  onOpenChat
}: {
  onOpenChat?: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqIds, setOpenFaqIds] = useState<string[]>([]);
  const [chatModalOpen, setChatModalOpen] = useState(false);

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExpandCollapseAll = () => {
    if (openFaqIds.length === FAQS.length) {
      setOpenFaqIds([]);
    } else {
      setOpenFaqIds(FAQS.map((f) => f.id));
    }
  };

  const filteredFaqs = FAQS.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const triggerChat = () => {
    if (onOpenChat) {
      onOpenChat();
    } else {
      setChatModalOpen(true);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans pb-12">
      {/* =========================================================================
          PAGE HEADER (Matching Screenshot 1)
          ========================================================================= */}
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
          Employer Help & Support Center
        </h1>
        <p className="text-slate-500 text-xs sm:text-sm md:text-base mt-2 max-w-3xl leading-relaxed">
          Find recruiter guides, candidate screening solutions, GST billing details, or contact our dedicated enterprise support team.
        </p>
      </div>

      {/* =========================================================================
          MAIN 2-COLUMN LAYOUT: FAQs & Search (Left) + Contact Us (Right)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* =====================================================================
            LEFT COLUMN (7 cols): Search + Recruiter & Hiring FAQs + Still Need Help
            ===================================================================== */}
        <div className="lg:col-span-8 space-y-6">
          {/* Search Box */}
          <div className="relative">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recruiter help articles (e.g. post a job, filter candidates, download resumes...)"
              className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200/90 rounded-2xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] shadow-2xs transition-all"
            />
          </div>

          {/* FAQs Section Header */}
          <div className="flex items-center justify-between pt-2">
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Recruiter & Hiring FAQs
            </h2>
            <button
              type="button"
              onClick={handleExpandCollapseAll}
              className="text-xs sm:text-sm font-bold text-[#4F46E5] hover:text-[#4338CA] flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>{openFaqIds.length === FAQS.length ? 'Collapse All' : 'Expand / Collapse All'}</span>
              <span>&rarr;</span>
            </button>
          </div>

          {/* Accordion List */}
          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-sm">
                No matching recruiter articles found for &quot;{searchQuery}&quot;. Please try another keyword or start a chat with our support desk.
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = openFaqIds.includes(faq.id);
                return (
                  <div
                    key={faq.id}
                    className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs hover:border-slate-300 transition-all"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(faq.id)}
                      className="w-full flex items-center justify-between p-4 sm:p-5 text-left gap-4 cursor-pointer"
                    >
                      <span className="font-bold text-xs sm:text-sm text-slate-800">
                        {faq.question}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#4F46E5]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/40">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Still Need Help Card */}
          <div className="bg-[#EEF2FF] border border-indigo-100/90 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center text-[#4F46E5] shadow-2xs shrink-0">
                <MessageSquare size={22} />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                  Still need help?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                  Can&apos;t find what you&apos;re looking for? Start a conversation with our dedicated team.
                </p>
              </div>
            </div>

            {/* Start Chat Button */}
            <button
              type="button"
              onClick={triggerChat}
              className="px-5 py-2.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center active:scale-95"
            >
              <MessageSquare size={16} />
              <span>Start Chat</span>
            </button>
          </div>
        </div>

        {/* =====================================================================
            RIGHT COLUMN (4 cols): Contact Us Cards & Support Journey Banner
            ===================================================================== */}
        <div className="lg:col-span-4 space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Contact Us
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              Get in touch with our support team. We&apos;re happy to help!
            </p>
          </div>

          {/* 1. Chat Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center justify-between hover:shadow-xs transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
                <MessageSquare size={18} />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 leading-tight">
                  Chat
                </div>
                <div className="text-xs text-slate-500 mt-0.5 leading-tight">
                  Chat with our support team
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                  Mon - Sat, 9:00 AM - 6:00 PM (IST)
                </div>
              </div>
            </div>

            {/* Chat -> Button */}
            <button
              type="button"
              onClick={triggerChat}
              className="px-3.5 py-1.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold rounded-lg flex items-center gap-1 shadow-2xs transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <span>Chat</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {/* 2. Email Support Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3 hover:shadow-xs transition-all">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
              <Mail size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">
                Email Support
              </div>
              <a
                href="mailto:hr@gojobsync.com"
                className="text-xs font-bold text-[#4F46E5] hover:underline mt-0.5 block leading-tight"
              >
                hr@gojobsync.com
              </a>
              <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                We typically respond within 24 hours.
              </div>
            </div>
          </div>

          {/* 3. Call Us Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3 hover:shadow-xs transition-all">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
              <Phone size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">
                Call Us
              </div>
              <a
                href="tel:+919003096078"
                className="text-xs font-bold text-slate-800 hover:text-[#4F46E5] mt-0.5 block leading-tight"
              >
                +91 90030 96078
              </a>
              <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                Mon - Sat, 9:00 AM - 6:00 PM (IST)
              </div>
            </div>
          </div>

          {/* 4. Office Address Card */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3 hover:shadow-xs transition-all">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
              <MapPin size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">
                Office Address
              </div>
              <div className="text-xs font-bold text-slate-800 mt-0.5 leading-tight">
                Dubai Creek Tower
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-medium">
                Deira, Riggat Al Buteen, Dubai
              </div>
            </div>
          </div>

          {/* 5. Support Journey Banner Card */}
          <div className="bg-[#EEF2FF] border border-indigo-100/90 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between shadow-2xs">
            <div className="relative z-10 max-w-[70%]">
              <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug">
                We&apos;re here to support your hiring journey
              </h4>
              <p className="text-slate-600 text-[11px] mt-1.5 leading-relaxed">
                Have a question? We&apos;re just a message away.
              </p>
              <p className="text-[#4F46E5] font-bold text-xs mt-3">
                Let&apos;s build your dream team ❤
              </p>
            </div>

            {/* Illustration Graphic */}
            <div className="absolute right-3 bottom-2 w-24 h-24 flex items-center justify-center pointer-events-none opacity-90">
              <div className="relative">
                {/* Support avatar */}
                <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center">
                  <Headphones size={32} className="text-[#4F46E5]" />
                </div>
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold shadow-xs">
                  ❤
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Internal Support Chat Modal (Image 2) */}
      <SupportChatModal
        isOpen={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        ticketId="TKT-1081"
      />
    </div>
  );
}
