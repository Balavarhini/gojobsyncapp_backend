'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCandidateAuth } from '@/context/CandidateAuthContext';
import { User, Briefcase, GraduationCap, Star, Save, CheckCircle, UploadCloud, FileText, X, Plus, Trash2, Download, ChevronDown, Search, Camera, Ticket } from 'lucide-react';
import Image from 'next/image';
import DashboardLayout from '../DashboardLayout';
import { motion } from 'framer-motion';
import PrintableEnrollmentForm from './PrintableEnrollmentForm';
import ATSPremiumPlansModal from './ATSPremiumPlansModal';
import { usePortalTheme } from '@/context/PortalThemeContext';
import { openResumeSafe, downloadResumeSafe } from '@/lib/resume';
import { toast } from 'react-hot-toast';
import { checkFeatureAccess } from '@/lib/feature-utils';
import { getAllStates, getDistricts } from 'india-state-district';
import { Country, State, City } from 'country-state-city';
import { DEPARTMENTS, SALARY_RANGES } from '@/lib/constants';

const NOTICE_PERIODS = [
  "Immediate / 0 Days",
  "Less than 15 Days",
  "15 Days",
  "30 Days",
  "45 Days",
  "60 Days",
  "75 Days",
  "90 Days",
  "More than 90 Days",
  "Negotiable"
];

// ...
import { COUNTRIES } from '@/lib/countries';
import ResumeBuilder from '@/components/candidate/ResumeBuilder';

const getINPUT = (isDark: boolean) => ({
  width: '100%', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, borderRadius: 12,
  padding: '0.875rem 1rem', fontSize: '0.95rem', outline: 'none',
  boxSizing: 'border-box' as const, color: isDark ? 'white' : '#0f172a', background: isDark ? 'rgba(0,0,0,0.2)' : 'white',
  transition: 'border-color 0.2s'
});
const getLABEL = (isDark: boolean) => ({ fontSize: '0.85rem', fontWeight: 600 as const, color: isDark ? '#94a3b8' : '#475569', display: 'block' as const, marginBottom: 8 });

const DISTRICTS = [
  "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
  "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari", "Karur",
  "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris",
  "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga",
  "Tenkasi", "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
  "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore",
  "Viluppuram", "Virudhunagar"
];

const DEGREES = [
  "B.Tech - Computer Science", "B.Tech - Information Technology", "B.Tech - Electronics", "B.Tech - Mechanical", "B.Tech - Civil",
  "B.E. - Computer Science", "B.E. - Electrical", "B.E. - Electronics", "B.E. - Mechanical", "B.E. - Civil",
  "B.Sc - Computer Science", "B.Sc - Information Technology", "B.Sc - Mathematics", "B.Sc - Physics", "B.Sc - Chemistry",
  "BCA", "BBA", "B.Com", "B.A. - English", "B.A. - Economics", "B.Arch",
  "M.Tech - Computer Science", "M.E. - Computer Science", "MCA", "MBA", "M.Sc - Computer Science", "Ph.D", "Diploma",
  "10th SSLC", "10th CBSE", "12th HSC", "12th CBSE", "High School (10th)", "Higher Secondary (12th)"
];

