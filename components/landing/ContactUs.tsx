'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, Send, Clock, CheckCircle2, ShieldCheck, Scale } from 'lucide-react';
import { motion } from 'framer-motion';

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  show: (i: number = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.7, delay: i * 0.1 },
  }),
};

const contactInfo = [
  { icon: <Phone size={22} />, label: 'Recruiter Helpline', value: '+91 90030 96078', sub: 'Mon–Fri, 9am–6pm IST', href: 'tel:9003096078' },
  { icon: <Mail size={22} />, label: 'Enterprise & Support Email', value: 'hr@gojobsync.com', sub: 'Response within 24 hours', href: 'mailto:hr@gojobsync.com' },
  { icon: <MapPin size={22} />, label: 'Operating Centers', value: 'Dubai & Chennai', sub: 'UAE & India Headquarters' },
];

const hours = [
  { day: 'Monday – Friday', time: '9:00 AM – 6:00 PM', open: true },
  { day: 'Saturday', time: '9:00 AM – 4:00 PM', open: true },
  { day: 'Sunday', time: '—', open: false },
  { day: 'Public Holidays', time: '—', open: false },
];

export default function ContactUs() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    subject: 'Select a topic',
    message: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const wordCount = form.message.trim().split(/\s+/).filter(Boolean).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!form.firstName || !form.email || !form.message || form.subject === 'Select a topic') {
      setError('Please fill in all required fields and select a valid subject.');
      return;
    }

    if (wordCount > 1000) {
      setError('Message exceeds the 1000 words limit.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: 'updates@gojobsync.com',
          subject: `Contact Form Inquiry: ${form.subject}`,
          message: `Name: ${form.firstName} ${form.lastName}\nEmail: ${form.email}\nPhone: ${form.phone}\n\nMessage:\n${form.message}`
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccess(true);
        setForm({ firstName: '', lastName: '', email: '', phone: '', subject: 'Select a topic', message: '' });
      } else {
        setError(data.error || 'Failed to send message. Please try again.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative py-16 bg-white dark:bg-[#0B0B14] overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#4F46E5]/20 dark:via-[#6366F1]/30 to-transparent pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 right-0 w-[600px] h-[400px] rounded-full bg-[radial-gradient(ellipse,rgba(79,70,229,0.06)_0%,transparent_70%)] dark:bg-[radial-gradient(ellipse,rgba(99,102,241,0.1)_0%,transparent_70%)] blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.p variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}
          className="text-center text-xs font-bold tracking-[0.25em] uppercase text-[#4F46E5] dark:text-[#818CF8] mb-4">Get In Touch</motion.p>
        <motion.h1 variants={fadeUp} initial="hidden" whileInView="show" custom={1} viewport={{ once: true }}
          className="text-center text-4xl md:text-5xl font-black text-slate-900 dark:text-[#F8FAFC] mb-5 tracking-tight leading-tight max-w-2xl mx-auto">
          We&apos;d Love to{' '}
          <span className="bg-gradient-to-r from-[#4F46E5] to-[#818CF8] bg-clip-text text-transparent">Hear From You</span>
        </motion.h1>
        <motion.p variants={fadeUp} initial="hidden" whileInView="show" custom={2} viewport={{ once: true }}
          className="text-center text-slate-500 dark:text-[#94A3B8] font-medium mb-16 max-w-xl mx-auto text-lg">
          Have a question or need support? Our team typically responds within 24 hours.
        </motion.p>

        {/* Contact info cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-16">
          {contactInfo.map((item, i) => (
            <motion.div key={i} variants={fadeUp} initial="hidden" whileInView="show" custom={i} viewport={{ once: true }}
              className="flex flex-col items-center text-center p-7 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#12121E]/80 backdrop-blur-md hover:border-[#4F46E5]/40 hover:bg-blue-50 dark:hover:bg-[#18182A] transition-all duration-300 group shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <div className="w-14 h-14 rounded-2xl bg-[#4F46E5]/10 border border-[#4F46E5]/20 flex items-center justify-center text-[#4F46E5] dark:text-[#818CF8] mb-5 group-hover:scale-110 transition-transform duration-300">
                {item.icon}
              </div>
              <p className="text-xs font-bold tracking-widest uppercase text-[#4F46E5] dark:text-[#818CF8] mb-2">{item.label}</p>
              {item.href
                ? <a href={item.href} className="text-slate-900 dark:text-[#F8FAFC] font-bold text-lg mb-1 hover:text-[#4F46E5] dark:hover:text-[#818CF8] transition-colors">{item.value}</a>
                : <p className="text-slate-900 dark:text-[#F8FAFC] font-bold text-lg mb-1">{item.value}</p>
              }
              <p className="text-slate-400 dark:text-[#94A3B8]/60 text-sm">{item.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Main layout */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Contact Form */}
          <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.7 }}
            className="w-full lg:w-[60%] rounded-[2rem] border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#12121E]/80 backdrop-blur-md p-8 md:p-12 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <h3 className="text-2xl font-black text-slate-900 dark:text-[#F8FAFC] mb-2">Send Us a Message</h3>
            <p className="text-slate-400 dark:text-[#94A3B8]/60 font-medium mb-8">Fill out the form and our team will get back to you as soon as possible.</p>
            
            {success ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-16 h-16 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center text-emerald-400 mb-4">
                  <CheckCircle2 size={32} />
                </div>
                <h4 className="text-xl font-bold text-slate-900 dark:text-[#F8FAFC] mb-2">Message Sent!</h4>
                <p className="text-slate-500 dark:text-[#94A3B8]">Thank you for reaching out. We will get back to you shortly.</p>
                <button onClick={() => setSuccess(false)} className="mt-6 text-[#4F46E5] dark:text-[#818CF8] font-bold hover:underline">Send another message</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-600 dark:text-[#94A3B8] mb-2">First Name *</label>
                    <input type="text" placeholder="John" required maxLength={50}
                      value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161628]/70 text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] transition-all duration-300" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-600 dark:text-[#94A3B8] mb-2">Last Name</label>
                    <input type="text" placeholder="Doe" maxLength={50}
                      value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161628]/70 text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] transition-all duration-300" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-600 dark:text-[#94A3B8] mb-2">Email Address *</label>
                    <input type="email" placeholder="john@example.com" required maxLength={100}
                      value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161628]/70 text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] transition-all duration-300" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-600 dark:text-[#94A3B8] mb-2">Phone Number (Numbers only)</label>
                    <input type="text" placeholder="9876543210" maxLength={15}
                      value={form.phone} 
                      onChange={e => setForm({...form, phone: e.target.value.replace(/\D/g, '').slice(0, 15)})}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161628]/70 text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] transition-all duration-300" />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-sm font-bold text-slate-600 dark:text-[#94A3B8] mb-2">Subject *</label>
                  <select id="contact-subject" required
                    value={form.subject} onChange={e => setForm({...form, subject: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161628] text-slate-600 dark:text-slate-200 focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] transition-all duration-300">
                    <option value="Select a topic">Select a topic</option>
                    <option value="General Inquiry">General Inquiry</option>
                    <option value="Employer Hiring Plans">Employer Hiring Plans</option>
                    <option value="Billing & Refund Request">Billing &amp; Refund Request</option>
                    <option value="Campus Job Fair Inquiries">Campus Job Fair Inquiries</option>
                    <option value="Grievance / Fake Job Report">Grievance / Fake Job Report</option>
                  </select>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-bold text-slate-600 dark:text-[#94A3B8]">Message *</label>
                    <span className={`text-xs font-bold ${wordCount > 1000 ? 'text-red-500' : 'text-slate-400'}`}>
                      {wordCount}/1000 words
                    </span>
                  </div>
                  <textarea rows={5} placeholder="Write your message here..." required
                    value={form.message} onChange={e => setForm({...form, message: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#161628]/70 text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-[#4F46E5] dark:focus:border-[#6366F1] resize-none transition-all duration-300" />
                </div>
                
                {error && <p className="text-red-500 text-sm font-bold">{error}</p>}
                
                <button type="submit" disabled={loading}
                  className="group relative w-full flex justify-center items-center gap-2 py-4 rounded-xl font-bold text-white overflow-hidden shadow-[0_0_24px_rgba(99,102,241,0.35)] hover:shadow-[0_0_40px_rgba(99,102,241,0.5)] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer">
                  <span className="absolute inset-0 bg-gradient-to-r from-[#4F46E5] to-[#6366F1]" />
                  <span className="absolute inset-0 bg-gradient-to-r from-[#6366F1] to-[#4F46E5] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin relative" />
                  ) : (
                    <>
                      <Send size={18} className="relative" />
                      <span className="relative">Send Message</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </motion.div>

          {/* Right – Offices, Hours & Grievance */}
          <motion.div initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.15 }}
            className="w-full lg:w-[40%] space-y-6">
            
            {/* Dubai Office */}
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#12121E]/80 backdrop-blur-md overflow-hidden shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <div className="relative h-44">
                <img src="https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=900&q=80"
                  alt="Dubai office" width="900" height="600" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B14]/80 to-transparent" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-1.5 shadow-sm">
                  <MapPin size={15} className="text-[#4F46E5] dark:text-[#818CF8]" />
                  <span className="text-slate-900 dark:text-[#F8FAFC] text-xs font-bold">UAE Corporate Headquarters</span>
                </div>
              </div>
              <div className="p-4 space-y-1">
                <p className="font-bold text-xs text-slate-900 dark:text-white">Dubai Creek Tower</p>
                <p className="text-slate-500 dark:text-[#94A3B8] text-xs leading-relaxed">Deira, Riggat Al Buteen, Dubai, United Arab Emirates</p>
              </div>
            </div>

            {/* India Operations & Grievance Card */}
            <div className="rounded-2xl border border-blue-500/20 bg-blue-50 p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <Scale size={16} />
                <span>India Operational Center &amp; Grievance</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                Operating out of <strong>Chennai, Tamil Nadu, India</strong>. In accordance with India&apos;s IT Rules 2021, our Grievance Officer handles recruitment fraud, candidate fee complaints, and data privacy requests.
              </p>
              <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 text-xs flex flex-col gap-1">
                <span className="text-slate-500 dark:text-slate-400">Grievance Desk:</span>
                <a href="mailto:hr@gojobsync.com" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
                  hr@gojobsync.com
                </a>
                <Link href="/grievance-policy" className="text-[11px] font-bold text-slate-700 dark:text-slate-300 hover:underline pt-1">
                  View Grievance Redressal Policy →
                </Link>
              </div>
            </div>

            {/* Operating Hours */}
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#12121E]/80 backdrop-blur-md p-5 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-[#4F46E5]/10 border border-[#4F46E5]/20 flex items-center justify-center text-[#4F46E5] dark:text-[#818CF8]">
                  <Clock size={16} />
                </div>
                <h4 className="text-slate-900 dark:text-[#F8FAFC] font-bold text-sm">Helpdesk Working Hours</h4>
              </div>
              <div className="space-y-2 text-xs">
                {hours.map((h, i) => (
                  <div key={i} className="flex justify-between items-center py-1.5 border-b border-slate-100 dark:border-white/[0.06] last:border-0">
                    <span className="text-slate-500 dark:text-[#94A3B8] font-medium">{h.day}</span>
                    {h.open
                      ? <span className="text-slate-900 dark:text-[#F8FAFC] font-bold">{h.time}</span>
                      : <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 dark:bg-rose-500/15 border border-red-200 dark:border-rose-500/25 text-red-500 dark:text-rose-400 font-bold uppercase">Closed</span>
                    }
                  </div>
                ))}
              </div>
              <p className="text-slate-400 dark:text-[#94A3B8]/50 text-[11px] mt-3">All times in <strong>IST</strong>. Emergency email monitored 24/7.</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
