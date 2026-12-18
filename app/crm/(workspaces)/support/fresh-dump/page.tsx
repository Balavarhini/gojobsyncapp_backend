'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';
import { Database, Clock, Briefcase, Mail, Phone, MapPin, GraduationCap, FileText, Eye, UserCheck, X, Download, Edit2, Save, Upload, CheckSquare, Square, Trash2, Check, Search } from 'lucide-react';
import { openResumeSafe, downloadResumeSafe } from '@/lib/resume';
import { read, utils } from "xlsx";

const getRegistrationWhatsAppLink = (name: string, phone: string) => {
  let rawPhones = phone?.toString().split(/[\/,;\s]+/) || [];
  let cleanPhone = '';
  for (let p of rawPhones) {
    let cp = p.replace(/[^0-9]/g, '');
    if (cp.length >= 10 && cp.length <= 15) {
      if (cp.length === 10 && !cp.startsWith('91')) cp = '91' + cp;
      cleanPhone = cp;
      break;
    }
  }
  if (!cleanPhone) cleanPhone = phone?.toString().replace(/[^0-9]/g, '') || '';

  const msg = `Dear Candidate,

Greetings from The JobSync HR Team!

Thank you for choosing The JobSync for your career opportunities. We are pleased to assist you in finding suitable domestic and international job opportunities based on your skills, experience, qualifications, and eligibility.

To proceed with your candidate profile evaluation and job matching, kindly complete your registration through our official job portal:

🌐 Website: https://www.gojobsync.com/

Please make sure to:
* Upload your updated resume
* Provide accurate qualification and experience details
* Complete all required profile information

Once your registration is completed, you will receive an acknowledgement from our team. After confirmation, our recruitment team will review your profile and contact you regarding suitable job openings and interview opportunities.

Your next career opportunity could be just one registration away!

For any assistance, please contact us:

Regards,
Dhivya
HR Team – The JobSync
📞 +91 97895 69391
📧 hr@thejobsync.com
🌐 https://www.gojobsync.com/`;
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(msg)}`;
};

const BULK_TEMPLATES = [
  `Dear Candidate,

Greetings from The JobSync HR Team.

Thank you for your interest in exploring career opportunities through our platform. To proceed further with your profile evaluation, kindly complete your registration on our official job portal:

Website: https://www.gojobsync.com/

Once your registration is completed, you will receive an acknowledgement email from our side. After receiving your acknowledgement confirmation, our recruitment team will proceed with suitable job opportunities across domestic and international locations based on your profile, experience, and eligibility.

Kindly ensure that your updated resume and relevant details are provided during the registration process to help us identify the right opportunities for you.

For any assistance, please feel free to contact us.

Regards,
Dhivya
HR Team – The JobSync
Mobile: +91 97895 69391
Email: hr@thejobsync.com
Website: https://www.gojobsync.com/`
];

const SENDER_EMAILS = [
  'hr@gojobsync.com',
  'careers@gojobsync.com',
  'updates@gojobsync.com'
];

const ITEMS_PER_PAGE = 100;

