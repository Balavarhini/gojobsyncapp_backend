'use client';

import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { read, utils } from 'xlsx';
import { useAuth } from '@/context/AuthContext';

export default function BulkExcelUploadPage() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ uploaded: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" || selected.name.endsWith('.xlsx') || selected.name.endsWith('.csv')) {
        setFile(selected);
      } else {
        toast.error("Please select a valid Excel or CSV file.");
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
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
            if (norm.includes('company') || norm.includes('email') || norm.includes('phone') || norm.includes('contact') || norm.includes('website')) {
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
           bestHeaders = ['company', 'contact', 'email', 'phone', 'address', 'website'];
           headerRowIndex = -1; 
        }

        const leadsPayload = [];
        for (let i = headerRowIndex + 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.every(cell => cell === undefined || cell === null || String(cell).trim() === '')) {
            continue;
          }

          let companyName = '', email = '', phone = '', contactPerson = '', address = '', website = '', requirementDetails = '', remark = '', position = '';

          bestHeaders.forEach((norm, colIndex) => {
            const val = row[colIndex];
            if (val === undefined || val === null || val === '') return;
            const strVal = String(val).trim();
            
            if (!companyName && (norm.includes('company') || norm.includes('business') || norm.includes('org') || norm.includes('client'))) companyName = strVal;
            else if (!email && (norm.includes('email') || norm.includes('mail') || norm.includes('id'))) email = strVal;
            else if (!phone && (norm.includes('phone') || norm.includes('contact') || norm.includes('mobile') || norm.includes('cell') || norm.includes('number'))) phone = strVal;
            else if (!contactPerson && (norm.includes('contactperson') || norm.includes('person') || norm.includes('name'))) contactPerson = strVal;
            else if (!position && (norm.includes('position') || norm.includes('designation') || norm.includes('role') || norm.includes('title'))) position = strVal;
            else if (!address && (norm.includes('address') || norm.includes('location') || norm.includes('city'))) address = strVal;
            else if (!website && (norm.includes('website') || norm.includes('url') || norm.includes('link'))) website = strVal;
            else if (!requirementDetails && (norm.includes('req') || norm.includes('detail') || norm.includes('need'))) requirementDetails = strVal;
            else if (!remark && (norm.includes('remark') || norm.includes('note') || norm.includes('comment'))) remark = strVal;
          });

          if (!companyName && !email && !phone && !contactPerson) continue;

          if (companyName || email || phone || contactPerson) {
            leadsPayload.push({
              companyName: companyName || contactPerson || 'Unknown Company',
              email: email || null,
              phone: phone || null,
              contactPerson: contactPerson || null,
              position: position || null,
              address: address || null,
              website: website || null,
              requirementDetails: requirementDetails || null,
              remark: remark || null,
              status: 'fresh'
            });
          }
        }

        const totalRecords = leadsPayload.length;
        if (totalRecords === 0) {
          toast.error("No valid leads found in the Excel file.");
          setIsUploading(false);
          return;
        }

        setUploadProgress({ uploaded: 0, total: totalRecords });
        
        const chunkSize = 500;
        let successCount = 0;

        for (let i = 0; i < totalRecords; i += chunkSize) {
          const chunk = leadsPayload.slice(i, i + chunkSize);
          const res = await fetch("/api/leads/bulk", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              leads: chunk,
              dmsId: user?.id,
              autoAssign: true 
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

        toast.success(`✅ Successfully uploaded ${successCount} leads! Duplicates were skipped.`);
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';

      } catch (err: any) {
        console.error(err);
        toast.error("Error reading Excel file: " + err.message);
      } finally {
        setIsUploading(false);
        setUploadProgress({ uploaded: 0, total: 0 });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-50/50">
      <div className="p-4 md:p-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bulk Excel Upload</h1>
        <p className="text-sm text-slate-500 mt-1">
          Upload large dumps of leads or clients. The system will automatically map the columns, detect duplicates, and assign them to coordinators based on auto-assignment rules.
        </p>
      </div>
      
      <div className="flex-1 p-4 md:p-6 pt-0 overflow-y-auto">
        <div className="max-w-3xl mx-auto mt-8">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-8 md:p-12">
              
              <div 
                className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center relative transition-all duration-200 ${file ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
              >
                <input 
                  type="file" 
                  accept=".xlsx, .csv" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  onChange={handleFileChange}
                  disabled={isUploading}
                  ref={fileInputRef}
                />
                
                {file ? (
                  <>
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                      <CheckCircle2 size={32} />
                    </div>
                    <p className="text-lg font-bold text-slate-800 text-center mb-1">
                      {file.name}
                    </p>
                    <p className="text-sm text-slate-500 text-center mb-6">
                      {(file.size / 1024 / 1024).toFixed(2)} MB • Ready to process
                    </p>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-sm text-red-500 font-medium hover:underline z-20 relative"
                      disabled={isUploading}
                    >
                      Remove file
                    </button>
                  </>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-6">
                      <FileSpreadsheet size={40} />
                    </div>
                    <p className="text-xl font-bold text-slate-700 text-center mb-2">
                      Click or drag Excel file here
                    </p>
                    <p className="text-sm text-slate-500 text-center max-w-sm">
                      Supports .xlsx and .csv formats. The system will automatically detect Company Name, Email, Phone, and other relevant columns.
                    </p>
                  </>
                )}
              </div>
              
              <div className="mt-8 flex flex-col items-center">
                {isUploading && uploadProgress.total > 0 && (
                  <div className="w-full mb-6">
                    <div className="flex justify-between text-sm font-medium mb-2">
                      <span className="text-slate-600">Processing records...</span>
                      <span className="text-blue-600">{uploadProgress.uploaded} / {uploadProgress.total}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div 
                        className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" 
                        style={{ width: `${(uploadProgress.uploaded / uploadProgress.total) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleUpload}
                  disabled={!file || isUploading}
                  className="w-full md:w-auto px-8 py-3.5 bg-[#03045E] hover:bg-[#172554] text-white rounded-xl font-bold flex items-center justify-center gap-3 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed z-20 relative"
                >
                  {isUploading ? (
                    <>
                      <Loader2 size={20} className="animate-spin" />
                      Uploading & Assigning...
                    </>
                  ) : (
                    <>
                      <Upload size={20} />
                      Start Bulk Upload
                    </>
                  )}
                </button>
              </div>
              
            </div>
            
            <div className="bg-blue-50/50 p-6 md:p-8 border-t border-slate-100">
              <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                <span className="w-6 h-6 rounded bg-blue-100 text-blue-700 flex items-center justify-center text-xs">i</span>
                How Auto Assignment works
              </h3>
              <ul className="space-y-2 text-sm text-slate-600 ml-8 list-disc">
                <li>The system splits your Excel sheet into chunks for processing.</li>
                <li>It skips any rows that contain duplicate phone numbers or emails already in the CRM.</li>
                <li>Valid leads are instantly assigned in a round-robin format to available Coordinators.</li>
                <li>Your Coordinators will receive these leads instantly in their "Assigned Leads" page.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
