"use client";
import { useState, useEffect, useRef } from "react";
import { Search, Trash2, Eye, Plus, X, Upload, FileText, Send, CheckSquare, Square, Filter, Download, UserCheck, ChevronLeft, ChevronRight, Edit2, Save, Mail, Phone } from "lucide-react";
import { read, utils, writeFile } from "xlsx";
import { openResumeSafe, downloadResumeSafe } from "@/lib/resume";
import { State } from 'country-state-city';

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

const parseExperienceStr = (expStr: any) => {
  if (!expStr) return "NA";
  if (typeof expStr === 'string' && expStr.startsWith('[')) {
    try {
      const expArr = JSON.parse(expStr);
      if (Array.isArray(expArr) && expArr.length > 0) {
        return expArr.map((e: any) => `${e.role || 'Role'} at ${e.company || 'Company'} (${e.from || ''} - ${e.to || ''})`).join(' | ');
      }
      return "NA";
    } catch (e) {
      return expStr;
    }
  }
  return expStr;
};

export default function SACandidatesPage() {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sourceTab, setSourceTab] = useState<'all' | 'applied' | 'registered' | 'excel_upload'>('all');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [showPushModal, setShowPushModal] = useState(false);
  const [viewResume, setViewResume] = useState<any>(null);

  // Forms
  const [form, setForm] = useState({ name: "", email: "", phone: "", skills: "", experience: "", education: "", currentRole: "", location: "", resumeUrl: "" });
  const [newResumeInput, setNewResumeInput] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", experience: "", education: "", location: "", skills: "" });
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [uploadingExcel, setUploadingExcel] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ uploaded: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mail Modal
  const [mailModal, setMailModal] = useState<any>(null);
  const [bulkMailModal, setBulkMailModal] = useState<any>(null);
  const [sendingMail, setSendingMail] = useState(false);
  const [mailProgress, setMailProgress] = useState({ sent: 0, total: 0 });

  // Bulk Selection & Push
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [supportUsers, setSupportUsers] = useState<any[]>([]);
  const [selectedSupportId, setSelectedSupportId] = useState("");
  const [pushing, setPushing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 25, totalPages: 1 });
  const [summary, setSummary] = useState({ all: 0, applied: 0, registered: 0, excel_upload: 0 });

  const fetchData = () => {
    setLoading(true);
    const query = new URLSearchParams({
      page: currentPage.toString(),
      limit: itemsPerPage.toString(),
      search: search,
      sourceTab: sourceTab
    }).toString();
    fetch(`/api/admin/candidates?${query}`)
      .then(r => r.json())
      .then(d => {
        setCandidates(Array.isArray(d.data) ? d.data : []);
        if (d.pagination) setPagination(d.pagination);
        if (d.summary) setSummary(d.summary);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const fetchSupportUsers = () => {
    fetch("/api/admin/employees?role=application_support,operation,hr_operation,support")
      .then(r => r.json())
      .then(d => setSupportUsers(Array.isArray(d) ? d.filter((u: any) => u.isActive !== false) : []))
      .catch(console.error);
  };

  useEffect(() => {
    fetchSupportUsers();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [currentPage, search, sourceTab, itemsPerPage]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleTabChange = (tab: any) => {
    setSourceTab(tab);
    setCurrentPage(1);
    setSelectedIds([]);
  };

  const filtered = candidates;
  const paginatedCandidates = candidates;
  const totalPages = pagination.totalPages;

  const [jumpPage, setJumpPage] = useState("");

  const handleJumpPage = (val?: string) => {
    const raw = val !== undefined ? val : jumpPage;
    const pageNum = parseInt(raw, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
      setJumpPage("");
    }
  };

  const renderPagination = (position: 'top' | 'bottom') => {
    if (pagination.total <= 0) return null;
    return (
      <div className={`flex flex-col sm:flex-row items-center justify-between ${position === 'top' ? 'border-b rounded-t-xl' : 'border-t rounded-b-xl'} border-gray-200 bg-gray-50 px-6 py-3.5 gap-3`}>
        <span className="text-xs sm:text-sm text-gray-600">
          Showing <span className="font-bold text-gray-900">{((currentPage - 1) * itemsPerPage) + 1}</span> to <span className="font-bold text-gray-900">{Math.min(currentPage * itemsPerPage, pagination.total)}</span> of <span className="font-bold text-gray-900">{pagination.total}</span> candidates
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-1.5 sm:p-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm text-gray-700"
            title="Previous Page"
          >
            <ChevronLeft size={16} />
          </button>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum = i + 1;
              if (totalPages > 5) {
                if (currentPage > 3) {
                  pageNum = currentPage - 2 + i;
                  if (pageNum > totalPages) {
                    pageNum = totalPages - 4 + i;
                  }
                }
              }
              if (pageNum > totalPages || pageNum < 1) return null;
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg text-xs sm:text-sm font-semibold transition-all ${currentPage === pageNum ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-200 bg-white border border-gray-200'}`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages || totalPages === 0}
            className="p-1.5 sm:p-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm text-gray-700"
            title="Next Page"
          >
            <ChevronRight size={16} />
          </button>

          {/* Jump to Page Box */}
          <div className="flex items-center gap-1.5 border-l border-gray-300 pl-3 ml-1">
            <span className="text-xs text-gray-500 font-medium hidden sm:inline">Go to:</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpPage}
              onChange={(e) => setJumpPage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleJumpPage();
                }
              }}
              placeholder={`1-${totalPages}`}
              className="w-16 h-8 text-center text-xs font-semibold border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
            <button
              type="button"
              onClick={() => handleJumpPage()}
              disabled={!jumpPage || parseInt(jumpPage, 10) < 1 || parseInt(jumpPage, 10) > totalPages}
              className="h-8 px-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:hover:bg-blue-600 text-white rounded-lg shadow-sm transition-all"
            >
              Go
            </button>
          </div>
        </div>
      </div>
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map(c => c.id));
    }
  };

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

  const handleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(item => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleDeleteOne = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this candidate?")) return;
    await fetch("/api/admin/candidates", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    fetchData();
    setSelectedIds(selectedIds.filter(item => item !== id));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Delete ${selectedIds.length} selected candidates?`)) return;
    const res = await fetch("/api/admin/candidates/bulk-delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selectedIds })
    });
    if (res.ok) {
      setSelectedIds([]);
      fetchData();
    } else {
      alert("Failed to delete selected candidates");
    }
  };

  const handlePushConfirm = async () => {
    if (selectedIds.length === 0 || !selectedSupportId) {
      alert("Please select at least one candidate and an Application Support user");
      return;
    }
    setPushing(true);
    try {
      const res = await fetch("/api/admin/candidates/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateIds: selectedIds, supportUserId: selectedSupportId })
      });
      if (res.ok) {
        const data = await res.json();
        alert(`✅ Successfully pushed ${data.count} candidates to ${data.supportUser?.name || 'Support'}!`);
        setShowPushModal(false);
        setSelectedIds([]);
        setSelectedSupportId("");
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to push candidates");
      }
    } catch (e) {
      console.error(e);
      alert("Error pushing candidates");
    } finally {
      setPushing(false);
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
      toEmail: c.email?.startsWith('noemail-') ? '' : c.email,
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

  const handleSendMail = async () => {
    if (!mailModal.toEmail) {
      alert('Please provide a valid email address');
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
        alert('✅ Email sent and marked as completed!');
        setMailModal(null);
        fetchData();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to send email');
      }
    } catch (e) {
      alert('Error sending email');
    } finally {
      setSendingMail(false);
    }
  };

  const handleOpenBulkMailModal = () => {
    if (selectedIds.length === 0) return;
    setBulkMailModal({
      subject: 'Job Opportunities at GoJobSync - Complete Your Registration',
      message: `Dear Candidate,\n\nGreetings from The JobSync HR Team.\n\nThank you for your interest in exploring career opportunities through our platform. To proceed further with your profile evaluation, kindly complete your registration on our official job portal:\n\nWebsite: https://www.gojobsync.com/\n\nOnce your registration is completed, you will receive an acknowledgement email from our side. After receiving your acknowledgement confirmation, our recruitment team will proceed with suitable job opportunities across domestic and international locations based on your profile, experience, and eligibility.\n\nKindly ensure that your updated resume and relevant details are provided during the registration process to help us identify the right opportunities for you.\n\nFor any assistance, please feel free to contact us.\n\nRegards,\nDhivya\nHR Team – The JobSync\nMobile: +91 97895 69391\nEmail: hr@thejobsync.com\nWebsite: https://www.gojobsync.com/`
    });
  };

  const handleConfirmBulkMail = async () => {
    if (!bulkMailModal || selectedIds.length === 0) return;
    
    const idsToSend = bulkMailModal.unsentIds && bulkMailModal.unsentIds.length > 0 
      ? bulkMailModal.unsentIds 
      : selectedIds;
      
    setSendingMail(true);
    setMailProgress({ sent: 0, total: idsToSend.length });
    
    try {
      // Chunk size of 10 keeps each request well under serverless function timeouts
      const chunkSize = 10;
      let successCount = 0;
      let failedBatches = 0;
      const sentIds: string[] = [];
      
      for (let i = 0; i < idsToSend.length; i += chunkSize) {
        const chunk = idsToSend.slice(i, i + chunkSize);
        
        try {
          const res = await fetch("/api/admin/candidates/bulk-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              candidateIds: chunk,
              subject: bulkMailModal.subject,
              message: bulkMailModal.message
            })
          });
          
          if (res.ok) {
            const data = await res.json();
            successCount += data.count || 0;
            sentIds.push(...chunk);
          } else {
            const errData = await res.json().catch(() => ({}));
            console.warn(`Batch ${Math.floor(i / chunkSize) + 1} issue:`, errData.error || res.statusText);
            failedBatches++;
          }
        } catch (batchErr) {
          console.error(`Batch ${Math.floor(i / chunkSize) + 1} network error:`, batchErr);
          failedBatches++;
        }
        
        setMailProgress({ sent: Math.min(i + chunkSize, idsToSend.length), total: idsToSend.length });
      }
      
      let alertMsg = `✅ Successfully sent emails to ${successCount} candidate(s)!`;
      if (bulkMailModal.alreadySentCount) {
        alertMsg += ` (${bulkMailModal.alreadySentCount} already sent candidate(s) were automatically skipped).`;
      }
      if (failedBatches > 0) {
        alertMsg += ` ⚠️ Note: ${failedBatches} batch(es) had errors and were skipped.`;
      }
      alert(alertMsg);

      if (sentIds.length > 0) {
        setCandidates(prev => prev.map(c => sentIds.includes(c.id) ? { ...c, status: 'completed', emailSent: true } : c));
      }
      setSelectedIds([]);
      setBulkMailModal(null);
      fetchData();
    } catch (e: any) {
      console.error("Bulk email error:", e);
      alert(`Error sending bulk emails: ${e?.message || 'Please check your connection and try again'}`);
    } finally {
      setSendingMail(false);
      setMailProgress({ sent: 0, total: 0 });
    }
  };

  const handleAddCandidate = async () => {
    const res = await fetch("/api/candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        skills: form.skills ? form.skills.split(",").map(s => s.trim()) : [],
        source: "excel_upload"
      })
    });
    if (res.ok) {
      setShowAddModal(false);
      setForm({ name: "", email: "", phone: "", skills: "", experience: "", education: "", currentRole: "", location: "", resumeUrl: "" });
      fetchData();
    } else {
      const d = await res.json();
      alert(d.error || "Error adding candidate");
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
           // If no recognizable headers were found, assume standard template order but no header row
           bestHeaders = ['name', 'email', 'phone', 'department', 'education', 'location', 'skills', 'experience', 'currentrole', 'resumeurl'];
           headerRowIndex = -1; // Start processing from row 0
        }

        // 2. Process data rows below the header
        const candidatesPayload = [];
        for (let i = headerRowIndex + 1; i < rows.length; i++) {
          const row = rows[i];
          // Skip completely empty rows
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

          // Data-driven fallback: If fields are still missing, try to infer them from remaining columns
          if (!email || !phone || !name) {
             row.forEach((cell, idx) => {
                const str = String(cell || '').trim();
                if (!str) return;
                
                // If it looks like an email and we don't have one
                if (!email && str.includes('@') && str.includes('.')) {
                   email = str;
                } 
                // If it looks like a phone number (at least 9 digits)
                else if (!phone && str.replace(/[^0-9]/g, '').length >= 9 && str.replace(/[^0-9]/g, '').length <= 15) {
                   phone = str;
                }
                // If we don't have a name, and it's a short text (not an email or phone or long sentence)
                else if (!name && str.length > 2 && str.length < 50 && !str.includes('@') && !str.match(/[0-9]{5}/)) {
                   name = str;
                }
             });
          }

          // Only push if at least one meaningful field exists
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
            body: JSON.stringify({ candidates: chunk })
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

        alert(`✅ Successfully uploaded ${successCount} candidates from Excel!`);
        setShowExcelModal(false);
        fetchData();

      } catch (err: any) {
        console.error(err);
        alert("Error reading Excel file: " + err.message);
      } finally {
        setUploadingExcel(false);
        setUploadProgress({ uploaded: 0, total: 0 });
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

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
      setNewResumeInput("");
      fetchData();
      alert("✅ Resume URL updated successfully!");
    } else {
      alert("Failed to update resume URL");
    }
  };

  // Format "NA" helper
  const renderField = (val: any) => {
    if (val === undefined || val === null || val === "" || val === "-" || val === "null" || val === "undefined" || val === "Not specified") {
      return <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded text-xs font-semibold">NA</span>;
    }
    return <span className="text-gray-800">{val}</span>;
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
          return null;
        }
      }
    } catch {}
    return c.education;
  };

  const getExperienceString = (c: any) => {
    if (!c.experience || c.experience === 'NA') return null;
    try {
      if (typeof c.experience === 'string' && c.experience.startsWith('[')) {
        const exps = JSON.parse(c.experience);
        if (Array.isArray(exps)) {
          const validExps = exps.filter((e: any) => e.role || e.company);
          if (validExps.length > 0) {
            return validExps.map((e: any) => {
              if (e.role && e.company) return `${e.role} at ${e.company}`;
              return e.role || e.company;
            }).join(' | ');
          }
          return null; // Return null to let the renderer show NA
        }
      }
    } catch {}
    return c.experience;
  };

  const getLocationString = (c: any) => {
    if (!c.location || c.location === 'NA') return null;
    try {
      if (typeof c.location === 'string' && c.location.startsWith('{')) {
        const loc = JSON.parse(c.location);
        let stateName = loc.state;
        if (loc.state && loc.country) {
          const stateObj = State.getStateByCodeAndCountry(loc.state, loc.country);
          if (stateObj) stateName = stateObj.name;
        } else if (loc.state) {
          const stateObj = State.getStateByCodeAndCountry(loc.state, 'IN');
          if (stateObj) stateName = stateObj.name;
        }
        const parts = [loc.city, loc.district, stateName].filter(p => p && p.trim() !== "");
        const uniqueParts = Array.from(new Set(parts));
        const res = uniqueParts.join(', ');
        return res ? res : null;
      }
    } catch {}
    
    if (typeof c.location === 'string') {
        const statesIN = State.getStatesOfCountry('IN');
        const parts = c.location.split(',').map((p: string) => p.trim()).filter(Boolean);
        const decodedParts = parts.map((p: string) => {
             if (p.toUpperCase() === 'IN') return 'India';
             const stateObj = statesIN.find(s => s.isoCode.toUpperCase() === p.toUpperCase());
             return stateObj ? stateObj.name : p;
        });
        const uniqueDecoded = Array.from(new Set(decodedParts));
        return uniqueDecoded.join(', ') || null;
    }
    
    return c.location;
  };

  const calculateProfileScore = (c: any) => {
    let locValid = false;
    try {
      if (c.location && c.location.startsWith('{')) {
        const loc = JSON.parse(c.location);
        if (loc.state && loc.city) locValid = true;
      } else if (c.location && c.location !== 'NA') {
        locValid = true;
      }
    } catch {}

    let eduValid = false;
    let cgpaValid = false;
    try {
      if (c.education && c.education.startsWith('[')) {
        const edu = JSON.parse(c.education);
        if (Array.isArray(edu) && edu.length > 0 && edu[0].degree && edu[0].college) eduValid = true;
        if (Array.isArray(edu) && edu.length > 0 && edu[0].cgpa) cgpaValid = true;
      } else if (c.education && c.education !== 'NA') {
        eduValid = true;
      }
    } catch {}

    let expValid = false;
    try {
      if (c.experience && c.experience.startsWith('[')) {
        const exp = JSON.parse(c.experience);
        if (Array.isArray(exp) && exp.length > 0 && (exp[0].company || exp[0].role)) expValid = true;
      } else if (c.experience && c.experience !== 'NA') {
        expValid = true;
      }
    } catch {}

    let skillsValid = false;
    try {
      if (Array.isArray(c.skills) && c.skills.length > 0) skillsValid = true;
      else if (typeof c.skills === 'string' && c.skills.startsWith('[')) {
        const skills = JSON.parse(c.skills);
        if (Array.isArray(skills) && skills.length > 0) skillsValid = true;
      } else if (c.skills && c.skills !== 'NA') {
        skillsValid = true;
      }
    } catch {}

    const conditions = [
      c.name,
      c.email,
      c.phone,
      c.gender,
      c.headline,
      c.summary,
      locValid,
      eduValid,
      skillsValid,
      (expValid || cgpaValid),
      c.resumeUrl,
      c.preferredRoles
    ];
    
    const filled = conditions.filter(Boolean).length;
    return Math.round((filled / conditions.length) * 100);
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
        alert("✅ Candidate profile updated successfully!");
        setCandidates(candidates.map(c => c.id === viewResume.id ? { ...c, ...editForm } : c));
        setViewResume({ ...viewResume, ...editForm });
        setIsEditing(false);
      } else {
        alert("Failed to update candidate profile");
      }
    } catch {
      alert("Error updating profile");
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        "Name": "MANIARASI M",
        "Email": "maniarasi39@gmail.com",
        "Phone": "+918300431833",
        "Department": "Computer Science",
        "Education": "M.Sc - Computer Science (Manonmaniyam Sundaranar University)",
        "Location": "Pathamadai, TN",
        "Skills": "React, Node.js, JavaScript, MongoDB",
        "Experience": "2 Years Software Engineer at ABC Tech",
        "Current Role": "Frontend Developer",
        "Resume URL": "https://drive.google.com/file/d/example_resume_link/view"
      },
      {
        "Name": "SUBASH G",
        "Email": "subashgopi0105@gmail.com",
        "Phone": "+919342215834",
        "Department": "Data Science",
        "Education": "M.Sc Data Science (Vellore Institute of Technology (VIT))",
        "Location": "Gudiyattam, TN",
        "Skills": "Python, Machine Learning, Data Analysis, SQL",
        "Experience": "Fresher",
        "Current Role": "Data Analyst Trainee",
        "Resume URL": "https://drive.google.com/file/d/sample_resume_link_2/view"
      },
      {
        "Name": "Priyansh Kushwaha",
        "Email": "priyanshkushwaha88@gmail.com",
        "Phone": "9340767198",
        "Department": "Information Technology",
        "Education": "B.Tech - Computer Science (Gyan Ganga Institute of Technology)",
        "Location": "Bangalore, KA",
        "Skills": "Java, Spring Boot, Microservices, AWS",
        "Experience": "3 Years Backend Developer",
        "Current Role": "Senior Software Engineer",
        "Resume URL": ""
      }
    ];

    const worksheet = utils.json_to_sheet(sampleData);
    worksheet["!cols"] = [
      { wch: 20 }, { wch: 30 }, { wch: 15 }, { wch: 22 }, { wch: 45 },
      { wch: 20 }, { wch: 35 }, { wch: 30 }, { wch: 25 }, { wch: 45 }
    ];
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, "Candidate Upload Template");
    writeFile(workbook, "Candidate_Upload_Template.xlsx");
  };

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      let allCandidates: any[] = [];
      let page = 1;
      const limit = 5000;
      
      while (true) {
        const query = new URLSearchParams({ 
          page: page.toString(), 
          limit: limit.toString(), 
          search: search, 
          sourceTab: sourceTab 
        }).toString();
        
        const res = await fetch(`/api/admin/candidates/export?${query}`);
        if (!res.ok) throw new Error("Failed to fetch export data");
        const data = await res.json();
        
        if (data.candidates && data.candidates.length > 0) {
          allCandidates = [...allCandidates, ...data.candidates];
        }
        
        if (!data.candidates || data.candidates.length < limit) break;
        page++;
      }

      const dataToExport = allCandidates.map(c => {
        let expStr = c.experience || "NA";
        if (expStr.startsWith('[')) {
          try {
            const expArr = JSON.parse(expStr);
            if (Array.isArray(expArr) && expArr.length > 0) {
              expStr = expArr.map((e: any) => `${e.role || 'Role'} at ${e.company || 'Company'} (${e.from || ''} - ${e.to || ''})`).join(' | ');
            } else {
              expStr = "NA";
            }
          } catch (e) {
            // keep as is
          }
        }

        return {
          "Job Title": c.requirement?.title || c.appliedFor || c.currentRole || "NA",
          "Date of application": c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-GB') : "NA",
          "Name": c.name || "NA",
          "Email ID": c.email || "NA",
          "Phone Number": c.phone || "NA",
          "Current Location": getLocationString(c) || "NA",
          "Preferred Locations": c.preferredLocations || "NA",
          "Total Experience": expStr,
          "Curr. Company name": c.currentCompany || "NA",
          "Curr. Company Designation": c.currentRole || "NA",
          "Annual Salary": c.currentSalary || "NA",
          "Notice period / Availability to join": c.noticePeriod || "NA"
        };
      });

      const worksheet = utils.json_to_sheet(dataToExport);
      worksheet["!cols"] = [
        { wch: 25 }, // Job Title
        { wch: 20 }, // Date of application
        { wch: 25 }, // Name
        { wch: 35 }, // Email ID
        { wch: 15 }, // Phone Number
        { wch: 20 }, // Current Location
        { wch: 30 }, // Preferred Locations
        { wch: 15 }, // Total Experience
        { wch: 25 }, // Curr. Company name
        { wch: 25 }, // Curr. Company Designation
        { wch: 20 }, // Annual Salary
        { wch: 30 }  // Notice period
      ];
      
      const workbook = utils.book_new();
      utils.book_append_sheet(workbook, worksheet, "Candidates");
      writeFile(workbook, `Candidates_Export_${new Date().getTime()}.xlsx`);
    } catch (err: any) {
      console.error("Export Error:", err);
      alert("Failed to export data: " + (err.message || String(err)));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-6">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Candidate Management (ERP)</h1>
          <p className="text-xs text-gray-500">Manage applied candidates, upload Excel dumps, and push profiles to Application Support</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleExportData} disabled={isExporting} className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-sm font-semibold hover:bg-indigo-100 shadow-sm transition disabled:opacity-50" title="Export Current List to Excel">
            <Download size={16} /> {isExporting ? "Exporting..." : "Export Data"}
          </button>
          <button onClick={handleDownloadTemplate} className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-sm font-semibold hover:bg-blue-100 shadow-sm transition" title="Download Excel Sample Template">
            <Download size={16} /> Sample Template
          </button>
          <button onClick={() => setShowExcelModal(true)} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 shadow-sm transition">
            <Upload size={16} /> Upload Excel
          </button>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2 bg-[#0f172a] text-white rounded-lg text-sm font-medium hover:bg-slate-800 shadow-sm transition">
            <Plus size={16} /> Add Candidate
          </button>
        </div>
      </div>

      {/* Filter Tabs & Bulk Actions Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-4 rounded-xl shadow-sm border mb-6 gap-4">
        {/* Source Tabs */}
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button onClick={() => handleTabChange('all')} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition ${sourceTab === 'all' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            All ({summary.all})
          </button>
          <button onClick={() => handleTabChange('applied')} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition ${sourceTab === 'applied' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            Applied ({summary.applied})
          </button>
          <button onClick={() => handleTabChange('registered')} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition ${sourceTab === 'registered' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            Registered ({summary.registered})
          </button>
          <button onClick={() => handleTabChange('excel_upload')} className={`px-4 py-1.5 rounded-md text-xs font-semibold transition ${sourceTab === 'excel_upload' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            Excel Uploads ({summary.excel_upload})
          </button>
        </div>

        {/* Search & Bulk Actions */}
        <div className="flex flex-wrap items-center gap-3 w-full justify-end">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Per Page:</span>
            <select 
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="text-xs border rounded-md py-1.5 px-2 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white cursor-pointer"
            >
              <option value={25}>25</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={500}>500</option>
            </select>
          </div>
          {filtered.length > 0 && (
            <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-lg">
              <button onClick={handleSelectCurrentPage} className="flex items-center gap-1 px-3 py-1 bg-orange-500 text-white rounded text-xs font-medium hover:bg-orange-600 transition">
                <CheckSquare size={12} /> Select This Page ({paginatedCandidates.length})
              </button>
            </div>
          )}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg animate-fade-in">
              <span className="text-xs font-bold text-blue-700">{selectedIds.length} selected</span>
              <button onClick={handleOpenBulkMailModal} className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white rounded text-xs font-medium hover:bg-green-700 min-w-[120px] justify-center">
                <Mail size={12} /> Send Mail
              </button>
              <button onClick={() => setShowPushModal(true)} className="flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded text-xs font-medium hover:bg-blue-700">
                <Send size={12} /> Push to Support
              </button>
              <button onClick={handleBulkDelete} className="flex items-center gap-1 px-3 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700">
                <Trash2 size={12} /> Delete
              </button>
            </div>
          )}
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search name, email, phone..." value={search} onChange={handleSearchChange} className="w-full pl-9 pr-4 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>
      </div>

      {/* Candidates Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {/* Top Pagination Bar */}
        {renderPagination('top')}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-4 w-10 text-center">
                  <button onClick={handleSelectAll} className="text-gray-500 hover:text-gray-700 flex items-center justify-center">
                    {filtered.length > 0 && selectedIds.length === filtered.length ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} />}
                  </button>
                </th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Job Title</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Date of Appl.</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Name</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Profile Score</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Email ID</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Phone Number</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Current Location</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Preferred Loc.</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Total Experience</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Curr. Company Name</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Curr. Designation</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Annual Salary</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Notice Period</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Support</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Resume</th>
                <th className="text-left p-4 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap sticky right-0 bg-gray-50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} className="p-8 text-center text-gray-500">Loading candidates...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={10} className="p-8 text-center text-gray-400">No candidates found in this view</td></tr>
              ) : paginatedCandidates.map(c => {
                const isSelected = selectedIds.includes(c.id);
                const supportUserObj = supportUsers.find(u => u.id === c.assignedSupportId) || c.assignedSupport;
                const supportName = supportUserObj?.name || c.assignedSupport?.name || null;
                const score = calculateProfileScore(c);
                return (
                  <tr key={c.id} className={`border-b hover:bg-gray-50 transition ${isSelected ? 'bg-blue-50/50' : ''}`} onClick={() => handleOpenModal(c)}>
                    <td className="p-4 text-center" onClick={(e) => handleSelectRow(c.id, e)}>
                      <button className="text-gray-500 hover:text-gray-700 flex items-center justify-center">
                        {isSelected ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} />}
                      </button>
                    </td>
                    <td className="p-4 text-sm font-medium text-slate-700 whitespace-nowrap" title={c.requirement?.title || c.currentRole || c.appliedFor || ""}>
                      <div className="max-w-[150px] truncate">{renderField(c.requirement?.title || c.currentRole || c.appliedFor)}</div>
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">{c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-GB') : "NA"}</td>
                    <td className="p-4 text-sm font-semibold whitespace-nowrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {renderField(c.name)}
                        {c.hasPaidJobFair || c.passType === 'mjf_paid' ? (
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded-full border border-green-300 shadow-2xs whitespace-nowrap">
                            Mega Job Fair Paid
                          </span>
                        ) : null}
                        {c.hasPaidCareer || c.passType === 'career_paid' ? (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-300 shadow-2xs whitespace-nowrap">
                            Paid
                          </span>
                        ) : null}
                        {(c.hasFreeJobFair || c.passType === 'mjf_free' || c.isFreePass) && !c.hasPaidJobFair && c.passType !== 'mjf_paid' ? (
                          <span className="px-2 py-0.5 bg-sky-100 text-sky-800 text-[10px] font-bold rounded-full border border-sky-300 shadow-2xs whitespace-nowrap">
                            Mega Job Fair Free
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="p-4 text-sm whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2 shadow-inner">
                          <div className={`h-2 rounded-full ${score === 100 ? 'bg-green-500' : score > 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${score}%` }}></div>
                        </div>
                        <span className="text-xs font-bold text-gray-700">{score}%</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">
                      <div>{renderField(c.email)}</div>
                      {c.status === 'completed' && (
                        <div className="mt-1"><span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full border border-green-200">✓ Mail Sent</span></div>
                      )}
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {renderField(c.phone)}
                        {c.whatsappSent && (
                          <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200 whitespace-nowrap">✓ Sent</span>
                        )}
                        {c.phone && c.phone !== "NA" && c.phone !== "-" && (
                          <a 
                            href={getRegistrationWhatsAppLink(c.name || 'Candidate', c.phone)}
                            target="_blank" 
                            rel="noopener noreferrer" 
                            onClick={(e) => { e.stopPropagation(); handleWhatsAppClick(c.id); }} 
                            className={`transition flex-shrink-0 ${c.whatsappSent ? 'text-gray-400 hover:text-emerald-500' : 'text-emerald-500 hover:text-emerald-600'}`} 
                            title={c.whatsappSent ? "WhatsApp already sent (click to send again)" : "Chat on WhatsApp"}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
                              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                            </svg>
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">{renderField(getLocationString(c))}</td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">{renderField(c.preferredLocations)}</td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap" title={parseExperienceStr(c.experience)}>
                      <div className="max-w-[200px] truncate">{renderField(parseExperienceStr(c.experience))}</div>
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap" title={c.currentCompany || ""}>
                      <div className="max-w-[150px] truncate">{renderField(c.currentCompany)}</div>
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap" title={c.currentRole || ""}>
                      <div className="max-w-[150px] truncate">{renderField(c.currentRole)}</div>
                    </td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">{renderField(c.currentSalary)}</td>
                    <td className="p-4 text-sm text-gray-600 whitespace-nowrap">{renderField(c.noticePeriod)}</td>
                    <td className="p-4 text-xs whitespace-nowrap">
                      {supportName ? (
                        <span className="px-2 py-1 bg-cyan-100 text-cyan-800 rounded-full font-medium flex items-center gap-1 w-max">
                          <UserCheck size={12} /> {supportName}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Not pushed</span>
                      )}
                    </td>
                    <td className="p-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        {c.resumeUrl ? (
                          <button onClick={() => handleOpenModal(c)} className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-semibold hover:bg-blue-100 transition">
                            <Eye size={14} /> View
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-[11px] font-bold">NA</span>
                            <button onClick={() => handleOpenModal(c)} className="text-blue-600 hover:underline text-xs font-semibold">+ Attach</button>
                          </div>
                        )}
                        {c.email && (
                          <a href={`mailto:${c.email}?subject=Regarding Your Job Application at The GoJobSync`} onClick={(e) => e.stopPropagation()} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition shadow-sm" title={`Email ${c.email}`}>
                            <Mail size={14} />
                          </a>
                        )}
                        {c.phone && (
                          <a href={getRegistrationWhatsAppLink(c.name, c.phone)} target="_blank" rel="noopener noreferrer" onClick={(e) => { e.stopPropagation(); handleWhatsAppClick(c.id); }} className={`p-1.5 rounded-lg transition shadow-sm ${c.whatsappSent ? 'bg-gray-100 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`} title={c.whatsappSent ? `WhatsApp ${c.phone} (Already sent)` : `WhatsApp ${c.phone}`}>
                            <Phone size={14} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="p-4 sticky right-0 bg-white" onClick={(e) => e.stopPropagation()}>
                      <button onClick={(e) => handleDeleteOne(c.id, e)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete Candidate">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination Bar */}
        {renderPagination('bottom')}
      </div>

      {/* Push to Application Support Modal */}
      {showPushModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Send size={18} className="text-blue-600" /> Push Candidates to Support
              </h2>
              <button onClick={() => setShowPushModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              You have selected <strong className="text-blue-600 font-bold">{selectedIds.length} candidate(s)</strong>. Select an Application Support team member to push these profiles to their <strong>Fresh Dump</strong> workspace:
            </p>
            <div className="space-y-3 mb-6 max-h-60 overflow-y-auto">
              {supportUsers.length === 0 ? (
                <div className="p-4 text-center bg-gray-50 rounded-lg border text-sm text-gray-500">
                  No Application Support accounts found. Go to Employees to create one.
                </div>
              ) : (
                supportUsers.map(su => (
                  <label key={su.id} className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition ${selectedSupportId === su.id ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500' : 'hover:bg-gray-50'}`}>
                    <div className="flex items-center gap-3">
                      <input type="radio" name="supportUser" checked={selectedSupportId === su.id} onChange={() => setSelectedSupportId(su.id)} className="w-4 h-4 text-blue-600" />
                      <div>
                        <div className="text-sm font-bold text-gray-800">{su.name}</div>
                        <div className="text-xs text-gray-500">{su.email}</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 bg-cyan-100 text-cyan-800 text-[10px] font-bold rounded-full">{su.designation || 'Support'}</span>
                  </label>
                ))
              )}
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t">
              <button onClick={() => setShowPushModal(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={handlePushConfirm} disabled={pushing || !selectedSupportId} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">
                {pushing ? "Pushing..." : "Confirm Push"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Upload Modal */}
      {showExcelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Upload size={18} className="text-emerald-600" /> Upload Excel Dump
              </h2>
              <button onClick={() => setShowExcelModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Upload an Excel sheet (`.xlsx`, `.xls`, `.csv`) containing candidate data. Profiles without specific fields will automatically show as <strong className="text-gray-700">NA</strong>.
            </p>
            <div className="mb-4 flex justify-center">
              <button onClick={handleDownloadTemplate} type="button" className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold hover:bg-blue-100 transition shadow-sm w-full justify-center">
                <Download size={14} /> Download Sample Excel Template (.xlsx)
              </button>
            </div>
            <div className="border-2 border-dashed border-emerald-300 bg-emerald-50/30 rounded-xl p-6 text-center cursor-pointer hover:bg-emerald-50 transition mb-6" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-700">Click to select file</p>
              <p className="text-xs text-gray-500 mt-1">Supports Excel and CSV formats</p>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx,.xls,.csv" className="hidden" />
            </div>
            {uploadingExcel && (
              <div className="flex flex-col items-center justify-center gap-2 text-sm text-emerald-700 font-medium mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  {uploadProgress.total > 0 
                    ? `Processing... (${uploadProgress.uploaded} / ${uploadProgress.total})` 
                    : "Reading and processing file..."}
                </div>
                {uploadProgress.total > 0 && (
                  <div className="w-full bg-emerald-100 h-2 rounded-full mt-2 overflow-hidden">
                    <div 
                      className="bg-emerald-600 h-full transition-all duration-300" 
                      style={{ width: `${(uploadProgress.uploaded / uploadProgress.total) * 100}%` }}
                    />
                  </div>
                )}
              </div>
            )}
            <div className="flex justify-end pt-3 border-t">
              <button onClick={() => setShowExcelModal(false)} className="px-4 py-2 border rounded-lg text-sm text-gray-600 hover:bg-gray-50">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Details & Resume Modal */}
      {viewResume && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-5 sticky top-0 bg-white border-b pb-4">
              <div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${viewResume.source === 'excel_upload' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                  {viewResume.source === 'excel_upload' ? 'Excel Upload' : 'Applied Online'}
                </span>
                <h2 className="text-lg font-bold text-gray-800 mt-1">Candidate Profile</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isEditing ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                >
                  <Edit2 size={14} /> {isEditing ? 'Cancel Edit' : 'Edit Profile'}
                </button>
                <button onClick={() => setViewResume(null)} className="p-2 hover:bg-gray-100 rounded-full text-gray-500"><X size={20} /></button>
              </div>
            </div>

            {/* Quick Contact Bar */}
            <div className="flex flex-wrap gap-3 mb-5 p-3 bg-slate-50 rounded-xl border border-slate-200 justify-between items-center">
              <span className="text-xs font-bold text-slate-600 flex items-center gap-1">Quick Message:</span>
              <div className="flex gap-2">
                {viewResume.email && (
                  <button onClick={(e) => handleOpenMailModal(viewResume, e)} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition shadow-sm">
                    <Mail size={14} /> Email Candidate
                  </button>
                )}
                {viewResume.phone && (
                  <a href={getRegistrationWhatsAppLink(viewResume.name, viewResume.phone)} target="_blank" rel="noopener noreferrer" onClick={() => handleWhatsAppClick(viewResume.id)} className={`flex items-center gap-1.5 px-3 py-1.5 text-white rounded-lg text-xs font-semibold transition shadow-sm ${viewResume.whatsappSent ? 'bg-emerald-400 hover:bg-emerald-500' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                    <Phone size={14} /> {viewResume.whatsappSent ? "WhatsApp Sent" : "WhatsApp Message"}
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center gap-4 mb-6 pb-5 border-b">
              <div className="w-14 h-14 rounded-full bg-[#0f172a] flex items-center justify-center text-white text-xl font-bold">{viewResume.name?.[0]?.toUpperCase() || 'C'}</div>
              <div>
                <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2 flex-wrap">
                  {renderField(viewResume.name)}
                  {viewResume.hasPaidJobFair || viewResume.passType === 'mjf_paid' ? (
                    <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs font-bold rounded-full border border-green-300 shadow-2xs whitespace-nowrap">
                      Mega Job Fair Paid
                    </span>
                  ) : null}
                  {viewResume.hasPaidCareer || viewResume.passType === 'career_paid' ? (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-300 shadow-2xs whitespace-nowrap">
                      Paid
                    </span>
                  ) : null}
                  {(viewResume.hasFreeJobFair || viewResume.passType === 'mjf_free' || viewResume.isFreePass) && !viewResume.hasPaidJobFair && viewResume.passType !== 'mjf_paid' ? (
                    <span className="px-2 py-0.5 bg-sky-100 text-sky-800 text-xs font-bold rounded-full border border-sky-300 shadow-2xs whitespace-nowrap">
                      Mega Job Fair Free
                    </span>
                  ) : null}
                </h3>
                <p className="text-sm text-gray-500">{renderField(viewResume.currentRole || viewResume.appliedFor)}</p>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-3 bg-amber-50/50 p-4 rounded-xl border border-amber-200 mb-4">
                <div><label className="text-xs text-gray-500 font-semibold">Name</label><input type="text" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-gray-500 font-semibold">Mail ID</label><input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                  <div><label className="text-xs text-gray-500 font-semibold">Contact No</label><input type="text" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="text-xs text-gray-500 font-semibold">Experience</label><input type="text" value={editForm.experience} onChange={e => setEditForm({ ...editForm, experience: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                  <div><label className="text-xs text-gray-500 font-semibold">Education</label><input type="text" value={editForm.education} onChange={e => setEditForm({ ...editForm, education: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                </div>
                <div><label className="text-xs text-gray-500 font-semibold">Location</label><input type="text" value={editForm.location} onChange={e => setEditForm({ ...editForm, location: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                <div><label className="text-xs text-gray-500 font-semibold">Skills (comma separated)</label><input type="text" value={editForm.skills} onChange={e => setEditForm({ ...editForm, skills: e.target.value })} className="w-full p-2 border rounded text-sm bg-white mt-1" /></div>
                <div className="flex justify-end gap-2 pt-2">
                  <button onClick={() => setIsEditing(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-300">Cancel</button>
                  <button onClick={handleUpdateProfile} disabled={updatingProfile} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 shadow-sm disabled:opacity-50">
                    <Save size={14} /> {updatingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Mail ID</p><p className="text-sm font-medium text-gray-800">{renderField(viewResume.email)}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Contact No</p><p className="text-sm font-medium text-gray-800">{renderField(viewResume.phone)}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Experience</p><p className="text-sm font-medium text-gray-800 line-clamp-3">{renderField(getExperienceString(viewResume))}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Education</p><p className="text-sm font-medium text-gray-800 line-clamp-3">{renderField(getEducationString(viewResume))}</p></div>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xs text-gray-500 mb-1">Location</p><p className="text-sm font-medium text-gray-800">{renderField(getLocationString(viewResume))}</p></div>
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
                          arr = [];
                        }
                        return Array.from(new Set(arr));
                      } catch { 
                        return Array.isArray(viewResume.skills) ? Array.from(new Set(viewResume.skills)) : (typeof viewResume.skills === 'string' ? Array.from(new Set(viewResume.skills.split(',').map((s: string) => s.trim()))) : []); 
                      } 
                    })().map((skill: any, i: number) => (
                      <span key={i} className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">{skill}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 mt-4">
              {/* Resume Section with NA Fallback & Attach Later */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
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
                    <p className="text-xs text-gray-500 mb-3">No resume was attached during online application or Excel upload.</p>
                    <div className="flex gap-2">
                      <input type="text" placeholder="Paste Resume URL (e.g., Google Drive link)..." value={newResumeInput} onChange={e => setNewResumeInput(e.target.value)} className="flex-1 p-2 border rounded text-xs bg-white" />
                      <button onClick={handleUpdateResume} disabled={!newResumeInput} className="px-4 py-2 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 disabled:opacity-50">Attach Resume</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 border-b pb-3"><h2 className="text-lg font-bold">Add Candidate Manually</h2><button onClick={() => setShowAddModal(false)}><X size={20} /></button></div>
            <div className="space-y-3">
              <input placeholder="Full Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
              <div className="grid grid-cols-2 gap-3"><input placeholder="Mail ID" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="p-2.5 border rounded-lg text-sm" /><input placeholder="Contact No" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="p-2.5 border rounded-lg text-sm" /></div>
              <input placeholder="Department / Role" value={form.currentRole} onChange={e => setForm({...form, currentRole: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
              <input placeholder="Skills (comma separated)" value={form.skills} onChange={e => setForm({...form, skills: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
              <div className="grid grid-cols-2 gap-3"><input placeholder="Experience" value={form.experience} onChange={e => setForm({...form, experience: e.target.value})} className="p-2.5 border rounded-lg text-sm" /><input placeholder="Education" value={form.education} onChange={e => setForm({...form, education: e.target.value})} className="p-2.5 border rounded-lg text-sm" /></div>
              <input placeholder="Location" value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
              <input placeholder="Resume URL (optional)" value={form.resumeUrl} onChange={e => setForm({...form, resumeUrl: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm" />
            </div>
            <div className="flex justify-end gap-3 mt-6 pt-3 border-t"><button onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded-lg text-sm">Cancel</button><button onClick={handleAddCandidate} className="px-4 py-2 bg-[#0f172a] text-white rounded-lg text-sm font-medium">Add Candidate</button></div>
          </div>
        </div>
      )}

      {/* Mail Modal */}
      {mailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 animate-fade-in" onClick={() => !sendingMail && setMailModal(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 border-b pb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Mail size={20} className="text-[#2563EB]" /> Send Registration Email
              </h2>
              <button onClick={() => setMailModal(null)} disabled={sendingMail} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 disabled:opacity-50"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">From Email (Sender)</label>
                <input type="email" value={mailModal.fromEmail} onChange={e => setMailModal({...mailModal, fromEmail: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-blue-50/50 focus:bg-white transition" placeholder="Sender's email" disabled={sendingMail} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">To Email</label>
                <input type="email" value={mailModal.toEmail} onChange={e => setMailModal({...mailModal, toEmail: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Candidate's email" disabled={sendingMail} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                <input type="text" value={mailModal.subject} onChange={e => setMailModal({...mailModal, subject: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Email subject" disabled={sendingMail} />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Message</label>
                <textarea rows={15} value={mailModal.message} onChange={e => setMailModal({...mailModal, message: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Email content..." disabled={sendingMail}></textarea>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button onClick={() => setMailModal(null)} disabled={sendingMail} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 transition disabled:opacity-50">Cancel</button>
                <button onClick={handleSendMail} disabled={sendingMail} className="flex items-center gap-2 px-5 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-bold hover:bg-[#2563EB]/90 transition shadow-sm disabled:opacity-50">
                  {sendingMail ? <div className="spinner" style={{width: 16, height: 16, border: '2px solid white', borderTopColor: 'transparent'}} /> : <Mail size={16} />}
                  {sendingMail ? 'Sending...' : 'Send Email'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Mail Modal */}
      {bulkMailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 animate-fade-in" onClick={() => !sendingMail && setBulkMailModal(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5 border-b pb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Mail size={20} className="text-[#2563EB]" /> Send Bulk Registration Email
              </h2>
              <button onClick={() => setBulkMailModal(null)} disabled={sendingMail} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 disabled:opacity-50"><X size={20} /></button>
            </div>
            
            {!sendingMail && mailProgress.total === 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-600 mb-2">
                  You are about to send this email to <strong className="text-blue-600 font-bold">{selectedIds.length} candidate(s)</strong>. You can review or edit the content below before sending.
                </p>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Subject</label>
                  <input type="text" value={bulkMailModal.subject} onChange={e => setBulkMailModal({...bulkMailModal, subject: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Email subject" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Message</label>
                  <textarea rows={15} value={bulkMailModal.message} onChange={e => setBulkMailModal({...bulkMailModal, message: e.target.value})} className="w-full p-2.5 border rounded-lg text-sm bg-gray-50 focus:bg-white transition" placeholder="Email content..."></textarea>
                </div>
                <div className="pt-2 flex justify-end gap-2 border-t mt-4">
                  <button onClick={() => setBulkMailModal(null)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-bold hover:bg-gray-200 transition">Cancel</button>
                  <button onClick={handleConfirmBulkMail} className="flex items-center gap-2 px-5 py-2 bg-[#2563EB] text-white rounded-lg text-sm font-bold hover:bg-[#2563EB]/90 transition shadow-sm">
                    <Send size={16} /> Confirm & Send Mail
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin mb-4" />
                <h3 className="text-lg font-bold text-gray-800 mb-2">Sending Emails...</h3>
                <p className="text-gray-500 font-medium text-sm">Please do not close this window.</p>
                
                <div className="w-full bg-gray-200 h-3 rounded-full mt-6 overflow-hidden max-w-md">
                  <div 
                    className="bg-[#2563EB] h-full transition-all duration-300" 
                    style={{ width: `${(mailProgress.sent / mailProgress.total) * 100}%` }}
                  />
                </div>
                <p className="text-sm font-bold text-[#2563EB] mt-2">
                  {mailProgress.sent} / {mailProgress.total} Sent
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
