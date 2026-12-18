'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  link: string | null;
  createdAt: string;
}

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  activeToast: NotificationItem | null;
  desktopPermission: NotificationPermission | 'default';
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  dismissToast: () => void;
  requestDesktopPermission: () => Promise<boolean>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Synthesize a pleasant 2-tone notification sound via Web Audio API (no external asset required)
function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    // First tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    gain1.gain.setValueAtTime(0.12, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.3);

    // Second tone (higher harmony)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, ctx.currentTime + 0.12); // A5
    gain2.gain.setValueAtTime(0.15, ctx.currentTime + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.12);
    osc2.stop(ctx.currentTime + 0.5);
  } catch {
    // Audio context may be restricted by browser autoplay policy
  }
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null);
  const [desktopPermission, setDesktopPermission] = useState<NotificationPermission | 'default'>('default');

  const knownIdsRef = useRef<Set<string>>(new Set());
  const isInitialMount = useRef(true);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isFetchingRef = useRef(false);

  // Check desktop notification permission on mount and watch for changes
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setDesktopPermission(Notification.permission);

      if ('permissions' in navigator) {
        try {
          (navigator as any).permissions
            .query({ name: 'notifications' })
            .then((status: any) => {
              status.onchange = () => {
                setDesktopPermission(Notification.permission);
              };
            })
            .catch(() => {});
        } catch {
          // Unsupported in older browsers
        }
      }
    }
  }, []);

  const requestDesktopPermission = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    try {
      const perm = await Notification.requestPermission();
      setDesktopPermission(perm);
      return perm === 'granted';
    } catch {
      return false;
    }
  }, []);

  const triggerDesktopNotification = useCallback((notif: NotificationItem) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        const desktopNotif = new Notification(notif.title, {
          body: notif.message,
          icon: '/favicon.ico',
          tag: notif.id,
        });

        desktopNotif.onclick = () => {
          window.focus();
          if (notif.link) {
            window.location.href = notif.link;
          } else {
            window.location.href = '/crm/common/notifications';
          }
          desktopNotif.close();
        };
      } catch (err) {
        console.warn('Native desktop notification error:', err);
      }
    }
  }, []);

  const showSideToast = useCallback((notif: NotificationItem) => {
    setActiveToast(notif);
    playNotificationChime();

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setActiveToast(null);
    }, 7000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setActiveToast(null);
  }, []);

  // Fetch notifications from backend
  const fetchNotifications = useCallback(async (isPolling = false) => {
    if (!user?.id) return;
    // Skip polling if tab is hidden or already fetching
    if (isPolling && typeof document !== 'undefined' && document.hidden) return;
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    try {
      const res = await fetch(`/api/user/notifications?userId=${user.id}`);
      if (res.ok) {
        const data: NotificationItem[] = await res.json();
        if (Array.isArray(data)) {
          setNotifications(data);

          // Detect newly arrived notifications during active session
          if (!isInitialMount.current && isPolling) {
            const newItems = data.filter(
              (n) => !n.isRead && !knownIdsRef.current.has(n.id)
            );

            if (newItems.length > 0) {
              const latest = newItems[0];
              showSideToast(latest);
              triggerDesktopNotification(latest);
            }
          }

          // Update known IDs
          data.forEach((n) => knownIdsRef.current.add(n.id));
          isInitialMount.current = false;
        }
      }
    } catch {
      // Silently retain current notifications during transient network lag
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
    }
  }, [user?.id, showSideToast, triggerDesktopNotification]);

  // Initial load
  useEffect(() => {
    if (user?.id) {
      isInitialMount.current = true;
      knownIdsRef.current.clear();
      fetchNotifications(false);
    } else {
      setNotifications([]);
      setLoading(false);
    }
  }, [user?.id, fetchNotifications]);

  // Real-time background polling every 15 seconds (with visibility change handler)
  useEffect(() => {
    if (!user?.id) return;
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 15000);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchNotifications(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user?.id, fetchNotifications]);

  // Mark single notification as read
  const markAsRead = useCallback(async (id: string) => {
    // Optimistic UI update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );

    try {
      await fetch('/api/user/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id }),
      });
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!user?.id) return;
    // Optimistic UI update
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

    try {
      await fetch('/api/user/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, markAllRead: true }),
      });
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  }, [user?.id]);

  // Delete single notification
  const deleteNotification = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try {
      await fetch(`/api/user/notifications?id=${id}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  }, []);

  // Clear all notifications
  const clearAll = useCallback(async () => {
    if (!user?.id) return;
    setNotifications([]);
    try {
      await fetch(`/api/user/notifications?userId=${user.id}&clearAll=true`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('Failed to clear notifications:', err);
    }
  }, [user?.id]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        activeToast,
        desktopPermission,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        dismissToast,
        requestDesktopPermission,
        refreshNotifications: () => fetchNotifications(false),
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    return {
      notifications: [] as NotificationItem[],
      unreadCount: 0,
      loading: false,
      activeToast: null,
      desktopPermission: 'default' as const,
      markAsRead: async () => {},
      markAllAsRead: async () => {},
      deleteNotification: async () => {},
      clearAll: async () => {},
      dismissToast: () => {},
      requestDesktopPermission: async () => false,
      refreshNotifications: async () => {},
    };
  }
  return context;
}
