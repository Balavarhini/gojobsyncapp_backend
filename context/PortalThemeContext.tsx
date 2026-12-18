'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useTheme } from 'next-themes';
import { AppTheme, applyGlobalTheme } from '@/lib/theme';

interface PortalThemeContextType {
  theme: AppTheme;
  toggleTheme: () => void;
  isDark: boolean;
}

const PortalThemeContext = createContext<PortalThemeContextType | undefined>(undefined);

export function PortalThemeProvider({ children }: { children: ReactNode }) {
  const { setTheme: setNextTheme } = useTheme();

  useEffect(() => {
    applyGlobalTheme('light');
    try { setNextTheme('light'); } catch {}
  }, [setNextTheme]);

  const toggleTheme = () => {
    applyGlobalTheme('light');
    try { setNextTheme('light'); } catch {}
  };

  return (
    <PortalThemeContext.Provider value={{ theme: 'light', toggleTheme, isDark: false }}>
      {children}
    </PortalThemeContext.Provider>
  );
}

export function usePortalTheme() {
  const context = useContext(PortalThemeContext);
  if (context === undefined) {
    return {
      theme: 'light' as AppTheme,
      toggleTheme: () => applyGlobalTheme('light'),
      isDark: false,
    };
  }
  return context;
}
