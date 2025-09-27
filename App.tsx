import React, { useState, useEffect, useMemo } from 'react';
import { useVoiceAssistant } from './hooks/useVoiceAssistant';
import { MicButton } from './components/MicButton';
import { PermissionModal } from './components/PermissionModal';
import { LoginScreen } from './components/LoginScreen';
import { SettingsPanel } from './components/SettingsPanel';
import { TaskStatusIndicator } from './components/TaskStatusIndicator';
import { DownloadPanel } from './components/DownloadPanel';
import { PermissionStatus } from './types';

const DownloadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

const MeetingIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
);

const SettingsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);


function App() {
  const {
    permissionStatus,
    assistantStatus,
    showLoginScreen,
    isActivated,
    downloadableFiles,
    tasks,
    isMeetingMode,
    voices,
    selectedVoice,
    recognitionLang,
    isGoogleSignedIn,
    requestPermission,
    handleSignIn,
    cancelSignIn,
    activateAssistant,
    removeDownloadableFile,
    handleMicButtonClick,
    toggleMeetingMode,
    handleVoiceChange,
    handleRecognitionLangChange,
    handleSignOut,
    handleResetConversation,
  } = useVoiceAssistant();

  const [showSettings, setShowSettings] = useState(false);
  const [showDownloads, setShowDownloads] = useState(false);

  const activeTasks = useMemo(() => tasks.filter(t => t.status === 'in-progress'), [tasks]);

  const renderContent = () => {
    if (permissionStatus !== PermissionStatus.GRANTED) {
      return (
        <div className="flex items-center justify-center h-full">
          <PermissionModal status={permissionStatus} onRequest={requestPermission} />
        </div>
      );
    }
    
    if (showLoginScreen) {
        return (
            <div className="flex items-center justify-center h-full">
                <LoginScreen onSignIn={handleSignIn} onClose={cancelSignIn} />
            </div>
        );
    }

    if (!isActivated) {
      return (
        <div className="flex flex-col h-full items-center justify-center text-center p-4">
          <button
            onClick={activateAssistant}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-lg transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 text-2xl animate-pulse"
          >
            Activate Friday
          </button>
          <p className="text-slate-400 mt-4">Click to start the assistant</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full items-center justify-center text-center p-4">
        <MicButton status={assistantStatus} onClick={handleMicButtonClick} isMeetingMode={isMeetingMode} />
      </div>
    );
  };
  
  const downloadButtonClasses = [
    'relative',
    'bg-slate-700',
    'text-white',
    'rounded-full',
    'p-3',
    'shadow-lg',
    'transition-all',
    'duration-300',
    'hover:bg-slate-600',
    'cursor-pointer'
  ].join(' ');

  const meetingButtonClasses = [
    'rounded-full',
    'p-3',
    'shadow-lg',
    'transition-all',
    'duration-300',
    'text-white',
    isMeetingMode ? 'bg-red-600 animate-pulse' : 'bg-slate-700 hover:bg-slate-600'
  ].join(' ');

  return (
    <main className="bg-black text-slate-100 h-screen w-screen overflow-hidden font-sans">
        <style>{`
            @keyframes pulse-listening {
                0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7); }
                50% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(59, 130, 246, 0); }
            }
            @keyframes glow-thinking {
                0%, 100% { box-shadow: 0 0 10px rgba(59, 130, 246, 0.2); }
                50% { box-shadow: 0 0 20px rgba(59, 130, 246, 0.5); }
            }
            @keyframes pulse-speaking {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.03); }
            }
            @keyframes breathe {
                0%, 100% { transform: scale(1); box-shadow: 0 0 4px rgba(59, 130, 246, 0.3); }
                50% { transform: scale(1.02); box-shadow: 0 0 12px rgba(59, 130, 246, 0.5); }
            }
        `}</style>
        <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
            <TaskStatusIndicator activeTaskCount={activeTasks.length} />
            <button 
                onClick={() => setShowDownloads(true)}
                className={downloadButtonClasses}
                aria-label="Open downloads queue"
            >
                <DownloadIcon />
                {downloadableFiles.length > 0 && (
                   <span className="absolute top-0 right-0 block h-3 w-3 rounded-full bg-red-500 ring-2 ring-black"></span>
                )}
            </button>
            <button
                onClick={toggleMeetingMode}
                disabled={!isActivated}
                className={meetingButtonClasses}
                aria-label={isMeetingMode ? "End meeting mode" : "Start meeting mode"}
            >
                <MeetingIcon />
            </button>
        </div>

        <div className="absolute top-4 right-4 z-30">
            <button
                onClick={() => setShowSettings(prev => !prev)}
                className="bg-slate-700 text-white rounded-full p-3 shadow-lg transition-all duration-300 hover:bg-slate-600"
                aria-label="Toggle settings"
            >
                <SettingsIcon />
            </button>
            {showSettings && (
                 <SettingsPanel
                    voices={voices}
                    selectedVoice={selectedVoice}
                    onVoiceChange={handleVoiceChange}
                    recognitionLang={recognitionLang}
                    onRecognitionLangChange={handleRecognitionLangChange}
                    isGoogleSignedIn={isGoogleSignedIn}
                    onSignIn={handleSignIn}
                    onSignOut={handleSignOut}
                    onReset={handleResetConversation}
                 />
            )}
        </div>
        
        {showDownloads && (
            <DownloadPanel
                files={downloadableFiles}
                onDelete={removeDownloadableFile}
                onClose={() => setShowDownloads(false)}
            />
        )}

        {renderContent()}
    </main>
  );
}

export default App;
