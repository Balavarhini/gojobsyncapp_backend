'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import SprintBoard from '@/components/tech/SprintBoard';

export default function SprintBoardPage() {
  const params = useParams();
  const router = useRouter();
  const sprintId = params.id as string;

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <div className="flex items-center">
        <button 
          onClick={() => router.back()}
          className="mr-3 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Sprint Board</h1>
          <p className="text-sm text-gray-500 mt-1">
            Drag and drop tasks to update their status.
          </p>
        </div>
      </div>
      
      <SprintBoard projectId={sprintId} />
    </div>
  );
}
