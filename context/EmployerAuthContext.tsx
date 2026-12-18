'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Employer {
  id: string;
  companyName: string;
  email: string;
  industry: string;
  contactPerson: string;
  contactPhone: string;
  address: string;
  about: string;
  gstNumber: string;
  logoUrl?: string;
  website?: string;
  isVerified: boolean;
  subscriptions?: any[];
}

interface EmployerAuthContextType {
  employer: Employer | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const EmployerAuthContext = createContext<EmployerAuthContextType | null>(null);

export function EmployerAuthProvider({ children }: { children: ReactNode }) {
  const [employer, setEmployer] = useState<Employer | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMe = async () => {
    try {
      const storedToken = typeof window !== 'undefined' ? localStorage.getItem('employer_token') : null;
      const headers: Record<string, string> = {};
      if (storedToken) {
        headers['Authorization'] = `Bearer ${storedToken}`;
      }
      const res = await fetch('/api/employer/me', {
        credentials: 'include',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setEmployer(data.employer);
      } else {
        setEmployer(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('employer_token');
        }
      }
    } catch {
      setEmployer(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/employer/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { success: false, error: data.error };
      if (data.token && typeof window !== 'undefined') {
        localStorage.setItem('employer_token', data.token);
      }
      setEmployer(data.employer);
      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const logout = async () => {
    if (!window.confirm('Are you sure you want to log out?')) return;
    try {
      await fetch('/api/employer/me', { method: 'DELETE', credentials: 'include' });
    } catch (e) {
      console.error(e);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('employer_token');
    }
    setEmployer(null);
    window.location.href = '/employer/login';
  };

  const refresh = async () => {
    await fetchMe();
  };

  return (
    <EmployerAuthContext.Provider value={{ employer, isLoading, login, logout, refresh }}>
      {children}
    </EmployerAuthContext.Provider>
  );
}

export function useEmployerAuth() {
  const ctx = useContext(EmployerAuthContext);
  if (!ctx) throw new Error('useEmployerAuth must be used within EmployerAuthProvider');
  return ctx;
}
