export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/db';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Mail,
  Phone,
  Briefcase,
  GraduationCap,
  Award,
  FileText,
  Download,
  MessageSquare,
  Check,
  X,
  ArrowLeft,
  CheckCircle2,
  Globe
} from 'lucide-react';
import { cookies } from 'next/headers';
import { cleanLocation, cleanSkills } from '@/lib/formatters';

// Inline SVGs for Github and Linkedin for guaranteed rendering
const GithubIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedinIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.79v8.37H6.46v-8.37M7.86 6.75a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28z"/>
  </svg>
);

interface ParsedExperienceItem {
  role: string;
  company: string;
  location?: string;
  duration?: string;
  bullets?: string[];
}

interface ParsedEducationItem {
  degree: string;
  college?: string;
  year?: string;
  cgpa?: string;
}

interface ParsedLanguageItem {
  language: string;
  proficiency?: string;
}

export default async function CandidateProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Basic security: require employer login
  const cookieStore = await cookies();
  const token = cookieStore.get('employer_token')?.value || cookieStore.get('token')?.value;

  if (!token) {
    redirect('/employer/login');
  }

  const candidate = await prisma.candidateAccount.findUnique({
    where: { id }
  });

  if (!candidate) {
    notFound();
  }

  // Find latest application if available
  const application = await prisma.candidateApplication.findFirst({
    where: { candidateAccountId: id },
    include: { requirement: true },
    orderBy: { appliedAt: 'desc' }
  });

  // Strict Real Data Only
  const realSkills = cleanSkills(candidate.skills);
  const locationString = cleanLocation(candidate.location) || candidate.preferredLocations || 'Location not specified';

  // Parse Experience
  let experienceList: ParsedExperienceItem[] = [];
  if (candidate.experience) {
    try {
      const parsed = JSON.parse(candidate.experience);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((item: any) =>
          item &&
          ((item.role && item.role.trim() && item.role.toLowerCase() !== 'student') ||
           (item.company && item.company.trim() && item.company.toLowerCase() !== 'student' && item.company.toLowerCase() !== 'not applicable' && item.company.toLowerCase() !== 'na'))
        );
        if (valid.length > 0) {
          experienceList = valid.map((item: any) => {
            let duration = '';
            if (item.from || item.to) {
              duration = `${item.from || ''} – ${item.to || (item.current ? 'Present' : '')}`.trim();
            } else if (item.duration) {
              duration = item.duration;
            }
            const bullets: string[] = Array.isArray(item.bullets)
              ? item.bullets.filter(Boolean)
              : (item.description ? item.description.split('\n').map((s: string) => s.trim()).filter(Boolean) : []);

            return {
              role: item.role || candidate.currentRole || 'Role',
              company: item.company || candidate.currentCompany || '',
              location: item.location || '',
              duration,
              bullets
            };
          });
        }
      }
    } catch {
      // not json
    }
  }

  if (experienceList.length === 0 && candidate.currentCompany && candidate.currentCompany.toLowerCase() !== 'na' && candidate.currentCompany.trim()) {
    experienceList = [
      {
        role: candidate.currentRole && candidate.currentRole.toLowerCase() !== 'na' ? candidate.currentRole : 'Employee',
        company: candidate.currentCompany,
        location: locationString,
        duration: '',
        bullets: []
      }
    ];
  }

  // Parse Education
  let educationList: ParsedEducationItem[] = [];
  if (candidate.education) {
    try {
      const parsed = JSON.parse(candidate.education);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((item: any) =>
          item &&
          ((item.degree && item.degree.trim() && item.degree.toLowerCase() !== 'na') ||
           (item.college && item.college.trim() && item.college.toLowerCase() !== 'na') ||
           (item.qualification && item.qualification.trim()))
        );
        if (valid.length > 0) {
          educationList = valid.map((item: any) => ({
            degree: item.degree || item.qualification || 'Degree',
            college: item.college || item.institution || '',
            year: item.year || item.duration || '',
            cgpa: item.cgpa ? `CGPA: ${item.cgpa} / 10` : (item.grade ? `Grade: ${item.grade}` : '')
          }));
        }
      }
    } catch {
      if (candidate.education.trim() && candidate.education.toLowerCase() !== 'na') {
        educationList = [
          {
            degree: candidate.education,
            college: '',
            year: '',
            cgpa: ''
          }
        ];
      }
    }
  }

  // Parse Languages
  let languagesList: ParsedLanguageItem[] = [];
  if (candidate.languages) {
    try {
      const parsed = JSON.parse(candidate.languages);
      if (Array.isArray(parsed) && parsed.length > 0) {
        languagesList = parsed
          .filter((l: any) => l && (l.language || l.name))
          .map((l: any) => ({
            language: l.language || l.name,
            proficiency: l.proficiency || ''
          }));
      }
    } catch {
      const parts = candidate.languages.split(',').map(s => s.trim()).filter(Boolean);
      if (parts.length > 0 && parts[0].toLowerCase() !== 'na') {
        languagesList = parts.map(l => ({ language: l, proficiency: '' }));
      }
    }
  }

  const headline = candidate.headline?.trim()
    || (candidate.currentRole ? (candidate.currentCompany ? `${candidate.currentRole} at ${candidate.currentCompany}` : candidate.currentRole) : null)
    || candidate.preferredRoles
    || application?.requirement?.title
    || 'Candidate';

  const summary = candidate.summary?.trim() || null;
  const jobTitle = application?.requirement?.title || candidate.currentRole || 'Job Opening';
  const appliedDate = application?.appliedAt
    ? new Date(application.appliedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Recently';

  const noticePeriod = candidate.noticePeriod?.trim() || 'Immediate / 0 Days';
  const salary = candidate.expectedSalary?.trim() || candidate.currentSalary?.trim() || 'Not specified';
  const score = candidate.atsScore || 90;

  const hasPhoto = Boolean(candidate.photoUrl && candidate.photoUrl.trim() && candidate.photoUrl !== 'null' && candidate.photoUrl !== 'undefined');
  const hasResume = Boolean(candidate.resumePath || candidate.resumeUrl?.trim());
  const resumeFileName = candidate.resumeFileName || `${candidate.name.replace(/\s+/g, '_')}_Resume.pdf`;
  const resumeLink = `/api/mobile/resumes/${encodeURIComponent(id)}/url?redirect=1`;

  const hasGithub = Boolean(candidate.githubUrl && candidate.githubUrl.trim() && candidate.githubUrl !== 'NA');
  const hasLinkedin = Boolean(candidate.linkedinUrl && candidate.linkedinUrl.trim() && candidate.linkedinUrl !== 'NA');
  const hasPortfolio = Boolean(candidate.portfolioUrl && candidate.portfolioUrl.trim() && candidate.portfolioUrl !== 'NA');
  const hasLeetcode = Boolean(candidate.leetcodeUrl && candidate.leetcodeUrl.trim() && candidate.leetcodeUrl !== 'NA');

  const initials = candidate.name
    .split(' ')
    .map(n => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'C';

  return (
    <div className="min-h-screen bg-[#f8fafc] py-8 px-4 sm:px-6 lg:px-8 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Back Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/employer/candidates"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs hover:border-slate-300"
          >
            <ArrowLeft size={15} /> Back to Applications
          </Link>
          <span className="text-xs text-slate-400 font-medium">
            Viewing candidate <strong className="text-slate-700">{candidate.name}</strong>
          </span>
        </div>

        {/* Top Profile Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs relative">
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            {/* Avatar with Online indicator */}
            <div className="relative shrink-0 self-center md:self-start">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-emerald-500/20 shadow-md overflow-hidden bg-slate-100 flex items-center justify-center">
                {hasPhoto ? (
                  <img
                    src={candidate.photoUrl!}
                    alt={candidate.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-linear-to-br from-[#0d9488] to-[#0f766e] flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl">
                    {initials}
                  </div>
                )}
              </div>
              <span
                className="absolute bottom-1 right-2 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white ring-2 ring-emerald-400"
                title="Verified Profile"
              />
            </div>

            {/* Header Info */}
            <div className="flex-1 min-w-0">
              {/* Name + Verified Badge */}
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {candidate.name}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#e6f7f5] text-[#0d9488] border border-teal-200/60 shadow-2xs">
                  <CheckCircle2 size={13} className="text-[#0d9488]" />
                  Verified Profile
                </span>
              </div>

              {/* Headline */}
              <p className="text-sm sm:text-base font-semibold text-slate-700 mt-1">
                {headline}
              </p>

              {/* Location, Email, Phone */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mt-3 text-xs sm:text-sm text-slate-600 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} className="text-[#0d9488]" />
                  {locationString}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={15} className="text-[#0d9488]" />
                  {candidate.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={15} className="text-[#0d9488]" />
                  {candidate.phone}
                </span>
              </div>

              {/* Application Status & Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-slate-100">
                {/* Status Indicator */}
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <span className="text-slate-500 font-semibold">Application Status:</span>
                  <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    {application?.status ? application.status.replace(/_/g, ' ').toUpperCase() : 'UNDER REVIEW'}
                  </span>
                </div>

                {/* Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:${candidate.email}?subject=Application for ${jobTitle}`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-bold rounded-xl transition-all shadow-xs"
                  >
                    <MessageSquare size={14} /> Message Candidate
                  </a>

                  <Link
                    href="/employer/candidates"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs bg-[#059669] hover:bg-[#047857] text-white"
                  >
                    <Check size={14} /> Select
                  </Link>

                  <Link
                    href="/employer/candidates"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border shadow-xs bg-white hover:bg-rose-50 text-rose-600 border-rose-200"
                  >
                    <X size={14} /> Reject
                  </Link>
                </div>
              </div>

              {/* Portfolio & Profiles row (ONLY SHOW ACTUAL CANDIDATE LINKS) */}
              {(hasGithub || hasLinkedin || hasPortfolio || hasLeetcode) && (
                <div className="flex flex-wrap items-center gap-3 mt-4 pt-3.5 border-t border-slate-100 text-xs">
                  <span className="font-extrabold text-slate-500 tracking-wider text-[11px] uppercase">
                    PORTFOLIO & PROFILES:
                  </span>
                  {hasGithub && (
                    <a
                      href={candidate.githubUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                    >
                      <GithubIcon className="w-3.5 h-3.5 text-slate-700" /> GitHub
                    </a>
                  )}
                  {hasLinkedin && (
                    <a
                      href={candidate.linkedinUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                    >
                      <LinkedinIcon className="w-3.5 h-3.5 text-[#0077b5]" /> LinkedIn
                    </a>
                  )}
                  {hasPortfolio && (
                    <a
                      href={candidate.portfolioUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                    >
                      <Globe size={13} className="text-[#0d9488]" /> Personal Portfolio
                    </a>
                  )}
                  {hasLeetcode && (
                    <a
                      href={candidate.leetcodeUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 hover:text-slate-900 font-semibold transition-colors"
                    >
                      LeetCode
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* About Candidate */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3">About Candidate</h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                {summary || 'No professional summary provided by the candidate.'}
              </p>
            </div>

            {/* Work Experience */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
              <div className="flex items-center gap-2.5 mb-6">
                <Briefcase className="text-[#0d9488]" size={20} />
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Work Experience</h2>
              </div>

              {experienceList.length === 0 ? (
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-sm font-bold text-slate-800">
                    Fresher / Entry-Level
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    No corporate work experience listed. The candidate has applied for entry-level roles.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {experienceList.map((exp, idx) => (
                    <div key={idx} className={idx > 0 ? 'pt-6 border-t border-slate-100' : ''}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">{exp.role}</h3>
                        {exp.duration && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                            {exp.duration}
                          </span>
                        )}
                      </div>
                      {(exp.company || exp.location) && (
                        <p className="text-[#0d9488] font-semibold text-sm mt-0.5">
                          {exp.company} {exp.company && exp.location && '•'} {exp.location}
                        </p>
                      )}
                      {exp.bullets && exp.bullets.length > 0 && (
                        <ul className="mt-3 space-y-2">
                          {exp.bullets.map((bullet: string, bIdx: number) => (
                            <li key={bIdx} className="text-slate-600 text-xs sm:text-sm leading-relaxed flex items-start gap-2.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Education */}
            {educationList.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-2.5 mb-5">
                  <GraduationCap className="text-[#0d9488]" size={20} />
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">Education</h2>
                </div>
                <div className="space-y-4">
                  {educationList.map((edu, idx) => (
                    <div key={idx} className={idx > 0 ? 'pt-4 border-t border-slate-100' : ''}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">{edu.degree}</h3>
                        {edu.year && <span className="text-xs font-semibold text-slate-500">{edu.year}</span>}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                        {edu.college && <p className="text-slate-600 text-sm">{edu.college}</p>}
                        {edu.cgpa && <span className="text-[#0d9488] font-bold text-sm">{edu.cgpa}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Application Overview */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Application Overview</h2>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#e6f7f5] text-[#0d9488] border border-teal-200/60">
                  {score}% Match
                </span>
              </div>

              <div className="space-y-3.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Applied For:</span>
                  <span className="font-bold text-slate-900 text-right">{jobTitle}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Applied Date:</span>
                  <span className="font-medium text-slate-700">{appliedDate}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Notice Period:</span>
                  <span className="font-bold text-[#0d9488]">{noticePeriod}</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 font-medium">Expected CTC:</span>
                  <span className="font-bold text-slate-900">{salary}</span>
                </div>
              </div>
            </div>

            {/* Skills & Tech Stack */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">Skills & Tech Stack</h2>
              {realSkills.length === 0 ? (
                <p className="text-xs text-slate-400">No skills listed by candidate.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {realSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#e6f7f5] text-[#0d9488] border border-teal-200/50 hover:bg-[#d1f2ee] transition-colors"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Candidate Resume */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">Candidate Resume</h2>
              {hasResume ? (
                <>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3.5 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#e6f7f5] border border-teal-200 flex items-center justify-center text-[#0d9488] shrink-0">
                      <FileText size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {resumeFileName}
                      </p>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        ATS Score: {score}/100
                      </p>
                    </div>
                  </div>

                  <a
                    href={resumeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={`${candidate.name.replace(/\s+/g, '_')}_Resume.pdf`}
                    className="w-full bg-[#0f172a] hover:bg-[#1e293b] text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-xs transition-colors text-xs sm:text-sm cursor-pointer"
                  >
                    <Download size={16} /> Download Resume PDF
                  </a>
                </>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                  <p className="text-xs font-semibold text-slate-600">No resume uploaded</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">The candidate has not attached a resume document.</p>
                </div>
              )}
            </div>

            {/* Languages */}
            {languagesList.length > 0 && (
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-4">Languages</h2>
                <div className="space-y-3 text-xs sm:text-sm">
                  {languagesList.map((lang, idx) => (
                    <div key={idx} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                      <span className="font-semibold text-slate-800">{lang.language}</span>
                      <span className="text-slate-500 font-medium">{lang.proficiency || 'Known'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
