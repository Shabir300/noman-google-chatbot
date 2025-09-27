import React from 'react';
import { isHostedOnForbiddenDomain } from '../services/googleAuthService';

interface SettingsPanelProps {
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  onVoiceChange: (voice: SpeechSynthesisVoice) => void;
  recognitionLang: string;
  onRecognitionLangChange: (lang: string) => void;
  isGoogleSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onReset: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  voices,
  selectedVoice,
  onVoiceChange,
  recognitionLang,
  onRecognitionLangChange,
  isGoogleSignedIn,
  onSignIn,
  onSignOut,
  onReset
}) => {
  return (
    <div className="absolute top-14 right-0 bg-slate-800/80 backdrop-blur-sm p-4 rounded-lg shadow-lg border border-slate-700 w-72 text-sm z-10">
      <h3 className="font-bold text-slate-200 mb-3 text-base">Settings</h3>
      
      {/* Input Language Selection */}
      <div className="mb-4">
        <label htmlFor="lang-select" className="block text-slate-400 mb-1 font-semibold">
          Input Language
        </label>
        <select
          id="lang-select"
          value={recognitionLang}
          onChange={(e) => onRecognitionLangChange(e.target.value)}
          className="w-full bg-slate-700 border border-slate-600 rounded-md p-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="en-US">English (US)</option>
          <option value="ur-PK">Urdu (Pakistan)</option>
        </select>
      </div>
      
      {/* Voice Selection */}
      <div className="mb-4">
        <label htmlFor="voice-select" className="block text-slate-400 mb-1 font-semibold">
          Assistant Voice
        </label>
        <select
          id="voice-select"
          value={selectedVoice?.name || ''}
          onChange={(e) => {
            const voice = voices.find((v) => v.name === e.target.value);
            if (voice) onVoiceChange(voice);
          }}
          className="w-full bg-slate-700 border border-slate-600 rounded-md p-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={voices.length === 0}
        >
          {voices.length > 0 ? voices.map((voice) => (
            <option key={voice.name} value={voice.name}>
              {voice.name} ({voice.lang})
            </option>
          )) : <option>Loading voices...</option>}
        </select>
      </div>

      {/* Google Calendar Integration */}
      <div className="mb-4">
         <h4 className="block text-slate-400 mb-2 font-semibold">
          Google Calendar
        </h4>
        {isHostedOnForbiddenDomain ? (
            <div className="text-center p-2 bg-slate-700/50 rounded-md border border-slate-600">
                <p className="text-slate-400 text-xs font-medium">
                    Calendar sign-in is disabled on this platform due to Google's security policy.
                </p>
            </div>
        ) : isGoogleSignedIn ? (
           <button
             onClick={onSignOut}
             className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition-colors"
           >
             Sign Out
           </button>
        ) : (
           <button
            onClick={onSignIn}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors"
           >
             Sign In
           </button>
        )}
      </div>

      {/* Reset Conversation */}
       <div>
         <h4 className="block text-slate-400 mb-1 font-semibold">
          Conversation
        </h4>
         <button
           onClick={onReset}
           className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-2 px-4 rounded-md transition-colors"
         >
           Reset Conversation
         </button>
       </div>

    </div>
  );
};