const COLLEGES = [
  "Indian Institute of Technology Madras (IIT Madras)",
  "Indian Institute of Technology Bombay (IIT Bombay)",
  "Indian Institute of Technology Delhi (IIT Delhi)",
  "Indian Institute of Technology Kanpur (IIT Kanpur)",
  "Indian Institute of Technology Kharagpur (IIT KGP)",
  "National Institute of Technology, Tiruchirappalli (NIT Trichy)",
  "Anna University, Chennai",
  "Vellore Institute of Technology (VIT)",
  "SRM Institute of Science and Technology",
  "PSG College of Technology, Coimbatore",
  "Madras Institute of Technology (MIT)",
  "SSN College of Engineering",
  "College of Engineering, Guindy (CEG)",
  "Loyola College, Chennai",
  "Madras Christian College (MCC)",
  "Sathyabama Institute of Science and Technology",
  "Hindustan Institute of Technology and Science",
  "Coimbatore Institute of Technology (CIT)",
  "Kumaraguru College of Technology (KCT)",
  "Sri Krishna College of Engineering and Technology (SKCET)",
  "Thiagarajar College of Engineering, Madurai",
  "Sastra Deemed University, Thanjavur",
  "Amrita Vishwa Vidyapeetham",
  "Karunya Institute of Technology and Sciences",
  "B.S. Abdur Rahman Crescent Institute of Science and Technology",
  "Meenakshi Sundararajan Engineering College",
  "Rajalakshmi Engineering College",
  "Saveetha Engineering College",
  "Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology",
  "Sri Venkateswara College of Engineering (SVCE)",
  "St. Joseph's College of Engineering",
  "RMK Engineering College",
  "Easwari Engineering College",
  "Kongu Engineering College",
  "Bannari Amman Institute of Technology",
  "Mepco Schlenk Engineering College"
];
export default function CandidateProfilePage() {
  const { candidate, updateProfile, isAuthenticated, isLoading } = useCandidateAuth();
  const { isDark } = usePortalTheme();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<any>({
    name: '', email: '', phone: '', gender: '', dob: '', headline: '', summary: '',
    locCountry: 'IN', locState: '', locDistrict: '', locCity: '', locAddress: '', currentCompany: '', currentRole: '', expectedSalary: '',
    preferredRoles: '', resumeUrl: '', resumeFileName: '', photoUrl: '',
    skillsArr: [],
    languages: [],
    educations: [{ degree: '', college: '', year: '', cgpa: '' }],
    experiences: [{ company: '', role: '', from: '', to: '', current: false }],
  });
  const [skillInput, setSkillInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);
  const [showATSModal, setShowATSModal] = useState(false);
  const [showResumeBuilder, setShowResumeBuilder] = useState(false);

  const activeSubscriptions = ((candidate as any)?.subscriptions || [])
    .filter((sub: any) => sub.status === 'active' && new Date(sub.expiresAt) > new Date())
    .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  const activeSubscription = activeSubscriptions[0];
  
  let hasDynamicResume = false;
  activeSubscriptions.forEach((sub: any) => {
    if (
      sub.planName === 'JS Basic Resume' ||
      sub.planName === 'JS Pro Resume' ||
      sub.planName?.includes('Company')
    ) {
      hasDynamicResume = true;
    }
  });
  
  if (!hasDynamicResume && checkFeatureAccess(activeSubscriptions, 'dynamic_resume')) {
    hasDynamicResume = true;
  }
  
  const canAccessATS = hasDynamicResume;
  
  let canAccessPro = false;
  activeSubscriptions.forEach((sub: any) => {
    if (sub.planName === 'JS Pro Resume' || sub.planName?.includes('Company') || sub.planName?.includes('Bundle') || sub.planName?.includes('49')) {
      canAccessPro = true;
    }
    try {
      const feats = JSON.parse(sub.features || '[]');
      if (feats.includes('__FOCUS__:all')) canAccessPro = true;
    } catch {}
  });
  
  if (!canAccessPro && hasDynamicResume && activeSubscriptions.some((s: any) => s.planName !== 'JS Basic Resume')) {
    canAccessPro = true; // Fallback: if they have dynamic resume and it's not the Basic package, give them Pro.
  }

  const [initialFormStr, setInitialFormStr] = useState('');
  const isDirty = initialFormStr !== '' && JSON.stringify(form) !== initialFormStr;

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const handleAnchorClick = (e: MouseEvent) => {
      if (!isDirty) return;
      const target = (e.target as HTMLElement).closest('a');
      if (target && target.href && !target.href.includes('#') && target.target !== '_blank') {
        const isInternal = target.href.startsWith(window.location.origin);
        if (isInternal) {
          if (!window.confirm("You have unsaved changes! Are you sure you want to leave without saving?")) {
            e.preventDefault();
            e.stopPropagation();
          }
        }
      }
    };
    document.addEventListener('click', handleAnchorClick, { capture: true });
    return () => document.removeEventListener('click', handleAnchorClick, { capture: true });
  }, [isDirty]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/careers/login');
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (!candidate) return;
    let skillsArr: string[] = [];
    try { skillsArr = typeof candidate.skills === 'string' ? JSON.parse(candidate.skills || '[]') : (candidate.skills || []); } catch { }

    let educations = [{ degree: '', college: '', year: '', cgpa: '' }];
    try {
      if ((candidate as any).educationJson) {
        const p = JSON.parse((candidate as any).educationJson);
        if (Array.isArray(p) && p.length) educations = p;
        else if (p) educations[0] = p;
      } else if ((candidate as any).education) {
        const p = JSON.parse((candidate as any).education);
        if (Array.isArray(p) && p.length) educations = p;
        else if (p?.degree) educations[0] = p;
        else educations[0].degree = (candidate as any).education;
      }
    } catch {
      if ((candidate as any).education) educations[0].degree = (candidate as any).education || '';
    }
    // Normalize: ensure all fields are strings (never undefined)
    educations = educations.map(e => ({
      degree:  e.degree  ?? '',
      college: e.college ?? '',
      year:    e.year    ?? '',
      cgpa:    e.cgpa    ?? '',
    }));

    let experiences = [{ company: '', role: '', from: '', to: '', current: false }];
    if (Array.isArray((candidate as any).experiences) && (candidate as any).experiences.length > 0) {
      experiences = (candidate as any).experiences.map((e: any) => ({
        company: e.companyName || '',
        role: e.jobTitle || '',
        from: e.startDate || '',
        to: e.currentlyWorking ? '' : (e.endDate || ''),
        current: Boolean(e.currentlyWorking),
      }));
    } else {
      try {
        if ((candidate as any).experience && !/\bfresher\b/i.test((candidate as any).experience)) {
          const p = JSON.parse((candidate as any).experience);
          if (Array.isArray(p) && p.length) experiences = p;
        }
      } catch {
        if ((candidate as any).experience && !/\bfresher\b/i.test((candidate as any).experience)) {
          experiences[0].role = (candidate as any).experience;
        }
      }
    }
    // Normalize: ensure all fields are defined (never undefined)
    experiences = experiences.map(e => ({
      company: e.company ?? '',
      role:    e.role    ?? '',
      from:    e.from    ?? '',
      to:      e.to      ?? '',
      current: e.current ?? false,
    }));

    let parsedLoc = { country: 'IN', state: '', district: '', city: '', address: '' };
    try {
      if (candidate.location && candidate.location.startsWith('{')) {
        const locObj = JSON.parse(candidate.location);
        parsedLoc = { country: locObj.country || 'IN', state: locObj.state || '', district: locObj.district || '', city: locObj.city || '', address: locObj.address || '' };
      } else {
        parsedLoc.city = candidate.location || '';
      }
    } catch (e) {
      parsedLoc.city = candidate.location || '';
    }

    let languages = [];
    try {
      if (candidate.languages) {
        languages = JSON.parse(candidate.languages);
      }
    } catch {}

    const initialObj = {
      name: candidate.name || '',
      email: candidate.email || '',
      phone: candidate.phone || '',
      gender: (candidate as any).gender || '',
      dob: (candidate as any).dob || '',
      headline: candidate.headline || '',
      summary: (candidate as any).summary || '',
      locCountry: parsedLoc.country,
      locState: parsedLoc.state,
      locDistrict: parsedLoc.district,
      locCity: parsedLoc.city,
      locAddress: parsedLoc.address,
      currentCompany: candidate.currentCompany || '',
      currentRole: candidate.currentRole || '',
      expectedSalary: candidate.expectedSalary || '',
      preferredRoles: (candidate as any).preferredRoles || '',
      preferredLocations: (candidate as any).preferredLocations || '',
      currentSalary: (candidate as any).currentSalary || '',
      noticePeriod: (candidate as any).noticePeriod || '',
      resumeUrl: (candidate as any).resumeUrl || '',
      photoUrl: (candidate as any).photoUrl || '',
      resumeFileName: '',
      skillsArr,
      languages,
      educations,
      experiences,
    };
    setForm(initialObj);
    setInitialFormStr(JSON.stringify(initialObj));
  }, [candidate]);

  const completionConditions = [
    form.name, 
    form.email,
    form.phone, 
    form.gender,
    form.headline, 
    form.summary, 
    (form.locState && form.locCity),
    form.educations?.[0]?.degree, 
    form.educations?.[0]?.college,
    form.skillsArr?.length > 0,
    (Boolean(form.experiences?.[0]?.company && form.experiences?.[0]?.role) || /\bfresher\b/i.test((candidate as any)?.experience || '') || Boolean(form.educations?.[0]?.cgpa)), // valid exp, fresher, or cgpa
    form.resumeUrl,
    form.preferredRoles
  ];
  const filledConditions = completionConditions.filter(Boolean).length;
  const profilePercent = Math.round((filledConditions / completionConditions.length) * 100);

  const missingFields: string[] = [];
  if (!form.name) missingFields.push('Full Name');
  if (!form.email) missingFields.push('Email');
  if (!form.phone) missingFields.push('Phone Number');
  if (!form.gender) missingFields.push('Gender');
  if (!form.dob) missingFields.push('Date of Birth');
  if (!form.headline) missingFields.push('Headline');
  if (!form.summary) missingFields.push('Summary');
  if (!form.locCountry || !form.locState || !form.locCity) missingFields.push('Location');
  if (!form.preferredRoles) missingFields.push('Department / Field');
  if (!form.educations?.[0]?.degree || !form.educations?.[0]?.college) missingFields.push('Education Details');
  if (!form.skillsArr || form.skillsArr.length === 0) missingFields.push('Skills');
  if (!form.experiences?.[0]?.company && !form.experiences?.[0]?.role && !/\bfresher\b/i.test((candidate as any)?.experience || '') && !form.educations?.[0]?.cgpa) missingFields.push('Experience Details');
  if (!form.resumeUrl) missingFields.push('Resume');

  const addSkill = () => {
    const s = skillInput.trim();
    if (!s || form.skillsArr.includes(s)) return;
    setForm({ ...form, skillsArr: [...form.skillsArr, s] });
    setSkillInput('');
  };

  const addExperience = () => setForm({ ...form, experiences: [...form.experiences, { company: '', role: '', from: '', to: '', current: false }] });
  const removeExperience = (i: number) => setForm({ ...form, experiences: form.experiences.filter((_: any, idx: number) => idx !== i) });
  const updateExp = (i: number, field: string, val: any) => {
    const updated = [...form.experiences];
    updated[i] = { ...updated[i], [field]: val };
    setForm({ ...form, experiences: updated });
  };

  const addLanguage = () => setForm({ ...form, languages: [...form.languages, { language: '', proficiency: 'Intermediate' }] });
  const removeLanguage = (i: number) => setForm({ ...form, languages: form.languages.filter((_: any, idx: number) => idx !== i) });
  const updateLanguage = (i: number, field: string, val: any) => {
    const updated = [...form.languages];
    updated[i] = { ...updated[i], [field]: val };
    setForm({ ...form, languages: updated });
  };

  const addEducation = () => setForm({ ...form, educations: [...form.educations, { degree: '', college: '', year: '', cgpa: '' }] });
  const removeEducation = (i: number) => setForm({ ...form, educations: form.educations.filter((_: any, idx: number) => idx !== i) });
  const updateEdu = (i: number, field: string, val: any) => {
    const updated = [...form.educations];
    updated[i] = { ...updated[i], [field]: val };
    setForm({ ...form, educations: updated });
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      if (fileRef.current) fileRef.current.value = '';
      if (e.target) e.target.value = '';
      return;
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    if (fileExt !== 'pdf') {
      toast.error('Only PDF files are allowed.');
      if (fileRef.current) fileRef.current.value = '';
      if (e.target) e.target.value = '';
      return;
    }

    setUploading(true);
    const toastId = toast.loading('Uploading resume...');
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (candidate?.id) fd.append('candidateId', candidate.id);
      const res = await fetch('/api/upload/resume', { method: 'POST', body: fd });
      if (res.ok) {
        const { url, name, extractedData } = await res.json();
        let newForm = { ...form, resumeUrl: url, resumeFileName: name || file.name };

        if (extractedData) {
          let updatedFields = [];
          if (extractedData.email && extractedData.email !== form.email) { newForm.email = extractedData.email; updatedFields.push('Email'); }
          if (extractedData.phone && extractedData.phone !== form.phone) { newForm.phone = extractedData.phone; updatedFields.push('Phone'); }
          if (extractedData.skillsArr && extractedData.skillsArr.length > 0) {
            const originalLength = form.skillsArr.length;
            const mergedSkills = new Set([...form.skillsArr, ...extractedData.skillsArr]);
            newForm.skillsArr = Array.from(mergedSkills);
            if (newForm.skillsArr.length > originalLength) updatedFields.push('Skills');
          }

          if (updatedFields.length > 0) {
            toast.success(`Auto-filled: ${updatedFields.join(', ')}`, { id: toastId });
          } else {
            toast.success('Resume uploaded successfully!', { id: toastId });
          }
        } else {
          toast.success('Resume uploaded successfully!', { id: toastId });
        }

        setForm(newForm);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || 'Resume upload failed. Please try again.', { id: toastId });
      }
    } catch (err: any) {
      console.error('Resume upload error:', err);
      toast.error('Network error during upload. Please check connection.', { id: toastId });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
      if (e.target) e.target.value = '';
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photo size must be less than 5MB");
      if (photoRef.current) photoRef.current.value = '';
      if (e.target) e.target.value = '';
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error("Please upload a valid image file.");
      if (photoRef.current) photoRef.current.value = '';
      if (e.target) e.target.value = '';
      return;
    }

    setPhotoUploading(true);
    const toastId = toast.loading('Uploading photo...');
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not process the selected photo.');
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const jpeg = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the selected photo.'))), 'image/jpeg', 0.82);
      });
      const fd = new FormData();
      fd.append('file', new File([jpeg], `avatar_${Date.now()}.jpg`, { type: 'image/jpeg' }));
      if (candidate?.id) fd.append('candidateId', candidate.id);
      const res = await fetch('/api/upload/photo', { method: 'POST', body: fd });
      if (res.ok) {
        const { url } = await res.json();
        setForm({ ...form, photoUrl: url });
        toast.success('Photo uploaded successfully!', { id: toastId });
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || 'Photo upload failed. Please try again.', { id: toastId });
      }
    } catch (err) {
      toast.error('Network error uploading photo', { id: toastId });
    } finally {
      setPhotoUploading(false);
      if (photoRef.current) photoRef.current.value = '';
      if (e.target) e.target.value = '';
    }
  };

  const handleSave = async () => {
    if (!form.name || form.name.trim() === '') {
      toast.error('Full Name is mandatory');
      return;
    }
    if (!form.email || form.email.trim() === '') {
      toast.error('Email is mandatory');
      return;
    }
    if (!form.phone || form.phone.trim() === '') {
      toast.error('Phone Number is mandatory');
      return;
    }
    if (!form.gender) {
      toast.error('Gender is mandatory');
      return;
    }
    if (!form.dob) {
      toast.error('Date of Birth is mandatory');
      return;
    }
    if (!form.locCountry || !form.locState || !form.locDistrict || !form.locCity || form.locCity.trim() === '') {
      toast.error('Location Details are mandatory');
      return;
    }
    if (!form.educations?.[0]?.degree || form.educations[0].degree.trim() === '' || !form.educations?.[0]?.college || form.educations[0].college.trim() === '') {
      toast.error('Education Details (Degree & College) are mandatory');
      return;
    }
    if (!form.preferredRoles || form.preferredRoles.trim() === '') {
      toast.error('Department / Preferred Field is mandatory');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: candidate?.id,
        name: form.name,
        phone: form.phone,
        gender: form.gender,
        dob: form.dob,
        headline: form.headline,
        summary: form.summary,
        location: JSON.stringify({ country: form.locCountry, state: form.locState, district: form.locDistrict, city: form.locCity, address: form.locAddress }),
        currentCompany: form.currentCompany,
        currentRole: form.currentRole,
        expectedSalary: form.expectedSalary,
        preferredRoles: form.preferredRoles,
        preferredLocations: form.preferredLocations,
        currentSalary: form.currentSalary,
        noticePeriod: form.noticePeriod,
        resumeUrl: form.resumeUrl || '',
        photoUrl: form.photoUrl || '',
        skills: JSON.stringify(form.skillsArr),
        languages: JSON.stringify(form.languages),
        education: JSON.stringify(form.educations),
        experience: JSON.stringify(form.experiences),
      };
      const res = await fetch('/api/candidate-auth/profile', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (res.ok) {
        const updated = await res.json();
        updateProfile(updated);
        setInitialFormStr(JSON.stringify(form));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        const errorData = await res.json().catch(() => ({}));
        alert(`Failed to save profile: ${errorData.error || res.statusText || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('An unexpected error occurred while saving profile.');
    } finally { setSaving(false); }
  };

  if (!candidate) return null;

  const calculateAge = (dob: string) => {
    if (!dob) return '';
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return '';
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? `${age} years` : '';
  };

  return (
    <DashboardLayout>
      <div className="profile-header-wrap" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        <div style={{ minWidth: 0, maxWidth: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: 8, flexWrap: 'wrap', maxWidth: '100%' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 900, color: isDark ? 'white' : '#0f172a', letterSpacing: '-0.5px', margin: 0 }}>My Profile</h1>
            {((candidate as any)?.megaJobFairTag || (candidate as any)?.megaJobFairRegistrations?.[0]?.tagNumber) && (
              <Link
                href="/careers/mega-job-fair"
                style={{
                  background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                  color: 'white',
                  padding: '4px 14px',
                  borderRadius: '99px',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 10px rgba(2,132,199,0.35)',
                  textDecoration: 'none',
                }}
                className="hover:scale-105 transition-transform"
                title="View Official Mega Job Fair Entry Pass"
              >
                <Ticket size={14} />
                <span>Mega Job Fair Tag:</span>
                <span style={{ fontFamily: 'monospace', fontWeight: 900, letterSpacing: '0.5px' }}>
                  {(candidate as any)?.megaJobFairTag || (candidate as any)?.megaJobFairRegistrations?.[0]?.tagNumber}
                </span>
                <span style={{ fontSize: '10px', background: 'rgba(255,255,255,0.25)', padding: '1px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                  Pass Active →
                </span>
              </Link>
            )}
            {(candidate as any)?.hasHrContactPackage && (
              <span style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', padding: '4px 12px', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px', boxShadow: '0 2px 10px rgba(245,158,11,0.3)' }}>
                👑 Premium Package Active
              </span>
            )}
          </div>
          <p style={{ color: isDark ? '#94a3b8' : '#64748b', fontSize: '1rem', margin: 0 }}>Complete your profile to get better job recommendations.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {saved && <motion.span initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} style={{ color: '#34d399', fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle size={16} /> Saved!</motion.span>}
          <button onClick={handleSave} disabled={saving} style={{ background: 'linear-gradient(135deg,#0ea5e9,#0077B6)', color: 'white', border: 'none', borderRadius: 12, padding: '0.875rem 1.75rem', fontWeight: 800, fontSize: '0.95rem', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 4px 15px rgba(14,165,233,0.3)', transition: 'transform 0.2s' }} className="hover:scale-105">
            <Save size={18} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </div>

      {((candidate as any)?.megaJobFairTag || (candidate as any)?.megaJobFairRegistrations?.[0]?.tagNumber) && (
        <div
          style={{
            background: 'linear-gradient(135deg, #03045E 0%, #0077B6 60%, #0096C7 100%)',
            borderRadius: 20,
            padding: '1.25rem 1.75rem',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
            flexWrap: 'wrap',
            boxShadow: '0 10px 25px -5px rgba(0, 119, 182, 0.35)',
            marginBottom: '2rem',
            border: '1px solid rgba(255,255,255,0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.18)',
                padding: '12px',
                borderRadius: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(4px)',
              }}
            >
              <Ticket size={28} color="#38bdf8" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#7dd3fc' }}>
                  Mega Job Fair 2026 • Official Candidate Pass
                </span>
                <span style={{ background: '#10b981', color: 'white', fontSize: '10px', fontWeight: 900, padding: '2px 8px', borderRadius: 99, textTransform: 'uppercase' }}>
                  Registered
                </span>
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, fontFamily: 'monospace', letterSpacing: '1px', marginTop: 2 }}>
                TAG ID:{' '}
                <span style={{ color: '#fde047' }}>
                  {(candidate as any)?.megaJobFairTag || (candidate as any)?.megaJobFairRegistrations?.[0]?.tagNumber}
                </span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#e0f2fe' }}>
                Present this Tag ID at entry gate and interview booths. Download or print your Hall Ticket pass anytime.
              </p>
            </div>
          </div>

          <Link
            href="/careers/mega-job-fair"
            style={{
              background: 'white',
              color: '#0077B6',
              fontWeight: 900,
              fontSize: '0.875rem',
              padding: '0.75rem 1.5rem',
              borderRadius: 14,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              whiteSpace: 'nowrap',
            }}
            className="hover:scale-105 active:scale-95 transition-transform"
          >
            <span>View & Print Hall Ticket Pass</span>
            <span>→</span>
          </Link>
        </div>
      )}

      <div className="profile-layout-grid" style={{ gap: '2rem', alignItems: 'start' }}>
        {/* Left: Form sections */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Basic Information */}
          <Section title="Basic Information" icon={<User size={20} color="#38bdf8" />}>
            <div className="profile-photo-wrap" style={{ display: 'flex', alignItems: 'center', gap: '2rem', marginBottom: '1rem' }}>
              <div style={{ position: 'relative' }}>
                <div
                  onClick={() => {
                    if (form.photoUrl) {
                      setPhotoPreviewOpen(true);
                    } else {
                      photoRef.current?.click();
                    }
                  }}
                  title={form.photoUrl ? 'Click to view photo' : 'Upload photo'}
                  style={{ width: 120, height: 140, borderRadius: 16, background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.02)', border: `2px dashed ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', position: 'relative' }}
                  className="group hover:opacity-90 transition-opacity"
                >
                  {form.photoUrl ? (
                    <>
                      <Image src={form.photoUrl} alt="Profile" fill style={{ objectFit: 'cover' }} unoptimized={true} />
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setForm({ ...form, photoUrl: '' }); }}
                        style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(239, 68, 68, 0.9)', border: 'none', borderRadius: '50%', width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}
                        title="Remove Photo"
                        className="opacity-0 group-hover:opacity-100 hover:scale-110 transition-all duration-200"
                      >
                        <X size={14} color="white" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); photoRef.current?.click(); }}
                        style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(20, 43, 80, 0.88)', border: 'none', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }}
                        title="Change Photo"
                        aria-label="Change Photo"
                      >
                        <Camera size={14} color="white" />
                      </button>
                    </>
                  ) : (
                    <>
                      <Camera size={28} color="#94a3b8" style={{ marginBottom: 8 }} />
                      <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>Add Photo</span>
                    </>
                  )}
                  {photoUploading && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ color: 'white', fontSize: '0.8rem', fontWeight: 600 }}>Uploading...</span>
                    </div>
                  )}
                </div>
                <input type="file" ref={photoRef} onChange={handlePhotoUpload} accept="image/jpeg,image/png,image/webp,image/*" style={{ display: 'none' }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ color: isDark ? '#e2e8f0' : '#475569', fontSize: '0.95rem', marginBottom: '0.5rem' }}>Upload your passport size photo.</p>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', lineHeight: 1.5 }}>Max size 5MB. Formats: JPG, PNG, WEBP. <br />A professional photo helps recruiters identify you easily and makes your profile stand out.</p>
              </div>
            </div>
            <Grid2>
              <Field label="Full Name *">
                <input style={getINPUT(isDark)} value={form.name} onChange={e => setForm({ ...form, name: e.target.value.replace(/[^a-zA-Z\s.]/g, '') })} placeholder="Your full name" className="focus:border-[#2563EB]" />
              </Field>
              <Field label="Email Address">
                <input style={getINPUT(isDark)} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="Your email address" className="focus:border-[#2563EB]" />
              </Field>
            </Grid2>
            <Grid2>
              <Field label="Phone Number *">
                <input style={getINPUT(isDark)} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/[^0-9+]/g, '') })} placeholder="Your mobile number" className="focus:border-[#2563EB]" maxLength={15} />
              </Field>
              <Field label="Gender *">
                <select style={getINPUT(isDark)} value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="focus:border-[#2563EB] appearance-none">
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </Field>
            </Grid2>
            <Grid2>
              <Field label="Date of Birth *">
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', width: '100%', minWidth: 0 }}>
                  <input 
                    type="date" 
                    style={{ ...getINPUT(isDark), flex: '1 1 180px', minWidth: 0, width: '100%' }} 
                    value={form.dob} 
                    onChange={e => setForm({ ...form, dob: e.target.value })} 
                    className="focus:border-[#2563EB] [color-scheme:light] dark:[color-scheme:dark]" 
                  />
                  {form.dob && (
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#38bdf8' : '#0077B6', background: isDark ? 'rgba(56,189,248,0.1)' : 'rgba(0,119,182,0.1)', padding: '0.45rem 0.75rem', borderRadius: '8px', whiteSpace: 'nowrap' }}>
                      Age: {calculateAge(form.dob)}
                    </span>
                  )}
                </div>
              </Field>
              <div></div> {/* Empty div to keep the Grid2 balanced if needed, or you could put another field here */}
            </Grid2>
            <div style={{ marginTop: 24, marginBottom: 8, fontSize: '1rem', fontWeight: 700, color: isDark ? 'white' : '#0f172a' }}>Location Details</div>
            <Grid2>
              <Field label="Country *">
                <select style={getINPUT(isDark)} value={form.locCountry} onChange={e => setForm({ ...form, locCountry: e.target.value, locState: '', locDistrict: '' })} className="focus:border-[#2563EB] appearance-none">
                  <option value="">Select Country</option>
                  {Country.getAllCountries().map(c => <option key={c.isoCode} value={c.isoCode}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="State / Province *">
                <select style={getINPUT(isDark)} value={form.locState} onChange={e => setForm({ ...form, locState: e.target.value, locDistrict: '' })} className="focus:border-[#2563EB] appearance-none">
                  <option value="">Select State</option>
                  {form.locCountry ? State.getStatesOfCountry(form.locCountry).map(s => <option key={s.isoCode} value={s.isoCode}>{s.name}</option>) : <option value="">Select Country first</option>}
                </select>
              </Field>
            </Grid2>
            <Grid2>
              <Field label="City / District *">
                <select style={getINPUT(isDark)} value={form.locDistrict} onChange={e => setForm({ ...form, locDistrict: e.target.value })} className="focus:border-[#2563EB] appearance-none">
                  <option value="">Select City/District</option>
                  {form.locState ? City.getCitiesOfState(form.locCountry, form.locState).map(c => <option key={c.name} value={c.name}>{c.name}</option>) : <option value="">Select State first</option>}
                </select>
              </Field>
              <Field label="Specific Locality / Area *">
                <input style={getINPUT(isDark)} value={form.locCity} onChange={e => setForm({ ...form, locCity: e.target.value })} placeholder="e.g. Anna Nagar" className="focus:border-[#2563EB]" />
              </Field>
            </Grid2>
            <Field label="Full Address" full>
              <input style={getINPUT(isDark)} value={form.locAddress} onChange={e => setForm({ ...form, locAddress: e.target.value })} placeholder="Door No, Street Name" className="focus:border-[#2563EB]" />
            </Field>
            <Field label="Professional Headline" full>
              <input style={getINPUT(isDark)} value={form.headline} onChange={e => setForm({ ...form, headline: e.target.value })} placeholder="e.g. Senior React Developer | 5 Years Exp" className="focus:border-[#2563EB]" />
            </Field>
            <Field label="Professional Summary" full>
              <textarea style={{ ...getINPUT(isDark), resize: 'vertical', minHeight: 120, fontFamily: 'inherit', lineHeight: 1.6 }} value={form.summary} onChange={e => setForm({ ...form, summary: e.target.value })} placeholder="Write a short summary about your skills..." rows={4} className="focus:border-[#2563EB]" maxLength={1000} />
              <div style={{ textAlign: 'right', fontSize: '0.75rem', color: isDark ? '#94a3b8' : '#64748b', marginTop: '4px' }}>
                {(form.summary || '').length} / 1000
              </div>
            </Field>
          </Section>

          {/* Education */}
          <Section title="Education" icon={<GraduationCap size={20} color="#38bdf8" />}>
            {form.educations.map((edu: any, i: number) => (
              <div key={i} style={{ border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, borderRadius: 16, padding: '1.5rem', position: 'relative', background: isDark ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.02)', marginBottom: i < form.educations.length - 1 ? '1.5rem' : 0 }}>
                {form.educations.length > 1 && (
                  <button onClick={() => removeEducation(i)} style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(239, 68, 68, 0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer' }}>
                    <Trash2 size={16} color="#ef4444" />
                  </button>
                )}
                <Grid2>
                  <Field label="Degree / Course *">
                    <SmartSelector value={edu.degree} onChange={val => updateEdu(i, 'degree', val)} isDark={isDark} options={DEGREES} placeholder="Select Degree/Course" searchPlaceholder="Search degree..." />
                  </Field>
                  <Field label="College / University Name *">
                    <SmartSelector value={edu.college} onChange={val => updateEdu(i, 'college', val)} isDark={isDark} options={COLLEGES} placeholder="Select College/University" searchPlaceholder="Search college..." />
                  </Field>
                </Grid2>
                <Grid2>
                  <Field label="CGPA / Percentage">
                    <input style={getINPUT(isDark)} value={edu.cgpa} onChange={e => updateEdu(i, 'cgpa', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 8.5" className="focus:border-[#2563EB]" />
                  </Field>
                  <Field label="Year of Passing">
                    <input style={getINPUT(isDark)} value={edu.year} onChange={e => updateEdu(i, 'year', e.target.value)} placeholder="e.g. 2022" type="number" className="focus:border-[#2563EB]" />
                  </Field>
                </Grid2>
              </div>
            ))}
            <button onClick={addEducation} style={{ display: 'flex', alignItems: 'center', gap: 8, border: `1px dashed ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`, borderRadius: 12, padding: '1rem', background: 'transparent', color: '#00B4D8', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', width: '100%', justifyContent: 'center', marginTop: '1rem' }} className={isDark ? "hover:bg-white/5" : "hover:bg-black/5"}>
              <Plus size={18} /> Add Another Education
            </button>
          </Section>

          {/* Experience */}
          <Section title="Work Experience" icon={<Briefcase size={20} color="#38bdf8" />}>
            {form.experiences.map((exp: any, i: number) => (
              <div key={i} style={{ border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, borderRadius: 16, padding: '1.5rem', position: 'relative', background: isDark ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.02)', marginBottom: i < form.experiences.length - 1 ? '1.5rem' : 0 }}>
                {form.experiences.length > 1 && (
                  <button onClick={() => removeExperience(i)} style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(239, 68, 68, 0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer' }}>
                    <Trash2 size={16} color="#ef4444" />
                  </button>
                )}
                <Grid2>
                  <Field label="Company Name">
                    <input style={getINPUT(isDark)} value={exp.company} onChange={e => updateExp(i, 'company', e.target.value)} placeholder="e.g. Startup Inc." className="focus:border-[#2563EB]" />
                  </Field>
                  <Field label="Job Title / Role">
                    <input style={getINPUT(isDark)} value={exp.role} onChange={e => updateExp(i, 'role', e.target.value)} placeholder="e.g. Software Developer" className="focus:border-[#2563EB]" />
                  </Field>
                </Grid2>
                <Grid2>
                  <Field label="From (Year)">
                    <input style={getINPUT(isDark)} value={exp.from} onChange={e => updateExp(i, 'from', e.target.value)} placeholder="e.g. 2020" className="focus:border-[#2563EB]" />
                  </Field>
                  <Field label="To (Year / Present)">
                    <input style={getINPUT(isDark)} value={exp.to} onChange={e => updateExp(i, 'to', e.target.value)} placeholder="e.g. 2023" disabled={exp.current} className="focus:border-[#2563EB]" />
                  </Field>
                </Grid2>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: isDark ? '#cbd5e1' : '#475569', cursor: 'pointer', marginTop: '1rem' }}>
                  <input type="checkbox" checked={exp.current} onChange={e => {
                    const checked = e.target.checked;
                    const updated = [...form.experiences];
                    updated[i] = { ...updated[i], current: checked };
                    if (checked) updated[i].to = 'Present';
                    setForm({ ...form, experiences: updated });
                  }} style={{ width: 16, height: 16 }} />
                  <span>I currently work here</span>
                </label>
              </div>
            ))}
            <button onClick={addExperience} style={{ display: 'flex', alignItems: 'center', gap: 8, border: `1px dashed ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`, borderRadius: 12, padding: '1rem', background: 'transparent', color: '#00B4D8', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', width: '100%', justifyContent: 'center', marginTop: '1rem' }} className={isDark ? "hover:bg-white/5" : "hover:bg-black/5"}>
              <Plus size={18} /> Add Another Experience
            </button>

            <div style={{ marginTop: '1rem' }}>
              <Grid2>
                <Field label="Current Salary">
                  <select style={getINPUT(isDark)} value={form.currentSalary || ''} onChange={e => setForm({ ...form, currentSalary: e.target.value })} className="focus:border-[#2563EB] appearance-none">
                    <option value="">Select Current Salary</option>
                    {SALARY_RANGES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Expected Salary">
                  <select style={getINPUT(isDark)} value={form.expectedSalary} onChange={e => setForm({ ...form, expectedSalary: e.target.value })} className="focus:border-[#2563EB] appearance-none">
                    <option value="">Select Expected Salary</option>
                    {SALARY_RANGES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
              </Grid2>
              <div style={{ marginTop: '1.5rem' }}></div>
              <Grid2>
                <Field label="Notice Period / Availability">
                  <select style={getINPUT(isDark)} value={form.noticePeriod || ''} onChange={e => setForm({ ...form, noticePeriod: e.target.value })} className="focus:border-[#2563EB] appearance-none">
                    <option value="">Select Notice Period</option>
                    {NOTICE_PERIODS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Preferred Work Locations">
                  <input 
                    style={getINPUT(isDark)} 
                    value={form.preferredLocations || ''} 
                    onChange={e => setForm({ ...form, preferredLocations: e.target.value })} 
                    placeholder="e.g. Bangalore, Remote, Chennai" 
                    className="focus:border-[#2563EB]" 
                  />
                </Field>
              </Grid2>
              <div style={{ marginTop: '1.5rem' }}></div>
              <Grid2>
                <Field label="Department / Preferred Field *">
                  <select
                    style={getINPUT(isDark)}
                    value={DEPARTMENTS.includes(form.preferredRoles as any) || form.preferredRoles === '' ? form.preferredRoles : 'Other'}
                    onChange={e => {
                      if (e.target.value === 'Other') {
                        setForm({ ...form, preferredRoles: 'Other' });
                      } else {
                        setForm({ ...form, preferredRoles: e.target.value });
                      }
                    }}
                    className="focus:border-[#2563EB] appearance-none"
                  >
                    <option value="">Select your Department / Field</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    <option value="Other">Other (Type below)</option>
                  </select>
                  {(form.preferredRoles === 'Other' || (!DEPARTMENTS.includes(form.preferredRoles as any) && form.preferredRoles !== '')) && (
                    <input
                      style={{ ...getINPUT(isDark), marginTop: 8 }}
                      value={form.preferredRoles === 'Other' ? '' : form.preferredRoles}
                      onChange={e => setForm({ ...form, preferredRoles: e.target.value })}
                      placeholder="Type your department / field here..."
                      className="focus:border-[#2563EB]"
                    />
                  )}
                </Field>
              </Grid2>
            </div>
          </Section>

          {/* Skills */}
          <Section title="Skills & Expertise" icon={<Star size={20} color="#38bdf8" />}>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                placeholder="Type a skill and press Enter"
                style={{ ...getINPUT(isDark), flex: 1 }} className="focus:border-[#2563EB]" />
              <button onClick={addSkill} style={{ background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', color: isDark ? 'white' : '#0f172a', border: 'none', borderRadius: 12, padding: '0 1.5rem', fontWeight: 700, cursor: 'pointer' }} className={isDark ? "hover:bg-white/20" : "hover:bg-black/10"}>Add</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1rem' }}>
              {form.skillsArr.map((s: string, i: number) => (
                <span key={i} style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.3)', color: isDark ? '#7dd3fc' : '#03045E', borderRadius: 8, padding: '0.4rem 0.8rem', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  {s}
                  <button onClick={() => setForm({ ...form, skillsArr: form.skillsArr.filter((_: any, j: number) => j !== i) })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#00B4D8', padding: 0, display: 'flex' }}><X size={14} /></button>
                </span>
              ))}
              {form.skillsArr.length === 0 && <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No skills added yet.</p>}
            </div>
          </Section>

          {/* Languages */}
          <Section title="Languages" icon={<Star size={20} color="#38bdf8" />}>
            {form.languages.map((lang: any, i: number) => (
              <div key={i} className="profile-language-row" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1rem', width: '100%' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Field label="Language">
                    <input style={getINPUT(isDark)} value={lang.language} onChange={e => updateLanguage(i, 'language', e.target.value)} placeholder="e.g. English, Hindi, Tamil" className="focus:border-[#2563EB]" />
                  </Field>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Field label="Proficiency">
                    <select style={getINPUT(isDark)} value={lang.proficiency} onChange={e => updateLanguage(i, 'proficiency', e.target.value)} className="focus:border-[#2563EB] appearance-none">
                      <option value="Basic">Basic</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Fluent">Fluent / Advanced</option>
                      <option value="Native">Native / Bilingual</option>
                    </select>
                  </Field>
                </div>
                <button onClick={() => removeLanguage(i)} className="profile-language-delete-btn" style={{ marginTop: 28, background: 'rgba(239, 68, 68, 0.1)', border: 'none', borderRadius: 12, padding: '12px', cursor: 'pointer', height: 46 }}>
                  <Trash2 size={20} color="#ef4444" />
                </button>
              </div>
            ))}
            <button onClick={addLanguage} style={{ display: 'flex', alignItems: 'center', gap: 8, border: `1px dashed ${isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)'}`, borderRadius: 12, padding: '1rem', background: 'transparent', color: '#00B4D8', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', width: '100%', justifyContent: 'center' }} className={isDark ? "hover:bg-white/5" : "hover:bg-black/5"}>
              <Plus size={18} /> Add Language
            </button>
          </Section>
        </div>

        {/* Right sidebar */}
        <div className="profile-right-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', position: 'sticky', top: 100, minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
          {/* Completion Widget */}
          <div style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderRadius: 24, padding: '2rem', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}` }}>
            <h3 style={{ fontWeight: 800, fontSize: '1.15rem', color: isDark ? 'white' : '#0f172a', marginBottom: '1.5rem' }}>Profile Strength</h3>

            <div style={{ position: 'relative', width: 140, height: 140, margin: '0 auto 1.5rem' }}>
              <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="50" cy="50" r="45" fill="none" stroke={isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} strokeWidth="8" />
                <circle cx="50" cy="50" r="45" fill="none" stroke="url(#gradient)" strokeWidth="8" strokeDasharray="283" strokeDashoffset={283 - (283 * profilePercent) / 100} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#0077B6" />
                  </linearGradient>
                </defs>
              </svg>
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <span style={{ fontSize: '2rem', fontWeight: 900, color: isDark ? 'white' : '#0f172a' }}>{profilePercent}%</span>
              </div>
            </div>

            {profilePercent < 100 ? (
              <div style={{ marginTop: '1rem' }}>
                <p style={{ fontSize: '0.9rem', color: isDark ? '#cbd5e1' : '#64748b', textAlign: 'center', lineHeight: 1.5, marginBottom: '1rem' }}>
                  Complete your profile to increase your chances of being matched.
                </p>
                {missingFields.length > 0 && (
                  <div style={{ background: isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2', border: `1px solid ${isDark ? 'rgba(239, 68, 68, 0.2)' : '#fecaca'}`, borderRadius: 12, padding: '1rem' }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: isDark ? '#f87171' : '#b91c1c', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle size={14} /> Pending Fields:
                    </p>
                    <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.8rem', color: isDark ? '#fca5a5' : '#ef4444', lineHeight: 1.6 }}>
                      {missingFields.slice(0, 5).map(f => <li key={f}>{f}</li>)}
                      {missingFields.length > 5 && <li>+{missingFields.length - 5} more...</li>}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: '0.9rem', color: '#34d399', textAlign: 'center', fontWeight: 600 }}>
                Looking good! Your profile is 100% complete.
              </p>
            )}
          </div>

          {/* Resume Upload */}
          <div style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderRadius: 24, padding: '2rem', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}` }}>
            <h3 style={{ fontWeight: 800, fontSize: '1.15rem', color: isDark ? 'white' : '#0f172a', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileText size={20} color="#38bdf8" /> Resume
            </h3>
            {form.resumeUrl ? (
              <div style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: 12, padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <CheckCircle size={20} color="#38bdf8" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: isDark ? '#e0f2fe' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {form.resumeFileName || 'Resume uploaded'}
                    </div>
                    <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                      <button onClick={(e) => openResumeSafe(form.resumeUrl, e)} style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.8rem', color: isDark ? '#38bdf8' : '#0077B6', textDecoration: 'underline', fontWeight: 600, cursor: 'pointer' }}>View Resume</button>
                      <button onClick={(e) => downloadResumeSafe(form.resumeUrl, form.resumeFileName || 'Resume.pdf', e)} style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#475569', textDecoration: 'underline', fontWeight: 600, cursor: 'pointer' }}>Download File</button>
                    </div>
                  </div>
                  <button onClick={() => setForm({ ...form, resumeUrl: '', resumeFileName: '' })} style={{ background: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)', border: 'none', borderRadius: 8, padding: 6, cursor: 'pointer', color: '#94a3b8' }} className={isDark ? "hover:text-white" : "hover:text-black"}>
                    <X size={16} />
                  </button>
                </div>
              </div>
            ) : null}
            <input
              id="candidate-resume-input"
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleResumeUpload}
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden', pointerEvents: 'none' }}
            />
            <label
              htmlFor="candidate-resume-input"
              style={{
                width: '100%',
                border: `2px dashed ${isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'}`,
                borderRadius: 16,
                padding: '1.5rem',
                background: isDark ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.03)',
                cursor: uploading ? 'wait' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                transition: 'all 0.2s',
                boxSizing: 'border-box',
                touchAction: 'manipulation',
                pointerEvents: uploading ? 'none' : 'auto'
              }}
              className="hover:bg-[#2563EB]/10 hover:border-[#2563EB]/50"
            >
              <UploadCloud size={28} color={uploading ? '#94a3b8' : (isDark ? '#00B4D8' : '#0077B6')} />
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: uploading ? '#94a3b8' : (isDark ? 'white' : '#0f172a'), textAlign: 'center' }}>
                {uploading ? 'Uploading Resume...' : form.resumeUrl ? 'Replace Resume' : 'Upload Resume'}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#64748b', textAlign: 'center' }}>PDF, DOCX up to 5MB</span>
            </label>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="profile-action-btn-wrap" style={{ marginTop: '2.5rem', marginBottom: '2rem', display: 'flex', gap: '1.25rem', flexWrap: 'wrap', justifyContent: 'center', borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, paddingTop: '2.5rem', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', width: '100%', maxWidth: '380px', justifyContent: 'center' }}>
          {saved && <motion.span initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} style={{ color: '#34d399', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle size={18} /> Saved!</motion.span>}
          <button
            onClick={handleSave} disabled={saving}
            className="profile-action-btn hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', border: 'none',
              padding: '1rem 2rem', borderRadius: 16, fontSize: '1.05rem', fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 10, cursor: saving ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
              boxShadow: '0 10px 25px rgba(16,185,129,0.3)',
              textAlign: 'center', justifyContent: 'center', maxWidth: '100%'
            }}
          >
            <Save size={20} />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>

        <button
          onClick={() => window.print()}
          className={`profile-action-btn ${isDark ? "hover:bg-white/10 hover:-translate-y-1" : "hover:bg-black/5 hover:-translate-y-1"}`}
          style={{
            background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)', color: isDark ? 'white' : '#0f172a', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
            padding: '1rem 2rem', borderRadius: 16, fontSize: '1.05rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', transition: 'all 0.2s',
            boxShadow: isDark ? '0 10px 25px rgba(0,0,0,0.2)' : '0 10px 25px rgba(0,0,0,0.05)',
            textAlign: 'center', justifyContent: 'center', maxWidth: '100%'
          }}
        >
          <Download size={20} color="#38bdf8" />
          Save Profile Enrollment Form
        </button>

        <button
          onClick={() => {
            router.push('/careers/ats-score');
          }}
          className="profile-action-btn hover:scale-105"
          style={{
            background: 'linear-gradient(135deg, #0077B6, #00B4D8)', color: 'white', border: 'none',
            padding: '1rem 2rem', borderRadius: 16, fontSize: '1.05rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', transition: 'all 0.2s',
            boxShadow: '0 10px 25px rgba(0,180,216,0.3)',
            textAlign: 'center', justifyContent: 'center', maxWidth: '100%'
          }}
        >
          <FileText size={20} />
          Free ATS Resume
        </button>
      </div>

      {/* Invoices Section */}
      {(candidate as any)?.invoices && (candidate as any).invoices.length > 0 && (
        <div style={{ marginTop: '4rem', width: '100%', maxWidth: '100vw' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 10 }}>
             <FileText size={24} color="#00B4D8" /> My Invoices
          </h2>
          <div className="invoices-wrap" style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'white', borderRadius: 24, padding: '2rem', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`, overflowX: 'auto', maxWidth: '100%' }}>
            <table style={{ width: '100%', minWidth: 600, borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, textAlign: 'left', color: isDark ? '#94a3b8' : '#64748b' }}>
                  <th style={{ padding: '1rem', fontWeight: 600 }}>Date</th>
                  <th style={{ padding: '1rem', fontWeight: 600 }}>Invoice No.</th>
                  <th style={{ padding: '1rem', fontWeight: 600 }}>Plan Name</th>
                  <th style={{ padding: '1rem', fontWeight: 600 }}>Amount</th>
                  <th style={{ padding: '1rem', fontWeight: 600 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {(candidate as any).invoices.map((inv: any) => (
                  <tr key={inv.id} style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
                    <td style={{ padding: '1rem', color: isDark ? '#e2e8f0' : '#334155' }}>{new Date(inv.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: '1rem', color: isDark ? '#e2e8f0' : '#334155' }}>{inv.invoiceNumber}</td>
                    <td style={{ padding: '1rem', color: isDark ? '#e2e8f0' : '#334155', fontWeight: 500 }}>{inv.planName}</td>
                    <td style={{ padding: '1rem', color: isDark ? '#e2e8f0' : '#334155' }}>₹{inv.totalAmount}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{ padding: '4px 8px', borderRadius: 12, fontSize: '0.8rem', fontWeight: 700, background: inv.status === 'paid' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: inv.status === 'paid' ? '#10b981' : '#f59e0b' }}>
                        {inv.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PrintableEnrollmentForm candidate={{
        ...form,
        location: JSON.stringify({ country: form.locCountry, state: form.locState, district: form.locDistrict, city: form.locCity, address: form.locAddress })
      }} />
      {showATSModal && <ATSPremiumPlansModal isOpen={showATSModal} onClose={() => setShowATSModal(false)} />}
      
      {showResumeBuilder && <ResumeBuilder candidate={form} canAccessPro={canAccessPro} onClose={() => setShowResumeBuilder(false)} onUpgrade={() => setShowATSModal(true)} />}

      <style>{`
        .profile-layout-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 340px;
          gap: 2rem;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }
        .profile-field-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.5rem;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }
        .profile-section-card {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
        }
        
        @media (max-width: 1024px) {
          .profile-layout-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            width: 100% !important;
          }
          .profile-right-sidebar {
            position: static !important;
            top: auto !important;
          }
        }
        @media (max-width: 768px) {
          .profile-field-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 1.25rem !important;
          }
          .profile-header-wrap {
            flex-direction: column;
            align-items: flex-start !important;
            gap: 1.25rem;
          }
          .profile-header-wrap > div:first-child {
            width: 100%;
          }
          .profile-header-wrap > div:last-child {
            width: 100%;
            flex-direction: column;
            align-items: stretch !important;
          }
          .profile-header-wrap > div:last-child button {
            width: 100%;
            justify-content: center;
          }
          .profile-section-card {
            padding: 1.25rem 1rem !important;
            border-radius: 18px !important;
            width: 100% !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
          }
          .profile-photo-wrap {
            flex-direction: column;
            align-items: center !important;
            text-align: center;
            gap: 1rem !important;
          }
          .profile-photo-wrap > div:last-child {
            text-align: center;
          }
          .profile-action-btn-wrap {
            width: 100% !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 0.75rem !important;
          }
          .profile-action-btn-wrap > div {
            max-width: 100% !important;
          }
          .profile-action-btn {
            font-size: 0.95rem !important;
            padding: 0.875rem 1.25rem !important;
            width: 100% !important;
            margin-bottom: 0.25rem;
          }
          .invoices-wrap {
            padding: 1rem !important;
            border-radius: 14px !important;
          }
          input, select, textarea {
            max-width: 100% !important;
            box-sizing: border-box !important;
          }
        }
        @media (max-width: 480px) {
          .profile-section-card {
            padding: 1rem 0.75rem !important;
            border-radius: 16px !important;
          }
        }
      `}</style>
      {photoPreviewOpen && form.photoUrl && (
        <div
          onClick={() => setPhotoPreviewOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <button
            type="button"
            onClick={() => setPhotoPreviewOpen(false)}
            aria-label="Close"
            style={{
              position: 'fixed',
              top: 20,
              right: 20,
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.16)',
              border: 'none',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 10000,
            }}
          >
            <X size={22} />
          </button>
          <img
            src={form.photoUrl}
            alt="Profile"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw',
              maxHeight: '85vh',
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              borderRadius: 12,
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
            }}
          />
        </div>
      )}
    </DashboardLayout>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  const { isDark } = usePortalTheme();
  return (
    <div className="profile-section-card" style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderRadius: 24, padding: '2.5rem', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}` }}>
      <h2 style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '1.35rem', fontWeight: 800, color: isDark ? 'white' : '#0f172a', marginBottom: '2rem', paddingBottom: '1.25rem', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}` }}>
        {icon}{title}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>{children}</div>
    </div>
  );
}

function Grid2({ children }: { children: React.ReactNode }) {
  return <div className="profile-field-grid" style={{ gap: '1.5rem' }}>{children}</div>;
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  const { isDark } = usePortalTheme();
  return (
    <div style={{ gridColumn: full ? '1/-1' : undefined, minWidth: 0 }}>
      <label style={getLABEL(isDark)}>{label}</label>
      {children}
    </div>
  );
}

function SmartSelector({ value, onChange, isDark, options, placeholder, searchPlaceholder }: { value: string, onChange: (val: string) => void, isDark: boolean, options: string[], placeholder: string, searchPlaceholder: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [isOther, setIsOther] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value && !options.includes(value)) {
      setIsOther(true);
    }
  }, [value, options]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = options.filter(d => d.toLowerCase().includes(search.toLowerCase()));

  if (isOther) {
    return (
      <div style={{ position: 'relative' }}>
        <input
          style={{ ...getINPUT(isDark), paddingRight: '110px' }}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={() => { setIsOther(false); onChange(''); }}
          style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#00B4D8', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}
        >
          Select from list
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} style={{ position: 'relative', zIndex: isOpen ? 50 : 1 }}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        style={{ ...getINPUT(isDark), cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <span style={{ color: value ? (isDark ? 'white' : '#0f172a') : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingRight: 16, flex: 1, minWidth: 0, textAlign: 'left' }}>{value || placeholder}</span>
        <ChevronDown size={16} color="#94a3b8" style={{ flexShrink: 0 }} />
      </div>

      {isOpen && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50, marginTop: 4, background: isDark ? '#1e293b' : 'white', border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, borderRadius: 12, boxShadow: '0 4px 20px rgba(0,0,0,0.1)', maxHeight: 250, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: 8, borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={16} color="#94a3b8" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: isDark ? 'white' : '#0f172a', fontSize: '0.9rem' }}
              autoFocus
            />
          </div>
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {filtered.map(d => (
              <div
                key={d}
                onClick={() => { onChange(d); setIsOpen(false); setSearch(''); }}
                style={{ padding: '10px 16px', cursor: 'pointer', fontSize: '0.9rem', color: isDark ? '#e2e8f0' : '#334155' }}
                className={isDark ? "hover:bg-slate-700" : "hover:bg-slate-100"}
              >
                {d}
              </div>
            ))}
            {filtered.length === 0 && (
              <div style={{ padding: '10px 16px', fontSize: '0.9rem', color: '#94a3b8', textAlign: 'center' }}>No results found</div>
            )}
            <div
              onClick={() => { setIsOther(true); onChange(search); setIsOpen(false); setSearch(''); }}
              style={{ padding: '10px 16px', cursor: 'pointer', fontSize: '0.9rem', color: '#00B4D8', fontWeight: 600, borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}
              className={isDark ? "hover:bg-slate-700" : "hover:bg-slate-100"}
            >
              + Other (Type manually)
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
