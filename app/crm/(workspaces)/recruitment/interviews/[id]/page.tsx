"use client";

import React, { useState, useEffect } from 'react';
import { JitsiMeeting } from '@jitsi/react-sdk';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';

export default function InterviewMeetingRoomPage() {
  const params = useParams();
  const router = useRouter();
  const interviewId = params.id as string;
  const [isLoading, setIsLoading] = useState(true);

  // Prefixing to ensure it matches the unique ID sent in the email
  const roomName = `GoJobSync-Interview-${interviewId}`;

  const userInfo = {
    displayName: 'HR Interviewer',
    email: 'hr@gojobsync.com'
  };

  const handleReadyToClose = () => {
    // Redirect back to interview management dashboard
    router.back();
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
          Interview Room: {roomName}
        </div>
      </div>

      {/* Video Container */}
      <div className="flex-1 relative bg-black">
        {isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 bg-slate-900 z-10">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-500" />
            <p>Initializing secure interview channel...</p>
          </div>
        )}
        
        <JitsiMeeting
          domain="meet.jit.si"
          roomName={roomName}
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
            setIsLoading(false);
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
