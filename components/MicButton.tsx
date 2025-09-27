import React from 'react';
import { AssistantStatus } from '../types';

interface MicButtonProps {
  status: AssistantStatus;
  onClick: () => void;
  isMeetingMode: boolean;
}

const MicIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
);

const ThinkingIcon = () => (
    <div className="animate-[spin_1.5s_linear_infinite] rounded-full h-10 w-10 border-b-2 border-slate-100"></div>
);

const ListeningIcon = () => (
    <div className="relative h-10 w-10 text-white">
        <div className="absolute inset-0 bg-blue-400 rounded-full animate-ping opacity-75"></div>
        <div className="relative flex items-center justify-center h-full w-full">
            <MicIcon />
        </div>
    </div>
);

const Waveform = () => (
    <div className="flex items-center justify-center gap-1 h-10">
        <style>{`
            .waveform-bar {
                width: 5px;
                height: 100%;
                background-color: white;
                border-radius: 5px;
                animation: waveform 1.2s ease-in-out infinite;
            }
            @keyframes waveform {
                0%, 100% { transform: scaleY(0.2); }
                50% { transform: scaleY(1); }
            }
        `}</style>
        <div className="waveform-bar" style={{ animationDelay: '0s' }}></div>
        <div className="waveform-bar" style={{ animationDelay: '0.2s' }}></div>
        <div className="waveform-bar" style={{ animationDelay: '0.4s' }}></div>
        <div className="waveform-bar" style={{ animationDelay: '0.6s' }}></div>
        <div className="waveform-bar" style={{ animationDelay: '0.8s' }}></div>
    </div>
);

const RecordingIcon = () => (
     <div className="relative h-10 w-10 text-white flex items-center justify-center">
        <div className="absolute inset-0 bg-red-500 rounded-full opacity-75"></div>
        <div className="relative h-4 w-4 bg-red-500 rounded-full"></div>
    </div>
);

export const MicButton: React.FC<MicButtonProps> = ({ status, onClick, isMeetingMode }) => {
  const getButtonContent = () => {
    if (isMeetingMode) {
        return <RecordingIcon />;
    }
    switch (status) {
      case AssistantStatus.IDLE:
        return <MicIcon />;
      case AssistantStatus.LISTENING:
        return <ListeningIcon />;
      case AssistantStatus.THINKING:
        return <ThinkingIcon />;
      case AssistantStatus.SPEAKING:
        return <Waveform />;
      default: // SLEEPING
        return <MicIcon />;
    }
  };

  const isClickable = status === AssistantStatus.SLEEPING && !isMeetingMode;

  const getButtonClass = () => {
    if (isMeetingMode) {
        return 'bg-red-800 shadow-red-500/50 animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite]';
    }
    switch (status) {
      case AssistantStatus.IDLE:
        return 'bg-blue-600 animate-[breathe_3s_ease-in-out_infinite]';
      case AssistantStatus.LISTENING:
        return 'bg-blue-600 animate-[pulse-listening_1.5s_ease-in-out_infinite]';
      case AssistantStatus.THINKING:
        return 'bg-blue-600 shadow-blue-500/50 animate-[glow-thinking_2.5s_ease-in-out_infinite]';
      case AssistantStatus.SPEAKING:
        return 'bg-blue-600 shadow-blue-500/50 animate-[pulse-speaking_1.2s_ease-in-out_infinite]';
      default: // SLEEPING
        return 'bg-slate-700 animate-[pulse_4s_ease-in-out_infinite]';
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={!isClickable}
      className={`relative w-28 h-28 rounded-full flex items-center justify-center text-white transition-all duration-300 shadow-lg ${getButtonClass()} ${isClickable ? 'cursor-pointer hover:brightness-125' : 'cursor-default'}`}
      aria-label={`Assistant status: ${isMeetingMode ? 'Recording Meeting' : status}. ${isClickable ? 'Click to deactivate.' : ''}`}
    >
      {getButtonContent()}
    </button>
  );
};
