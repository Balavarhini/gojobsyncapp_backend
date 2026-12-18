'use client';

import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function SalesDashboardRedirect() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      if (user.designation === 'BD Head') {
        router.replace('/crm/sales/business-dashboard');
      } else {
        router.replace('/crm/sales/lead-management');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex h-[calc(100vh-64px)] items-center justify-center">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}
