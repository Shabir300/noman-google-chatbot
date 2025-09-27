
import React from 'react';
// FIX: Add ConversationTurn to import from types.ts
import { ConversationTurn } from '../types';

interface ConversationViewProps {
  conversation: ConversationTurn[];
  lastAssistantMessage?: string;
  onReplay: () => void;
}

const PlayIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
    </svg>
)

export const ConversationView: React.FC<ConversationViewProps> = ({ conversation, lastAssistantMessage, onReplay }) => {

  const hasMessages = conversation.length > 0;

  return (
    <div className="w-full max-w-4xl mx-auto h-full flex flex-col-reverse">
      { !hasMessages && (
        <div className="flex flex-col items-center justify-center h-full text-slate-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-lg">Conversation will appear here</p>
          <p className="text-sm">Click the microphone to start</p>
        </div>
      )}
      <div className="space-y-4 overflow-y-auto p-4">
        {conversation.map((turn, index) => (
          <div key={index} className={`flex items-end gap-2 ${turn.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
            {turn.speaker === 'assistant' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-white font-bold text-sm">
                AI
              </div>
            )}
            <div className={`max-w-md lg:max-w-lg p-3 rounded-2xl ${turn.speaker === 'user' ? 'bg-blue-600 rounded-br-none text-white' : 'bg-slate-700 rounded-bl-none text-slate-200'}`}>
              <p>{turn.text}</p>
              {turn.speaker === 'assistant' && index === conversation.length -1 && lastAssistantMessage && (
                  <button onClick={onReplay} className="flex items-center gap-1 text-teal-300 hover:text-teal-200 mt-2 text-xs font-semibold">
                      <PlayIcon /> Replay
                  </button>
              )}
            </div>
             {turn.speaker === 'user' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-white font-bold text-sm">
                You
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};