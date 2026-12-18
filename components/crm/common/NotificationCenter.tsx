'use client';

import React, { useState } from 'react';
import { useNotifications, NotificationItem } from '@/context/NotificationContext';
import { 
  Bell, 
  Check, 
  CheckCheck, 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  XCircle, 
  Trash2, 
  ExternalLink,
  Laptop,
  Smartphone,
  Filter,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function NotificationCenter() {
  const { 
    notifications, 
    unreadCount, 
    loading, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification,
    clearAll,
    refreshNotifications,
    desktopPermission,
    requestDesktopPermission
  } = useNotifications();

  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshNotifications();
    setRefreshing(false);
    toast.success('Notifications refreshed');
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      await markAsRead(notif.id);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteNotification(id);
    toast.success('Notification removed');
  };

  const handleEnableDesktop = async () => {
    if (desktopPermission === 'denied') {
      toast.error('Notifications are blocked by your browser settings. Click the 🔒 icon in the URL bar to allow.');
      return;
    }
    const granted = await requestDesktopPermission();
    if (granted) {
      toast.success('Live Desktop notifications enabled!');
    } else {
      toast.error('Notifications permission denied. Please allow notifications in site settings.');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="text-emerald-500 shrink-0" size={20} />;
      case 'warning':
        return <AlertCircle className="text-amber-500 shrink-0" size={20} />;
      case 'error':
        return <XCircle className="text-rose-500 shrink-0" size={20} />;
      default:
        return <Info className="text-blue-500 shrink-0" size={20} />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();

    if (date.toDateString() === today.toDateString()) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }

    return `${date.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: 'numeric' })} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'read') return n.isRead;
    return true;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-72 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-8 shadow-sm">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mb-3" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Loading notifications...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Live Desktop Push Notifications Permission Banner */}
      {desktopPermission === 'denied' ? (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5 sm:mt-0">
              <ShieldAlert size={18} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Browser Desktop Notifications Blocked
                </h4>
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded-full border border-amber-300/60 dark:border-amber-800">
                  Permission Blocked
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                To receive OS desktop system alerts: Click the <strong>padlock / tune icon 🔒</strong> next to the URL in your browser address bar ➔ Set <strong>Notifications to "Allow"</strong> ➔ Refresh the page.
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1 flex items-center gap-1">
                <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                <span>In-app floating side popup alerts are fully active and working normally on your screen!</span>
              </p>
            </div>
          </div>
        </div>
      ) : desktopPermission !== 'granted' ? (
        <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-sky-50 dark:from-slate-900 dark:via-blue-950/40 dark:to-slate-900 border border-blue-200 dark:border-blue-900/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Laptop size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Enable Native Windows/Mac Desktop Alerts
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Receive instant OS system tray notifications when you are in other tabs or apps.
              </p>
            </div>
          </div>
          <button
            onClick={handleEnableDesktop}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Allow Desktop Alerts 🔔
          </button>
        </div>
      ) : (
        <div className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
            <span>Live Desktop System Notifications are Active</span>
          </div>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium bg-white dark:bg-slate-900 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            Enabled
          </span>
        </div>
      )}

      {/* Main Notification Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col min-h-[620px]">
        {/* Top Header */}
        <div className="p-4 md:p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-900/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-slate-800 border border-blue-100 dark:border-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Bell size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-base md:text-lg text-slate-900 dark:text-slate-100">
                  Your Notifications
                </h2>
                {unreadCount > 0 ? (
                  <span className="bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 border border-rose-200 px-2.5 py-0.5 rounded-full text-xs font-extrabold animate-pulse">
                    {unreadCount} Unread
                  </span>
                ) : (
                  <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} /> Caught Up
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Opening each message automatically marks it as read and reduces the badge counter.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors border border-gray-200 dark:border-slate-700 text-xs font-semibold px-2.5 flex items-center gap-1.5"
              title="Refresh"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-blue-600' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 border border-blue-200 dark:border-blue-800"
              >
                <CheckCheck size={14} /> Mark all as read
              </button>
            )}

            {notifications.length > 0 && (
              <button
                onClick={clearAll}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 py-1.5 rounded-xl transition-colors border border-gray-200 dark:border-slate-700"
                title="Clear all notifications"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="px-4 md:px-5 py-2.5 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1.5">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-xs font-bold rounded-xl transition-all ${
              filter === 'all'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3 py-1 text-xs font-bold rounded-xl transition-all flex items-center gap-1 ${
              filter === 'unread'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${filter === 'unread' ? 'bg-white text-blue-700' : 'bg-rose-500 text-white'}`}>
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-3 py-1 text-xs font-bold rounded-xl transition-all ${
              filter === 'read'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Read ({notifications.length - unreadCount})
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-0">
          {filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-300 dark:text-slate-600 mb-3">
                <Bell size={32} />
              </div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                {filter === 'unread' ? 'No unread notifications' : 'No notifications found'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                {filter === 'unread'
                  ? 'All your alerts have been read. When new tasks or announcements arrive, they will appear here.'
                  : "You're all caught up! New alerts will show up live with desktop notifications."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {filteredNotifications.map((notif) => (
                <li
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-4 md:p-5 transition-all flex items-start gap-4 cursor-pointer group ${
                    notif.isRead
                      ? 'bg-white dark:bg-slate-900 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 opacity-85 hover:opacity-100'
                      : 'bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-50/80 dark:hover:bg-blue-950/30'
                  }`}
                >
                  {/* Status icon */}
                  <div className="shrink-0 mt-0.5">{getIcon(notif.type)}</div>

                  {/* Body Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-2">
                        <h4
                          className={`text-sm ${
                            notif.isRead
                              ? 'font-semibold text-slate-800 dark:text-slate-200'
                              : 'font-extrabold text-slate-900 dark:text-slate-50'
                          }`}
                        >
                          {notif.title}
                        </h4>
                        {!notif.isRead && (
                          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-medium whitespace-nowrap">
                        {formatDate(notif.createdAt)}
                      </span>
                    </div>

                    <p
                      className={`text-xs md:text-sm leading-relaxed ${
                        notif.isRead
                          ? 'text-slate-500 dark:text-slate-400'
                          : 'text-slate-700 dark:text-slate-200 font-medium'
                      }`}
                    >
                      {notif.message}
                    </p>

                    {/* Action buttons row */}
                    <div className="flex flex-wrap items-center gap-3 mt-2.5 pt-1">
                      {notif.link && (
                        <Link
                          href={notif.link}
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notif.id);
                          }}
                          className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          <span>View Details</span>
                          <ExternalLink size={12} />
                        </Link>
                      )}

                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notif.id);
                          }}
                          className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center gap-1"
                        >
                          <Check size={12} /> Mark as read
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, notif.id)}
                        className="text-xs font-semibold text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-auto"
                        title="Delete this notification"
                      >
                        <Trash2 size={13} />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
