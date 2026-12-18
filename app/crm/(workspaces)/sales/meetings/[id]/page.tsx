"use client";

import React, { useState } from 'react';
import { JitsiMeeting } from '@jitsi/react-sdk';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

export default function MeetingRoomPage() {
  const params = useParams();
  const router = useRouter();
  const meetingId = params.id as string;
  const [isJoined, setIsJoined] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // You can customize the user info here. 
  // Ideally, fetch this from your auth state/context
  const userInfo = {
    displayName: 'CRM User',
    email: 'user@gojobsync.com'
  };

  const handleReadyToClose = () => {
    router.push('/crm/sales/meetings');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden bg-slate-900 text-white">
      {/* Header bar */}
      <div className="h-14 bg-slate-800 border-b border-slate-700 flex items-center px-4 justify-between shrink-0">
        <button 
          onClick={handleReadyToClose}
          className="flex items-center text-sm font-medium text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft size={16} className="mr-2" />
          Leave & Return to CRM
        </button>
        <div className="text-sm font-medium bg-slate-700 px-3 py-1 rounded-md">
          Room: {meetingId}
        </div>
      </div>

      {/* Video Container */}
      <div className="flex-1 relative bg-black">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 bg-slate-900 z-10">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-500" />
            <p>Initializing secure video channel...</p>
          </div>
        )}
        
        <JitsiMeeting
          domain="meet.jit.si"
          roomName={meetingId}
          configOverwrite={{
            startWithAudioMuted: true,
            disableModeratorIndicator: true,
            startScreenSharing: true,
            enableEmailInStats: false
          }}
          interfaceConfigOverwrite={{
            DISABLE_JOIN_LEAVE_NOTIFICATIONS: true
          }}
          userInfo={userInfo}
          onApiReady={(externalApi) => {
            // Once the API is ready, remove loading state
            setIsLoading(false);
            
            // Listen for user leaving the call
            externalApi.addListener('videoConferenceLeft', handleReadyToClose);
          }}
          getIFrameRef={(iframeRef) => {
            iframeRef.style.height = '100%';
            iframeRef.style.width = '100%';
          }}
        />
      </div>
    </div>
  );
}
