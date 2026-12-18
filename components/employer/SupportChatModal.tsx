'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Send,
  Paperclip,
  Headphones,
  Image as ImageIcon
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'support' | 'user';
  senderName: string;
  text: string;
  timestamp: string;
  attachment?: string;
}

interface SupportChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId?: string;
}

export default function SupportChatModal({
  isOpen,
  onClose,
  ticketId = 'TKT-1081'
}: SupportChatModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      sender: 'support',
      senderName: 'GoJobSync Support',
      text: 'Hello! Welcome to GoJobSync Support. How can our team assist you today with your job search, application, or account?',
      timestamp: 'Just now'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isTyping]);

  if (!isOpen) return null;

  const handleSend = () => {
    if (!inputText.trim() && !attachmentPreview) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      senderName: 'You',
      text: inputText.trim(),
      timestamp: 'Just now',
      attachment: attachmentPreview || undefined
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setAttachmentPreview(null);
    setIsTyping(true);

    // Realistic auto-reply simulation from Support specialist
    setTimeout(() => {
      setIsTyping(false);
      const replyMsg: ChatMessage = {
        id: `sup-${Date.now()}`,
        sender: 'support',
        senderName: 'GoJobSync Support',
        text: 'Thank you for reaching out! A dedicated recruiter support specialist has received your message under ' +
          ticketId +
          ' and is currently reviewing it. You can also call our priority enterprise line directly at +91 90030 96078.',
        timestamp: 'Just now'
      };
      setMessages((prev) => [...prev, replyMsg]);
    }, 1200);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  // Support pasting screenshots (Ctrl+V)
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.onload = (event) => {
              setAttachmentPreview(event.target?.result as string);
            };
            reader.readAsDataURL(blob);
          }
        }
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachmentPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Modal Container */}
      <div
        className="w-full max-w-[440px] bg-white rounded-[26px] shadow-2xl overflow-hidden border border-slate-100 flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* =========================================================================
            HEADER: Brand Indigo (#4F46E5) with Headphones Icon & TKT Badge
            ========================================================================= */}
        <div className="bg-[#4F46E5] px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            {/* Circular Avatar with Headphones & Online Dot */}
            <div className="relative w-11 h-11 bg-white rounded-full flex items-center justify-center shadow-xs shrink-0">
              <Headphones size={22} className="text-[#4F46E5]" strokeWidth={2.2} />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#22c55e] border-2 border-white rounded-full" />
            </div>

            {/* Title & Ticket Subtitle */}
            <div>
              <h3 className="font-extrabold text-[15px] sm:text-base leading-tight tracking-tight text-white">
                GoJobSync Support
              </h3>
              <p className="text-[11px] sm:text-xs text-white/85 font-medium leading-tight mt-0.5">
                Support Desk • {ticketId}
              </p>
            </div>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close Support Chat"
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        {/* =========================================================================
            STATUS STRIP: Pale Indigo with Shield Icon
            ========================================================================= */}
        <div className="bg-[#EEF2FF] border-b border-indigo-100/80 px-4 py-2.5 flex items-center gap-2">
          <ShieldCheck size={16} className="text-[#4F46E5] shrink-0" strokeWidth={2.2} />
          <span className="text-[11px] sm:text-xs font-semibold text-indigo-900 leading-tight">
            Support specialist is available to resolve your queries in real-time.
          </span>
        </div>

        {/* =========================================================================
            CHAT BODY: Messages Area
            ========================================================================= */}
        <div className="p-4 sm:p-5 h-[340px] max-h-[380px] overflow-y-auto bg-white space-y-3.5 flex flex-col">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              {msg.sender === 'support' ? (
                /* Support Bubble */
                <div className="bg-white border border-slate-200/90 rounded-2xl rounded-tl-sm p-4 max-w-[90%] shadow-2xs">
                  <div className="text-[12px] font-extrabold text-[#4F46E5] mb-1.5">
                    {msg.senderName}
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-normal">
                    {msg.text}
                  </p>
                  <div className="text-[10px] text-slate-400 text-right mt-2 font-medium">
                    {msg.timestamp}
                  </div>
                </div>
              ) : (
                /* User Bubble */
                <div className="bg-[#4F46E5] text-white rounded-2xl rounded-tr-sm p-3.5 max-w-[85%] shadow-2xs">
                  {msg.attachment && (
                    <div className="mb-2 rounded-lg overflow-hidden border border-white/20">
                      <img src={msg.attachment} alt="Attachment" className="max-h-36 object-contain" />
                    </div>
                  )}
                  <p className="text-xs sm:text-[13px] leading-relaxed font-medium">
                    {msg.text}
                  </p>
                  <div className="text-[10px] text-white/70 text-right mt-1.5 font-medium">
                    {msg.timestamp}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-center gap-1.5 bg-slate-100 rounded-full px-3 py-1.5 w-fit text-slate-500 text-xs animate-pulse">
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
              <span className="ml-1 text-[11px] font-medium text-slate-500">Specialist is typing...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* =========================================================================
            ATTACHMENT PREVIEW (if user pasted an image)
            ========================================================================= */}
        {attachmentPreview && (
          <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
              <ImageIcon size={14} className="text-[#4F46E5]" />
              <span>Image attached</span>
            </div>
            <button
              type="button"
              onClick={() => setAttachmentPreview(null)}
              className="text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              Remove
            </button>
          </div>
        )}

        {/* =========================================================================
            FOOTER: Input with Paperclip and Indigo Send Button
            ========================================================================= */}
        <div className="p-3 sm:p-3.5 bg-white border-t border-slate-100 flex items-center gap-2.5">
          {/* Paperclip Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            title="Attach file or screenshot"
          >
            <Paperclip size={18} strokeWidth={2.2} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            className="hidden"
          />

          {/* Pill Input Field */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="Type your message or paste screenshot (Ctrl+V)..."
            className="flex-1 bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-slate-200/80 focus:border-[#4F46E5] focus:ring-1 focus:ring-[#4F46E5] rounded-full px-4 py-2.5 text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 outline-none transition-all"
          />

          {/* Indigo Send Button */}
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputText.trim() && !attachmentPreview}
            className={`w-9 h-9 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white flex items-center justify-center shadow-xs transition-all cursor-pointer active:scale-95 shrink-0 ${
              !inputText.trim() && !attachmentPreview ? 'opacity-60 cursor-not-allowed' : ''
            }`}
            aria-label="Send message"
          >
            <Send size={15} strokeWidth={2.2} className="-ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
