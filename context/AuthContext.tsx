'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User, UserRole } from '@/lib/types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; user?: User }>;
  logout: (skipConfirm?: boolean, isAutoCutoff?: boolean) => void;
  updateUser: (data: Partial<User>) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for stored user on mount
    const stored = localStorage.getItem('crm_user');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        // Silently sync session cookie with server to ensure proxy middleware allows navigation
        if (parsed?.id) {
          fetch('/api/auth/me', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: parsed.id }),
          })
            .then(async (res) => {
              if (res.ok) {
                const data = await res.json();
                if (data.user) {
                  setUser((prev) => {
                    const updated = prev ? { ...prev, ...data.user } : data.user;
                    try {
                      localStorage.setItem('crm_user', JSON.stringify(updated));
                    } catch {}
                    return updated;
                  });
                }
              }
            })
            .catch(() => {});
        }
      } catch {
        localStorage.removeItem('crm_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string; user?: User }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const responseData = await res.json();

      if (!res.ok) {
        return { success: false, error: responseData.error || 'Login failed' };
      }

      setUser(responseData);
      localStorage.setItem('crm_user', JSON.stringify(responseData));
      return { success: true, user: responseData };
    } catch (error: any) {
      console.error('Login failed:', error);
      return { success: false, error: error.message || 'Network error' };
    }
  }, []);

  const logout = useCallback(async (skipConfirm: boolean = false, isAutoCutoff: boolean = false) => {
    if (!skipConfirm) {
      let confirmMsg = 'Are you sure you want to log out?';
      if (user?.targetLogoutTime) {
        const targetDate = new Date(user.targetLogoutTime);
        const now = new Date();
        if (now.getTime() < targetDate.getTime()) {
          const diffMins = Math.round((targetDate.getTime() - now.getTime()) / (60 * 1000));
          const diffHours = (diffMins / 60).toFixed(1);
          const targetStr = targetDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
          const targetHoursLabel = (user as any)?.targetWorkHours ? Number((user as any).targetWorkHours).toFixed(1) : '7.0';
          confirmMsg = `⚠️ Early Logout Warning:\n\nYour target logout time to complete ${targetHoursLabel} hours of work is ${targetStr} (approx ${diffHours}h remaining).\n\nLogging out now will record a shortfall in your attendance. Are you sure you want to log out?`;
        }
      }
      if (!window.confirm(confirmMsg)) {
        return;
      }
    }
    if (user) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            isManual: !isAutoCutoff,
            isAutoCutoff: Boolean(isAutoCutoff),
          }),
        });
      } catch (err) {
        console.error('Failed to log out session on server', err);
      }
    }
    setUser(null);
    localStorage.removeItem('crm_user');
  }, [user]);

  const updateUser = useCallback((data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    localStorage.setItem('crm_user', JSON.stringify(updated));
  }, [user]);


  // 1. Idle Inactivity Timeout (Customizable minutes per employee)
  useEffect(() => {
    if (!user) return;
    const roleStr = String(user.role || '').toLowerCase();
    const isPrivileged = ['super_admin', 'founder', 'tech', 'admin', 'it_admin', 'client'].includes(roleStr);
    
    // Privileged accounts or users with autoLogout disabled should never be aggressively auto-logged out
    if (isPrivileged || user.autoLogoutEnabled === false) return;

    const defaultMins = 45;
    const configuredMins = Number(user.autoLogoutMinutes);
    const inactivityMinutes = configuredMins >= 15 ? configuredMins : defaultMins;
    const inactivityMs = inactivityMinutes * 60 * 1000;
    let timeoutId: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        console.warn(`Auto-logged out due to ${inactivityMinutes} minutes of inactivity.`);
        logout(true, true);
      }, inactivityMs);
    };

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    const handleActivity = () => resetTimer();

    events.forEach(event => window.addEventListener(event, handleActivity));
    resetTimer();

    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => window.removeEventListener(event, handleActivity));
    };
  }, [user, logout]);

  // 2. Scheduled Shift End Auto-Cutoff (with buffer allowing late arrivals to compensate 7h)
  useEffect(() => {
    if (!user) return;
    const roleStr = String(user.role || '').toLowerCase();
    const isPrivileged = ['super_admin', 'founder', 'tech', 'admin', 'it_admin', 'client'].includes(roleStr);
    
    // Privileged accounts or accounts with autoLogout disabled never have shift cutoff
    if (isPrivileged || user.autoLogoutEnabled === false) return;

    const checkShiftEnd = () => {
      try {
        const now = new Date();
        const targetTime = (user as any).targetLogoutTime;
        if (targetTime) {
          const targetDate = new Date(targetTime);
          // Target logout + 30 min buffer in real absolute milliseconds
          const cutoffMs = targetDate.getTime() + 30 * 60 * 1000;
          if (now.getTime() >= cutoffMs) {
            console.warn(`Shift cutoff reached in IST. Automatic cutoff logout triggered.`);
            logout(true, true);
          }
        }
      } catch (err) {
        console.error('Error checking shift end time:', err);
      }
    };

    // Check periodically every 60 seconds (never synchronously on mount)
    const intervalId = setInterval(checkShiftEnd, 60000);

    return () => clearInterval(intervalId);
  }, [user, logout]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, updateUser, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
