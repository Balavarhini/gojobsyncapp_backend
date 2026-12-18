'use client';

import React, { useState } from 'react';
import { FileText, Upload, Trash2, Download, File, Image as ImageIcon, FileArchive, Search } from 'lucide-react';
import toast from 'react-hot-toast';

type Doc = {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadedAt: string;
};

export default function DocumentManager() {
  const [documents, setDocuments] = useState<Doc[]>([
    { id: '1', name: 'Offer_Letter_Signed.pdf', type: 'application/pdf', size: '2.4 MB', uploadedAt: new Date().toISOString() },
    { id: '2', name: 'ID_Proof_Aadhaar.jpg', type: 'image/jpeg', size: '1.1 MB', uploadedAt: new Date(Date.now() - 86400000).toISOString() },
    { id: '3', name: 'Q3_Performance_Review.docx', type: 'application/msword', size: '450 KB', uploadedAt: new Date(Date.now() - 86400000 * 5).toISOString() },
  ]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const getFileIcon = (type: string) => {
    if (type.includes('image')) return <ImageIcon className="text-blue-500" />;
    if (type.includes('pdf')) return <FileText className="text-red-500" />;
    if (type.includes('zip') || type.includes('rar')) return <FileArchive className="text-yellow-500" />;
    return <File className="text-slate-500" />;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    
    // Simulate upload delay
    setTimeout(() => {
      const newDoc: Doc = {
        id: Math.random().toString(36).substring(7),
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
        uploadedAt: new Date().toISOString()
      };
      
      setDocuments([newDoc, ...documents]);
      setIsUploading(false);
      toast.success('Document uploaded successfully');
    }, 1500);
  };

  const deleteDocument = (id: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    setDocuments(prev => prev.filter(d => d.id !== id));
    toast.success('Document deleted');
  };

  const filteredDocs = documents.filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header & Controls */}
      <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          />
        </div>
        
        <label className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap">
          <Upload size={18} />
          {isUploading ? 'Uploading...' : 'Upload File'}
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
        </label>
      </div>

      {/* Document Grid */}
      <div className="p-6">
        {filteredDocs.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <FileText size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-lg font-medium text-slate-700">No documents found</p>
            <p className="text-sm mt-1">Upload a file or try a different search term.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredDocs.map(doc => (
              <div key={doc.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow group bg-slate-50/50">
                <div className="flex justify-between items-start mb-3">
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    {getFileIcon(doc.type)}
                  </div>
                  <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded">
                      <Download size={16} />
                    </button>
                    <button onClick={() => deleteDocument(doc.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                
                <h3 className="font-semibold text-slate-800 text-sm truncate" title={doc.name}>
                  {doc.name}
                </h3>
                
                <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                  <span>{doc.size}</span>
                  <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
