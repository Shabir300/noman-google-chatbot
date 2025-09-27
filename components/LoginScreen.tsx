import React from 'react';

interface LoginScreenProps {
    onSignIn: () => void;
    onClose: () => void;
}

const GoogleIcon = () => (
    <svg className="w-5 h-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
        <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 23.4 172.9 61.9l-76.4 76.4c-24.1-23.4-55.2-39.6-96.5-39.6-69.9 0-126.5 56.5-126.5 126.5s56.6 126.5 126.5 126.5c76.1 0 114.2-50.8 118.8-76.4H248V261.8h239.2z"/>
    </svg>
)

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSignIn, onClose }) => {
    return (
        <div className="relative bg-slate-800 rounded-lg shadow-xl p-8 max-w-md w-full text-center border border-slate-700 flex flex-col items-center animate-[fade-in_0.3s_ease-out]">
             <style>{`
                @keyframes fade-in {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
            `}</style>
            <div className="mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-100 mb-4">Connect Your Calendar</h2>
            <p className="text-slate-400 mb-6">
                To schedule and manage events, the assistant needs permission to access your Google Calendar.
            </p>
            <button
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-3 bg-white hover:bg-gray-200 text-gray-800 font-bold py-3 px-6 rounded-lg w-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
            >
                <GoogleIcon />
                Sign in with Google
            </button>
            <button
                onClick={onClose}
                className="text-slate-400 hover:text-slate-200 mt-4 text-sm font-semibold transition-colors"
            >
                Maybe later
            </button>
        </div>
    );
};