export default function FreshDumpPage() {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [totalCandidates, setTotalCandidates] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [tabCounts, setTabCounts] = useState({ pending: 0, completed: 0, fresh: 0 });
  const [loading, setLoading] = useState(true);
  const [viewResume, setViewResume] = useState<any>(null);
  const [newResumeInput, setNewResumeInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [uploadingExcel, setUploadingExcel] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ uploaded: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [mailModal, setMailModal] = useState<any>(null);
  const [callModal, setCallModal] = useState<any>(null);
  const [callForm, setCallForm] = useState({ status: "", notes: "", screenshot: "" });
  const [submittingCall, setSubmittingCall] = useState(false);
  const [sendingMail, setSendingMail] = useState(false);
  const [sendProgress, setSendProgress] = useState({ current: 0, total: 0 });
  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'fresh'>('fresh');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchFreshDump = async (page = 1, tab = activeTab, search = searchTerm) => {
    setLoading(true);
    try {
      // Build URL using the new dumpTab parameter
      let url = `/api/candidates?dumpTab=${tab}&page=${page}&limit=${ITEMS_PER_PAGE}`;
      if (user?.role && ['application_support', 'operation', 'support', 'hr_operation'].includes(user.role)) {
        url = `/api/candidates?dumpTab=${tab}&assignedSupportId=${user.id}&page=${page}&limit=${ITEMS_PER_PAGE}`;
      }
      if (search) {
        url += `&search=${encodeURIComponent(search)}`;
      }
      url += `&t=${Date.now()}`;

      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        // New API returns { data, pagination }
        if (json.data && json.pagination) {
          setCandidates(json.data);
          setTotalCandidates(json.pagination.total);
          setTotalPages(json.pagination.totalPages);
        } else {
          // fallback for old shape
          setCandidates(Array.isArray(json) ? json : []);
        }
      }
    } catch {
      toast.error('Failed to load fresh dump');
    } finally {
      setLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const res = await fetch('/api/admin/support-metrics');
      if (res.ok) {
        const data = await res.json();
        const myMetrics = data.find((m: any) => m.id === user?.id);
        if (myMetrics) setMetrics(myMetrics);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (user) {
      fetchFreshDump(1, activeTab);
      if (user.role && ['application_support', 'operation', 'support', 'hr_operation'].includes(user.role)) {
        fetchMetrics();
      }
    }
  }, [user]);

  const handleUpdateResume = async () => {
    if (!viewResume) return;
    const res = await fetch(`/api/candidates/${viewResume.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeUrl: newResumeInput })
    });
    if (res.ok) {
      const updated = await res.json();
      setViewResume({ ...viewResume, resumeUrl: newResumeInput });
      setCandidates(candidates.map(c => c.id === viewResume.id ? { ...c, resumeUrl: newResumeInput } : c));
      setNewResumeInput("");
      toast.success("✅ Resume URL updated successfully!");
    } else {
      toast.error("Failed to update resume URL");
    }
  };

  // Select all on current page
  const handleSelectAll = () => {
    if (selectedIds.length === candidates.length && candidates.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(candidates.map((c: any) => c.id));
    }
  };

  const handleSelect100 = () => setSelectedIds(candidates.slice(0, 100).map((c: any) => c.id));
  const handleSelect200 = () => setSelectedIds(candidates.slice(0, 200).map((c: any) => c.id));
  const handleSelect500 = () => setSelectedIds(candidates.slice(0, 500).map((c: any) => c.id));

  const handleSelectCurrentPage = () => {
    const currentPageIds = paginatedCandidates.map((c: any) => c.id);
    const alreadyAllSelected = currentPageIds.every((id: string) => selectedIds.includes(id)) && currentPageIds.length > 0;
    if (alreadyAllSelected) {
      setSelectedIds(selectedIds.filter((id: string) => !currentPageIds.includes(id)));
    } else {
      const merged = Array.from(new Set([...selectedIds, ...currentPageIds]));
      setSelectedIds(merged);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    
    const isOps = user?.role === 'operation' || user?.role === 'application_support' || user?.role === 'support';
    const actionText = isOps ? "remove" : "delete";
    
    if (!confirm(`Are you sure you want to ${actionText} ${selectedIds.length} selected candidate(s)?`)) return;
    
    try {
      if (isOps) {
        // Ops unassigns themselves
        const res = await fetch("/api/admin/candidates/bulk-unassign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds })
        });
        if (res.ok) {
          toast.success(`✅ Removed ${selectedIds.length} candidate(s) from your queue`);
          setSelectedIds([]);
          fetchFreshDump();
          if (user?.role === 'application_support' || user?.role === 'operation' || user?.role === 'support') fetchMetrics();
        } else {
          toast.error("Failed to remove candidates");
        }
      } else {
        // Admins hard delete
        const res = await fetch("/api/admin/candidates/bulk-delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: selectedIds })
        });
        if (res.ok) {
          toast.success(`✅ Deleted ${selectedIds.length} candidate(s)`);
          setSelectedIds([]);
          fetchFreshDump();
        } else {
          toast.error("Failed to delete candidates");
        }
      }
    } catch (error: any) {
      toast.error(`Error during ${actionText}: ` + (error.message || "Network issue"));
      console.error(error);
    }
  };

  const handleDeleteOne = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const isOps = user?.role === 'operation' || user?.role === 'application_support' || user?.role === 'support';
    const actionText = isOps ? "remove" : "delete";
    
    if (!confirm(`Are you sure you want to ${actionText} this candidate?`)) return;
    
    try {
      if (isOps) {
        const res = await fetch(`/api/candidates/${id}`, { 
          method: "PUT", 
          headers: { "Content-Type": "application/json" }, 
          body: JSON.stringify({ assignedSupportId: null, assignedById: null }) // Unassign
        });
        if (res.ok) {
          toast.success("✅ Candidate removed from your queue");
          setSelectedIds(prev => prev.filter(i => i !== id));
          fetchFreshDump();
          fetchMetrics();
        } else {
          toast.error("Failed to remove candidate");
        }
      } else {
        const res = await fetch("/api/admin/candidates", { 
          method: "DELETE", 
          headers: { "Content-Type": "application/json" }, 
          body: JSON.stringify({ id }) 
        });
        if (res.ok) {
          toast.success("✅ Candidate deleted successfully");
          setSelectedIds(prev => prev.filter(i => i !== id));
          fetchFreshDump();
        } else {
          toast.error("Failed to delete candidate");
        }
      }
    } catch (error: any) {
      toast.error(`Error during ${actionText}: ` + (error.message || "Network issue"));
      console.error(error);
    }
  };

  const handleWhatsAppClick = async (id: string) => {
    // Update locally for immediate UI response
    setCandidates(candidates.map(c => c.id === id ? { ...c, whatsappSent: true } : c));
    try {
      await fetch('/api/admin/candidates/whatsapp-sent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
    } catch (e) {
      console.error('Error marking WhatsApp as sent', e);
    }
  };

  const handleOpenMailModal = (c: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setMailModal({
      candidateId: c.id,
      name: c.name,
      fromEmail: 'hr@gojobsync.com',
      toEmail: c.email.startsWith('noemail-') ? '' : c.email,
      subject: 'Job Opportunities at GoJobSync - Complete Your Registration',
      message: `Dear Candidate,

Greetings from The JobSync HR Team.

Thank you for your interest in exploring career opportunities through our platform. To proceed further with your profile evaluation, kindly complete your registration on our official job portal:

Website: https://www.gojobsync.com/

Once your registration is completed, you will receive an acknowledgement email from our side. After receiving your acknowledgement confirmation, our recruitment team will proceed with suitable job opportunities across domestic and international locations based on your profile, experience, and eligibility.

Kindly ensure that your updated resume and relevant details are provided during the registration process to help us identify the right opportunities for you.

For any assistance, please feel free to contact us.

Regards,
Dhivya
HR Team – The JobSync
Mobile: +91 97895 69391
Email: hr@thejobsync.com
Website: https://www.gojobsync.com/`
    });
  };

  const handleOpenBulkMailModal = () => {
    const randomTemplate = BULK_TEMPLATES[Math.floor(Math.random() * BULK_TEMPLATES.length)];
    
    // Auto-cycle sender email
    let lastIndex = 0;
    try {
      lastIndex = parseInt(localStorage.getItem('lastSenderIndex') || '-1');
    } catch(e) {}
    const nextIndex = (lastIndex + 1) % SENDER_EMAILS.length;
    try {
      localStorage.setItem('lastSenderIndex', nextIndex.toString());
    } catch(e) {}

    setMailModal({
      isBulk: true,
      candidateIds: selectedIds,
      fromEmail: SENDER_EMAILS[nextIndex],
      subject: 'Job Opportunities at GoJobSync - Complete Your Registration',
      message: randomTemplate
    });
  };

  const handleUpdateCallStatus = async (isCompleted: boolean = false) => {
    if (!callModal) return;
    
    if (!callForm.status) {
      toast.error("Call Status is mandatory");
      return;
    }
    if (!callForm.notes || callForm.notes.trim() === '') {
      toast.error("Call Notes are mandatory");
      return;
    }
    if (!callForm.screenshot) {
      toast.error("Screenshot is mandatory");
      return;
    }

    setSubmittingCall(true);
    try {
      const res = await fetch(`/api/candidates/${callModal.id}/operation-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: callForm.status,
          notes: callForm.notes,
          screenshot: callForm.screenshot,
          isCompleted
        })
      });
      if (res.ok) {
        toast.success("Call status updated successfully!");
        setCallModal(null);
        fetchFreshDump();
      } else {
        toast.error("Failed to update call status");
      }
    } catch (e: any) {
      toast.error("Error: " + e.message);
    } finally {
      setSubmittingCall(false);
    }
  };

  const handleSendMail = async () => {
    if (!mailModal.isBulk && !mailModal.toEmail) {
      toast.error('Please provide a valid email address');
      return;
    }

    if (mailModal.isBulk) {
      setSendingMail(true);
      setSendProgress({ current: 0, total: mailModal.candidateIds.length });
      
      let successCount = 0;
      let failCount = 0;
      let failReasons = new Set<string>();
      
      const chunkSize = 3;
      for (let i = 0; i < mailModal.candidateIds.length; i += chunkSize) {
        const chunk = mailModal.candidateIds.slice(i, i + chunkSize);
        
        await Promise.all(chunk.map(async (id: string) => {
          const candidate = candidates.find(c => c.id === id);
          if (!candidate || candidate.email.startsWith('noemail-')) {
             failCount++;
             return;
          }
          
          const payload = {
             candidateId: id,
             fromEmail: mailModal.fromEmail,
             toEmail: candidate.email,
             subject: mailModal.subject,
             message: mailModal.message.replace(/\{name\}/g, candidate.name || 'there')
          };
          
          try {
             const res = await fetch('/api/support/send-registration-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
             });
             if (res.ok) {
                successCount++;
             } else {
                const errData = await res.json().catch(() => ({}));
                failReasons.add(errData.error || `HTTP ${res.status}`);
                failCount++;
             }
          } catch (e: any) {
             failReasons.add(e.message || 'Network error');
             failCount++;
          }
        }));
        
        // Add 1.5 second delay between chunks to prevent AWS SES / SMTP connection limits
        await new Promise(r => setTimeout(r, 1500));
        
        setSendProgress(prev => ({ ...prev, current: Math.min(i + chunkSize, mailModal.candidateIds.length) }));
      }
      
      if (failCount > 0) {
        const reasonsStr = Array.from(failReasons).join(' | ');
        toast.error(`Finished. Sent: ${successCount}, Failed: ${failCount}. Reason: ${reasonsStr}`, { duration: 10000 });
      } else {
        toast.success(`Bulk emails completed! All ${successCount} sent successfully.`);
      }
      setMailModal(null);
      setSendProgress({ current: 0, total: 0 });
      setSelectedIds([]);
      fetchFreshDump();
      fetchMetrics();
      setSendingMail(false);
      return;
    }

    setSendingMail(true);
    try {
      const res = await fetch('/api/support/send-registration-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mailModal)
      });
      
      if (res.ok) {
        toast.success('✅ Email sent and marked as completed!');
        setMailModal(null);
        fetchFreshDump();
        fetchMetrics();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to send email');
      }
    } catch (e) {
      toast.error('Error sending email');
    } finally {
      setSendingMail(false);
    }
  };

  if (loading) return <div className="p-10 flex justify-center"><div className="spinner" style={{width: 40, height: 40}} /></div>;

  // Server already filtered by tab — just use candidates directly
  const filteredCandidates = candidates;
  const paginatedCandidates = candidates;

  // Group candidates by Date
  const grouped = paginatedCandidates.reduce((acc: any, c: any) => {
    const d = new Date(c.updatedAt || c.createdAt);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!acc[dateStr]) acc[dateStr] = [];
    acc[dateStr].push(c);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  const getDateLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const formatNA = (val: any) => {
    if (!val || val === "NA" || val === "-" || val === "null" || val === "undefined") {
      return <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-[11px] font-bold">NA</span>;
    }
    return val;
  };

  const getEducationString = (c: any) => {
    if (!c.education) return null;
    try {
      if (typeof c.education === 'string' && c.education.startsWith('[')) {
        const edus = JSON.parse(c.education);
        if (Array.isArray(edus)) {
          const validEdus = edus.filter((e: any) => e.degree || e.college);
          if (validEdus.length > 0) {
            return validEdus.map((e: any) => {
              if (e.degree && e.college) return `${e.degree} (${e.college})`;
              return e.degree || e.college;
            }).join(' | ');
          }
          return "NA";
        }
      }
    } catch {}
    return c.education;
  };

  const getExperienceString = (c: any) => {
    if (!c.experience || c.experience === 'NA') return "NA";
    try {
      if (typeof c.experience === 'string' && c.experience.startsWith('[')) {
        const exps = JSON.parse(c.experience);
        if (Array.isArray(exps)) {
          const validExps = exps.filter((e: any) => e.role || e.company);
          if (validExps.length > 0) {
            return validExps.map(e => {
              if (e.role && e.company) return `${e.role} at ${e.company}`;
              return e.role || e.company;
            }).join(' | ');
          }
          return "NA";
        }
      }
    } catch {}
    return c.experience;
  };

  const getLocationString = (c: any) => {
    if (!c.location) return "NA";
    try {
      if (typeof c.location === 'string' && c.location.startsWith('{')) {
        const loc = JSON.parse(c.location);
        const parsed = [loc.city, loc.state].filter(Boolean).join(', ');
        return parsed ? parsed : "NA";
      }
    } catch {}
    return c.location;
  };

  const handleOpenModal = (c: any) => {
    setViewResume(c);
    setNewResumeInput(c.resumeUrl || "");
    setEditForm({
      name: c.name || "",
      email: c.email || "",
      phone: c.phone || "",
      experience: getExperienceString(c) || "",
      education: getEducationString(c) || "",
      location: getLocationString(c) || "",
      skills: typeof c.skills === 'string' && c.skills.startsWith('[') ? (() => { try { return JSON.parse(c.skills).join(', '); } catch { return c.skills; } })() : (c.skills || ""),
    });
    setIsEditing(false);
  };

  const handleUpdateProfile = async () => {
    if (!viewResume) return;
    setUpdatingProfile(true);
    try {
      const res = await fetch(`/api/candidates/${viewResume.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone,
          experience: editForm.experience,
          education: editForm.education,
          location: editForm.location,
          skills: editForm.skills,
        })
      });
      if (res.ok) {
        toast.success("✅ Candidate profile updated successfully!");
        setCandidates(candidates.map(c => c.id === viewResume.id ? { ...c, ...editForm } : c));
        setViewResume({ ...viewResume, ...editForm });
        setIsEditing(false);
      } else {
        toast.error("Failed to update candidate profile");
      }
    } catch {
      toast.error("Error updating profile");
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingExcel(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = event.target?.result;
        if (!data) return;
        const workbook = read(data, { type: 'array' });
        const firstSheet = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheet];
        const rows: any[][] = utils.sheet_to_json(worksheet, { header: 1, defval: '' });
        
        let headerRowIndex = 0;
        let maxScore = 0;
        let bestHeaders: string[] = [];

        // 1. Find the most likely header row by scanning the first 15 rows
        for (let i = 0; i < Math.min(15, rows.length); i++) {
          const row = rows[i];
          let score = 0;
          const headers = row.map(cell => String(cell).toLowerCase().replace(/[^a-z0-9]/g, ''));
          
          headers.forEach(norm => {
            if (norm.includes('name') || norm.includes('email') || norm.includes('mail') || 
                norm.includes('phone') || norm.includes('contact') || norm.includes('mobile')) {
              score++;
            }
          });
          
          if (score > maxScore) {
            maxScore = score;
            headerRowIndex = i;
            bestHeaders = headers;
          }
        }

        if (maxScore === 0 && rows.length > 0) {
           bestHeaders = ['name', 'email', 'phone', 'department', 'education', 'location', 'skills', 'experience', 'currentrole', 'resumeurl'];
           headerRowIndex = -1; 
        }

        const candidatesPayload = [];
        for (let i = headerRowIndex + 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.every(cell => cell === undefined || cell === null || String(cell).trim() === '')) {
            continue;
          }

          let name = '', email = '', phone = '', department = '', education = '', location = '', skills = '', experience = '', resumeUrl = '';

          bestHeaders.forEach((norm, colIndex) => {
            const val = row[colIndex];
            if (val === undefined || val === null || val === '') return;
            const strVal = String(val).trim();
            
            if (!name && (norm.includes('name') || norm.includes('candidate') || norm.includes('applicant') || norm.includes('first') || norm.includes('user'))) name = strVal;
            else if (!email && (norm.includes('email') || norm.includes('mail') || norm.includes('id'))) email = strVal;
            else if (!phone && (norm.includes('phone') || norm.includes('contact') || norm.includes('mobile') || norm.includes('cell') || norm.includes('number'))) phone = strVal;
            else if (!department && (norm.includes('department') || norm.includes('role') || norm.includes('designation') || norm.includes('job') || norm.includes('domain') || norm.includes('function') || norm.includes('profile') || norm.includes('title') || norm.includes('specialization') || norm.includes('branch'))) department = strVal;
            else if (!education && (norm.includes('education') || norm.includes('degree') || norm.includes('qualification') || norm.includes('course') || norm.includes('ug') || norm.includes('pg') || norm.includes('grad') || norm.includes('academic') || norm.includes('college') || norm.includes('school') || norm.includes('university') || norm.includes('study'))) education = strVal;
            else if (!location && (norm.includes('location') || norm.includes('city') || norm.includes('place') || norm.includes('address') || norm.includes('state') || norm.includes('country') || norm.includes('region') || norm.includes('town') || norm.includes('area') || norm.includes('zone') || norm.includes('pin'))) location = strVal;
            else if (!skills && (norm.includes('skill') || norm.includes('tech') || norm.includes('tool') || norm.includes('software') || norm.includes('language') || norm.includes('expert'))) skills = strVal;
            else if (!experience && (norm.includes('exp') || norm.includes('year') || norm.includes('work') || norm.includes('history') || norm.includes('employ'))) experience = strVal;
            else if (!resumeUrl && (norm.includes('resume') || norm.includes('cv') || norm.includes('url') || norm.includes('link') || norm.includes('drive'))) resumeUrl = strVal;
          });

          if (!email || !phone || !name) {
             row.forEach((cell, idx) => {
                const str = String(cell || '').trim();
                if (!str) return;
                if (!email && str.includes('@') && str.includes('.')) {
                   email = str;
                } 
                else if (!phone && str.replace(/[^0-9]/g, '').length >= 9 && str.replace(/[^0-9]/g, '').length <= 15) {
                   phone = str;
                }
                else if (!name && str.length > 2 && str.length < 50 && !str.includes('@') && !str.match(/[0-9]{5}/)) {
                   name = str;
                }
             });
          }

          if (name || email || phone || department || education || location || skills || experience) {
            candidatesPayload.push({
              name: name || 'NA',
              email: email || `noemail-${name?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().substring(0,15) || 'unknown'}-${department?.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().substring(0,10) || 'role'}@example.com`,
              phone: phone || 'NA',
              currentRole: department || 'NA',
              education: education || 'NA',
              location: location || 'NA',
              skills: skills ? skills.split(',').map(s => s.trim()) : ['General'],
              experience: experience || 'NA',
              resumeUrl: resumeUrl || null
            });
          }
        }

        const totalRecords = candidatesPayload.length;
        setUploadProgress({ uploaded: 0, total: totalRecords });
        
        const chunkSize = 500;
        let successCount = 0;

        for (let i = 0; i < totalRecords; i += chunkSize) {
          const chunk = candidatesPayload.slice(i, i + chunkSize);
          const res = await fetch("/api/admin/candidates/bulk", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              candidates: chunk,
              assignedSupportId: user?.id,
              source: 'self'
            })
          });

          if (res.ok) {
            const resData = await res.json();
            successCount += resData.count;
            setUploadProgress({ uploaded: successCount, total: totalRecords });
          } else {
            const err = await res.json();
            throw new Error(err.error || `Failed at chunk ${i / chunkSize + 1}`);
          }
        }

        toast.success(`✅ Successfully uploaded ${successCount} candidates! Duplicates were skipped.`);
        fetchFreshDump();

      } catch (err: any) {
        console.error(err);
        toast.error("Error reading Excel file: " + err.message);
      } finally {
        setUploadingExcel(false);
        setUploadProgress({ uploaded: 0, total: 0 });
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div>
      <div className="animate-fade-in mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-[var(--foreground)]">
            <Database size={24} className="text-[#2563EB]" />
            {user?.role === 'application_support' ? 'Assigned Fresh Dumps (Application Support)' : 'Fresh Dump'}
          </h1>
          <p className="text-[var(--muted-foreground)]">
            {user?.role === 'application_support'
              ? `Showing profiles pushed by Super Admin specifically assigned to you (${user.name})`
              : 'Day-to-day new applications waiting for review'}
          </p>
        </div>
        <div className="flex flex-col gap-2 items-end">
          {user?.role === 'application_support' && (
            <div className="flex items-center gap-3">
              <input type="file" ref={fileInputRef} accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
              <button 
                onClick={() => fileInputRef.current?.click()} 
                disabled={uploadingExcel}
                className="px-4 py-2 bg-[#2563EB] hover:bg-[#2563EB]/90 text-white rounded-xl flex items-center gap-2 text-sm font-bold shadow-sm transition disabled:opacity-50"
              >
                {uploadingExcel ? <div className="spinner" style={{width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent'}} /> : <Upload size={16} />}
                {uploadingExcel ? `Uploading (${uploadProgress.uploaded}/${uploadProgress.total})...` : 'Upload Excel'}
              </button>
              <div className="px-3 py-2 bg-cyan-50 border border-cyan-200 text-cyan-800 rounded-xl flex items-center gap-2 text-sm font-bold shadow-sm">
                <UserCheck size={16} /> Support Workspace: {user.name}
              </div>
            </div>
          )}
          {filteredCandidates.length > 0 && (
            <div className="flex items-center gap-3">
              <button onClick={handleSelectCurrentPage} className="text-sm font-bold text-orange-600 hover:text-orange-800 transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-orange-50 border border-transparent hover:border-orange-200">
                <CheckSquare size={16} className="text-orange-500" /> Select This Page ({paginatedCandidates.length})
              </button>
              <button onClick={handleSelect100} className="text-sm font-bold text-gray-600 hover:text-gray-900 transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-gray-100 border border-transparent hover:border-gray-200">
                <CheckSquare size={16} className="text-[#2563EB]" /> Select 100
              </button>
              <button onClick={handleSelect200} className="text-sm font-bold text-gray-600 hover:text-gray-900 transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-gray-100 border border-transparent hover:border-gray-200">
                <CheckSquare size={16} className="text-[#2563EB]" /> Select 200
              </button>
              <button onClick={handleSelect500} className="text-sm font-bold text-gray-600 hover:text-gray-900 transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-gray-100 border border-transparent hover:border-gray-200">
                <CheckSquare size={16} className="text-[#2563EB]" /> Select 500
              </button>
              <button onClick={handleSelectAll} className="text-sm font-bold text-gray-600 hover:text-gray-900 transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-gray-100">
                {selectedIds.length === filteredCandidates.length && filteredCandidates.length > 0 ? <CheckSquare size={16} className="text-[#2563EB]" /> : <Square size={16} />} Select All
              </button>
              {selectedIds.length > 0 && (
                <button onClick={() => setSelectedIds([])} className="text-sm font-bold text-red-600 hover:text-red-800 transition flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-red-50 border border-transparent hover:border-red-200">
                  <X size={16} /> Unselect All
                </button>
              )}
              {selectedIds.length > 0 && (
                <>
                  <button onClick={handleOpenBulkMailModal} className="px-3 py-1.5 bg-[#2563EB] text-white rounded-lg text-sm font-bold flex items-center gap-1.5 hover:bg-[#2563EB]/90 transition shadow-sm">
                    <Mail size={14} /> Send Mail to Selected ({selectedIds.length})
                  </button>
                  <button onClick={handleBulkDelete} className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-100 rounded-lg text-sm font-bold flex items-center gap-1.5 hover:bg-red-100 transition shadow-sm">
                    <Trash2 size={14} /> Delete Selected ({selectedIds.length})
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {user?.role === 'application_support' && metrics && (
        <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in-up">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <span className="text-gray-500 text-xs font-bold uppercase mb-1">Emails Sent Today</span>
            <span className="text-3xl font-black text-[#2563EB]">{metrics.today}</span>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <span className="text-gray-500 text-xs font-bold uppercase mb-1">Emails Sent This Week</span>
            <span className="text-3xl font-black text-emerald-600">{metrics.weekly}</span>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <span className="text-gray-500 text-xs font-bold uppercase mb-1">Emails Sent This Month</span>
            <span className="text-3xl font-black text-indigo-600">{metrics.monthly}</span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex bg-gray-100 p-1 rounded-lg w-fit">
          <button onClick={() => { setActiveTab('fresh'); setSelectedIds([]); setCurrentPage(1); fetchFreshDump(1, 'fresh'); }} className={`px-4 py-1.5 rounded-md text-sm font-semibold transition ${activeTab === 'fresh' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            Fresh{activeTab === 'fresh' ? ` (${totalCandidates})` : ''}
          </button>
          <button onClick={() => { setActiveTab('pending'); setSelectedIds([]); setCurrentPage(1); fetchFreshDump(1, 'pending'); }} className={`px-4 py-1.5 rounded-md text-sm font-semibold transition ${activeTab === 'pending' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            Pending{activeTab === 'pending' ? ` (${totalCandidates})` : ''}
          </button>
          <button onClick={() => { setActiveTab('completed'); setSelectedIds([]); setCurrentPage(1); fetchFreshDump(1, 'completed'); }} className={`px-4 py-1.5 rounded-md text-sm font-semibold transition ${activeTab === 'completed' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            Completed{activeTab === 'completed' ? ` (${totalCandidates})` : ''}
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <input 
            type="text"
            placeholder="Search candidates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchFreshDump(1, activeTab, searchTerm)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm transition"
          />
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      <div className="animate-fade-in-up space-y-10">
        {sortedDates.length === 0 ? (
          <div className="text-center p-12 card border border-[var(--border)]">
            <Database size={48} className="mx-auto mb-4 text-[var(--muted)] opacity-50" />
            <h3 className="text-lg font-bold">No fresh candidates</h3>
            <p className="text-[var(--muted-foreground)]">
              {user?.role === 'application_support'
                ? "No profiles have been pushed to your Application Support account yet."
                : "All candidates have been reviewed or none have applied recently."}
            </p>
          </div>
        ) : (
          sortedDates.map(dateStr => (
            <div key={dateStr}>
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-[var(--foreground)] border-b border-[var(--border)] pb-2">
                <Clock size={18} className="text-[var(--muted-foreground)]" />
                {getDateLabel(dateStr)}
                <span className="badge badge-primary ml-2">{grouped[dateStr].length}</span>
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {grouped[dateStr].map((c: any) => (
                  <div key={c.id} className={`card p-5 border flex flex-col transition-all shadow-sm cursor-pointer ${selectedIds.includes(c.id) ? 'border-[#2563EB] bg-blue-50/10' : 'border-[var(--border)] hover:border-[#2563EB]/30'}`} onClick={() => handleOpenModal(c)}>
                    <div className="flex gap-3 items-center mb-4">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedIds(prev => prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id]) }}
                        className={`p-1 rounded-lg transition shrink-0 ${selectedIds.includes(c.id) ? 'text-[#2563EB]' : 'text-gray-300 hover:text-gray-500'}`}
                      >
                        {selectedIds.includes(c.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                      </button>
                      <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xl shrink-0">
                        {c.name[0]?.toUpperCase() || 'C'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-lg text-[var(--foreground)] truncate">{formatNA(c.name)}</h3>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {c.status === 'completed' && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded uppercase bg-green-500 text-white flex items-center gap-1 shadow-sm">
                                <Check size={10} /> Completed
                              </span>
                            )}
                            {c.status === 'new' && c.source !== 'self' && new Date(c.updatedAt).toDateString() === new Date().toDateString() && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded uppercase bg-green-500 text-white flex items-center gap-1 shadow-sm">
                                Fresh
                              </span>
                            )}
                            <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded uppercase ${c.source === 'excel_upload' || c.source === 'self' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                              {c.source === 'excel_upload' || c.source === 'self' ? 'Excel' : 'Online'}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-[var(--muted-foreground)] truncate">{formatNA(c.currentRole || c.appliedFor || 'Candidate')}</p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                        <Briefcase size={14} className="shrink-0 text-slate-400" />
                        <span className="truncate">Dept/Role: <strong>{formatNA(c.currentRole || c.requirementTitle || 'General Application')}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                        <Phone size={14} className="shrink-0 text-slate-400" />
                        <div className="flex items-center gap-2">
                          <span className="truncate font-bold text-gray-900">{formatNA(c.phone)}</span>
                          {c.whatsappSent && <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-bold rounded">✓ Sent</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                        <Mail size={14} className="shrink-0 text-slate-400" />
                        <span className="truncate">Mail: <strong>{formatNA(c.email)}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                        <GraduationCap size={14} className="shrink-0 text-slate-400" />
                        <span className="truncate">Edu: <strong>{formatNA(getEducationString(c))}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
                        <MapPin size={14} className="shrink-0 text-slate-400" />
                        <span className="truncate">Loc: <strong>{formatNA(getLocationString(c))}</strong></span>
                      </div>
                    </div>
                    
                    <div className="pt-3 border-t border-[var(--border)] flex justify-between items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        {c.resumeUrl ? (
                          <button onClick={() => handleOpenModal(c)} className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition">
                            <Eye size={13} /> Resume
                          </button>
                        ) : (
                          <button onClick={() => handleOpenModal(c)} className="px-2 py-1 bg-amber-50 text-amber-700 rounded-lg text-[11px] font-bold hover:bg-amber-100">+ Attach</button>
                        )}
                        <button onClick={(e) => { e.stopPropagation(); setCallModal(c); setCallForm({ status: c.operationCallStatus || "", notes: c.operationCallNotes || "", screenshot: c.operationCallScreenshot || "" }); }} className="flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition">
                          <Phone size={13} /> Update Call
                        </button>
                        {c.email && c.email !== 'NA' && (
                          <button onClick={(e) => handleOpenMailModal(c, e)} title={`Send Registration Email to ${c.email}`} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition">
                            <Mail size={13} />
                          </button>
                        )}
                        {c.phone && c.phone !== 'NA' && (
                          <a 
                            href={getRegistrationWhatsAppLink(c.name, c.phone)} 
                            target="_blank" 
                            rel="noreferrer" 
                            onClick={(e) => { e.stopPropagation(); handleWhatsAppClick(c.id); }}
                            title={`WhatsApp ${c.phone}`} 
                            className={`p-1.5 rounded-lg transition ${c.whatsappSent ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                          </a>
                        )}
                        <button onClick={(e) => handleDeleteOne(c.id, e)} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition ml-auto" title="Delete Candidate">
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <span className="text-[11px] text-[var(--muted-foreground)] shrink-0">{new Date(c.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8 mb-8">
          <button
            onClick={() => { const p = Math.max(1, currentPage - 1); setCurrentPage(p); fetchFreshDump(p, activeTab); }}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-gray-200"
          >Previous</button>
          <span className="text-sm font-bold text-gray-600">Page {currentPage} of {totalPages} &nbsp;({totalCandidates.toLocaleString()} total)</span>
          <button
            onClick={() => { const p = Math.min(totalPages, currentPage + 1); setCurrentPage(p); fetchFreshDump(p, activeTab); }}
            disabled={currentPage === totalPages}
            className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-gray-200"
          >Next</button>
        </div>
      )}

      {/* Candidate Profile & Resume View/Attach Modal */}
      {viewResume && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in" onClick={() => setViewResume(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 sticky top-0 bg-white border-b pb-4">
              <div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${viewResume.source === 'excel_upload' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                  {viewResume.source === 'excel_upload' ? 'Excel Upload' : 'Applied Online'}
                </span>
                <h2 className="text-lg font-bold text-gray-800 mt-1">Candidate Dump Profile</h2>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setIsEditing(!isEditing)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${isEditing ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  <Edit2 size={14} /> {isEditing ? 'Cancel Edit' : 'Edit Profile'}
                </button>
                <button onClick={() => setViewResume(null)} className="p-2 hover:bg-gray-100 rounded-full text-gray-500"><X size={20} /></button>
              </div>
            </div>

            <div className="flex items-center gap-4 mb-6 pb-5 border-b">
              <div className="w-14 h-14 rounded-full bg-[#0f172a] flex items-center justify-center text-white text-xl font-bold">{viewResume.name?.[0]?.toUpperCase() || 'C'}</div>
              <div>
                <h3 className="font-bold text-gray-800 text-lg">{formatNA(viewResume.name)}</h3>
                <p className="text-sm text-gray-500">{formatNA(viewResume.currentRole || viewResume.appliedFor || 'Candidate')}</p>
              </div>
            </div>

            {/* Quick Contact Bar (Email & WhatsApp) */}
            <div className="flex gap-2.5 mb-5 pb-4 border-b">
              {viewResume.email && viewResume.email !== 'NA' ? (
                <button onClick={(e) => handleOpenMailModal(viewResume, e)} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition border border-blue-200 shadow-sm">
                  <Mail size={15} /> Email Candidate
                </button>
              ) : (
                <button disabled className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gray-100 text-gray-400 rounded-lg text-xs font-bold cursor-not-allowed border border-gray-200">
                  <Mail size={15} /> Email (NA)
                </button>
              )}
              {viewResume.phone && viewResume.phone !== 'NA' ? (
                <a 
                  href={getRegistrationWhatsAppLink(viewResume.name, viewResume.phone)} 
                  target="_blank" 
                  rel="noreferrer" 
                  onClick={() => handleWhatsAppClick(viewResume.id)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition border shadow-sm ${viewResume.whatsappSent ? 'bg-emerald-400 text-white hover:bg-emerald-500 border-emerald-500' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'}`}
                >
                  <Phone size={16} /> {viewResume.whatsappSent ? "WhatsApp Sent" : "Message"}
                </a>
              ) : (
                <button disabled className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gray-100 text-gray-400 rounded-lg text-xs font-bold cursor-not-allowed border border-gray-200">
                  <Phone size={15} /> WhatsApp (NA)
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-4 bg-amber-50/40 p-4 rounded-xl border border-amber-200 mb-4">
                <h3 className="font-bold text-gray-800 text-sm flex items-center gap-1.5 border-b pb-2"><Edit2 size={15} className="text-amber-600" /> Edit Candidate Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Name</label>
                    <input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="Candidate Name" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Contact No</label>
                    <input type="text" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="+91..." />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Mail ID</label>
                    <input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="email@example.com" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Experience</label>
                    <input type="text" value={editForm.experience} onChange={e => setEditForm({...editForm, experience: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="e.g. 2 Years Software Engineer" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Education</label>
                  <input type="text" value={editForm.education} onChange={e => setEditForm({...editForm, education: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="e.g. M.Sc Computer Science" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Location</label>
                  <input type="text" value={editForm.location} onChange={e => setEditForm({...editForm, location: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="e.g. Bangalore, KA" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Skills (comma separated)</label>
                  <input type="text" value={editForm.skills} onChange={e => setEditForm({...editForm, skills: e.target.value})} className="w-full p-2 border rounded-lg text-xs bg-white" placeholder="React, Node.js, Python..." />
                </div>
                <div className="pt-3 border-t flex justify-end gap-2">
                  <button onClick={() => setIsEditing(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-300">Cancel</button>
                  <button onClick={handleUpdateProfile} disabled={updatingProfile} className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition shadow-sm disabled:opacity-50">
                    <Save size={14} /> {updatingProfile ? 'Saving...' : 'Save & Update Profile'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Mail ID</p><p className="text-sm font-medium text-gray-800">{formatNA(viewResume.email)}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Contact No</p><p className="text-sm font-medium text-gray-800">{formatNA(viewResume.phone)}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Experience</p><p className="text-sm font-medium text-gray-800 line-clamp-3">{formatNA(getExperienceString(viewResume))}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Education</p><p className="text-sm font-medium text-gray-800 line-clamp-3">{formatNA(getEducationString(viewResume))}</p></div>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Location</p><p className="text-sm font-medium text-gray-800">{formatNA(getLocationString(viewResume))}</p></div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 mb-2">Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {(() => { 
                      try { 
                        let arr = [];
                        if (Array.isArray(viewResume.skills)) {
                          arr = viewResume.skills;
                        } else if (typeof viewResume.skills === 'string') {
                          if (viewResume.skills.startsWith('[')) {
                            const parsed = JSON.parse(viewResume.skills); 
                            arr = Array.isArray(parsed) && parsed.length > 0 ? parsed : [viewResume.skills];
                          } else {
                            arr = viewResume.skills.split(',').map((s: string) => s.trim());
                          }
                        } else {
                          arr = ["NA"];
                        }
                        return Array.from(new Set(arr));
                      } catch { 
                        return Array.isArray(viewResume.skills) ? Array.from(new Set(viewResume.skills)) : (typeof viewResume.skills === 'string' ? Array.from(new Set(viewResume.skills.split(',').map((s: string) => s.trim()))) : ["NA"]); 
                      } 
                    })().map((skill: any, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">{skill}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Resume Section with NA Fallback & Attach Later */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mt-4">
              <p className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1"><FileText size={14} /> Resume Attachment</p>
              {viewResume.resumeUrl ? (
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <button onClick={(e) => openResumeSafe(viewResume.resumeUrl, e)} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition shadow-sm">
                      <FileText size={16} /> Open & View Resume
                    </button>
                    <button onClick={(e) => downloadResumeSafe(viewResume.resumeUrl, `${viewResume.name || 'Candidate'}_Resume.pdf`, e)} className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition shadow-sm" title="Download Resume">
                      <Download size={16} /> Download
                    </button>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <input type="text" placeholder="Update resume URL..." value={newResumeInput} onChange={e => setNewResumeInput(e.target.value)} className="flex-1 p-2 border rounded text-xs" />
                    <button onClick={handleUpdateResume} className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-medium hover:bg-slate-900">Update</button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-3">
                  <div className="inline-block px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold mb-2">Resume: NA</div>
                  <p className="text-xs text-gray-500 mb-3">No resume was attached during Excel upload or application.</p>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Paste Resume URL (e.g., Google Drive link)..." value={newResumeInput} onChange={e => setNewResumeInput(e.target.value)} className="flex-1 p-2 border rounded text-xs bg-white" />
                    <button onClick={handleUpdateResume} disabled={!newResumeInput} className="px-4 py-2 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 disabled:opacity-50">Attach Resume</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Mail Modal */}
      {mailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 animate-fade-in" onClick={() => !sendingMail && setMailModal(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 border-b pb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Mail size={20} className="text-[#2563EB]" /> {mailModal.isBulk ? `Bulk Send Registration Email (${mailModal.candidateIds.length} profiles)` : 'Send Registration Email'}
              </h2>
              <button onClick={() => setMailModal(null)} disabled={sendingMail} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 disabled:opacity-50"><X size={20} /></button>
            </div>
            <div className="space-y-4 overflow-y-auto flex-1 pr-2 custom-scrollbar">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">From Email (Sender)</label>
                {mailModal.isBulk ? (
                  <select value={mailModal.fromEmail} onChange={e => setMailModal({...mailModal, fromEmail: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-blue-50/50 focus:bg-white transition font-semibold text-blue-800" disabled={sendingMail}>
                    <option value="hr@gojobsync.com">hr@gojobsync.com (Resend Route 1)</option>
                    <option value="careers@gojobsync.com">careers@gojobsync.com (Resend Route 2)</option>
                    <option value="updates@gojobsync.com">updates@gojobsync.com (Resend Route 3)</option>
                  </select>
                ) : (
                  <input type="email" value={mailModal.fromEmail} onChange={e => setMailModal({...mailModal, fromEmail: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-blue-50/50 focus:bg-white transition" placeholder="Sender's email" disabled={sendingMail} />
                )}
              </div>
              {!mailModal.isBulk ? (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">To Email</label>
                  <input type="email" value={mailModal.toEmail} onChange={e => setMailModal({...mailModal, toEmail: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Candidate's email" disabled={sendingMail} />
                </div>
              ) : (
                <div className="p-3 bg-blue-50 text-blue-800 text-sm font-medium rounded-lg border border-blue-100">
                  You are sending an email to {mailModal.candidateIds.length} candidates. The system will automatically use each candidate's registered email and insert their name using the <span className="font-bold font-mono">`{"{name}"}`</span> variable.
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input type="text" value={mailModal.subject} onChange={e => setMailModal({...mailModal, subject: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Email subject" disabled={sendingMail} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Message {mailModal.isBulk && <span className="text-gray-500 font-normal">(Use `{"{name}"}` as placeholder)</span>}</label>
                <textarea rows={15} value={mailModal.message} onChange={e => setMailModal({...mailModal, message: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition font-mono" placeholder="Email content..." disabled={sendingMail}></textarea>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button onClick={() => setMailModal(null)} disabled={sendingMail} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 transition disabled:opacity-50">Cancel</button>
                <button onClick={handleSendMail} disabled={sendingMail} className="flex items-center gap-2 px-5 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-bold hover:bg-[#2563EB]/90 transition shadow-sm disabled:opacity-50">
                  {sendingMail ? <div className="spinner" style={{width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent'}} /> : <Mail size={16} />}
                  {sendingMail ? (mailModal.isBulk ? `Sending ${sendProgress.current} / ${sendProgress.total}...` : 'Sending...') : 'Send Email'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Call Modal */}
      {callModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 animate-fade-in" onClick={() => !submittingCall && setCallModal(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 border-b pb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Phone size={20} className="text-indigo-600" /> Update Call Status - {callModal.name}
              </h2>
              <button onClick={() => setCallModal(null)} disabled={submittingCall} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 disabled:opacity-50"><X size={20} /></button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto custom-scrollbar pr-2 flex-1">
              {/* Left Side: Info */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 h-fit space-y-3">
                <h3 className="font-bold text-slate-800 border-b pb-2">Candidate Details</h3>
                <div className="text-sm"><span className="text-slate-500">Phone:</span> <strong>{callModal.phone}</strong></div>
                <div className="text-sm"><span className="text-slate-500">Email:</span> <strong>{callModal.email}</strong></div>
                <div className="text-sm"><span className="text-slate-500">Role:</span> <strong>{callModal.currentRole || 'NA'}</strong></div>
                <div className="text-sm"><span className="text-slate-500">Location:</span> <strong>{getLocationString(callModal) || 'NA'}</strong></div>
              </div>

              {/* Right Side: Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Call Status</label>
                  <select value={callForm.status} onChange={e => setCallForm({...callForm, status: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-white focus:border-indigo-500 outline-none" disabled={submittingCall}>
                    <option value="">Select Status...</option>
                    <option value="Ringing / Not Responding">Ringing / Not Responding (RNR)</option>
                    <option value="Switch Off">Switch Off</option>
                    <option value="Not Reachable">Not Reachable</option>
                    <option value="Call Back Later">Call Back Later</option>
                    <option value="Not Interested">Not Interested</option>
                    <option value="Interested">Interested</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Call Notes</label>
                  <textarea rows={4} value={callForm.notes} onChange={e => setCallForm({...callForm, notes: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-white focus:border-indigo-500 outline-none" placeholder="Enter details of the conversation..." disabled={submittingCall}></textarea>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Screenshot Upload (Base64)</label>
                  <input type="file" accept="image/*" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setCallForm({...callForm, screenshot: reader.result as string});
                      };
                      reader.readAsDataURL(file);
                    }
                  }} className="w-full text-xs" disabled={submittingCall} />
                  {callForm.screenshot && (
                    <div className="mt-2 h-20 w-32 border rounded-md overflow-hidden relative">
                      <img src={callForm.screenshot} alt="Screenshot" className="object-cover w-full h-full" />
                      <button onClick={() => setCallForm({...callForm, screenshot: ""})} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5"><X size={12}/></button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t flex justify-end gap-2">
              <button onClick={() => setCallModal(null)} disabled={submittingCall} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 transition disabled:opacity-50">Cancel</button>
              <button onClick={() => handleUpdateCallStatus(false)} disabled={submittingCall} className="flex items-center gap-2 px-5 py-2 bg-amber-500 text-white rounded-lg text-sm font-bold hover:bg-amber-600 transition shadow-sm disabled:opacity-50">
                {submittingCall ? 'Saving...' : 'Incomplete'}
              </button>
              <button onClick={() => handleUpdateCallStatus(true)} disabled={submittingCall} className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition shadow-sm disabled:opacity-50">
                {submittingCall ? 'Saving...' : 'Completed'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
