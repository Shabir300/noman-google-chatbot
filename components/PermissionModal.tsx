
import React from 'react';
import { PermissionStatus } from '../types';

interface PermissionModalProps {
  status: PermissionStatus;
  onRequest: () => void;
}

export const PermissionModal: React.FC<PermissionModalProps> = ({ status, onRequest }) => {
  return (
    <div className="bg-slate-800 rounded-lg shadow-xl p-8 max-w-md w-full text-center border border-slate-700">
      <div className="mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-slate-100 mb-4">Microphone Access Needed</h2>
      <p className="text-slate-400 mb-6">
        This application is a voice assistant and needs access to your microphone to hear your commands.
        Your audio is processed for transcription and is not stored.
      </p>
      {status === PermissionStatus.DENIED ? (
        <div className="bg-red-900/50 text-red-300 p-4 rounded-md">
          <p>You have blocked microphone access. Please enable it in your browser settings to continue.</p>
        </div>
      ) : (
        <button
          onClick={onRequest}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg w-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
        >
          Enable Microphone
        </button>
      )}
    </div>
  );
};
