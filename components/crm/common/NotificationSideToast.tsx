'use client';

import React from 'react';
import { useNotifications } from '@/context/NotificationContext';
import { Bell, X, ExternalLink, AlertCircle, CheckCircle2, XCircle, Info } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function NotificationSideToast() {
  const { activeToast, dismissToast, markAsRead } = useNotifications();
  const router = useRouter();

  if (!activeToast) return null;

  const handleOpen = () => {
    markAsRead(activeToast.id);
    dismissToast();
    if (activeToast.link) {
      router.push(activeToast.link);
    } else {
      router.push('/crm/common/notifications');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-rose-500 shrink-0" />;
      default:
        return <Bell className="w-5 h-5 text-blue-500 shrink-0" />;
    }
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-5 right-5 z-50 w-full max-w-sm sm:max-w-md animate-in slide-in-from-right-8 fade-in-50 duration-300"
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border-2 border-blue-500/30 dark:border-blue-400/30 shadow-2xl p-4 text-slate-900 dark:text-slate-100 ring-1 ring-black/5 dark:ring-white/10">
        {/* Header bar */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
            <span>GoJobSync Live Alert</span>
            <span className="text-slate-400 font-normal">• Just now</span>
          </div>
          <button
            onClick={dismissToast}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>

        {/* Notification body */}
        <div className="flex items-start gap-3 mt-3">
          <div className="mt-0.5">{getIcon(activeToast.type)}</div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
              {activeToast.title}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
              {activeToast.message}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-end gap-2 mt-3 pt-2">
          <button
            onClick={dismissToast}
            className="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Dismiss
          </button>
          <button
            onClick={handleOpen}
            className="px-3.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
          >
            <span>View Details</span>
            <ExternalLink size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
