import { useState, useEffect, useCallback, useRef } from 'react';
import { PermissionStatus, AssistantStatus, AssistantAction, Task, DownloadableFile } from '../types';
import * as geminiService from '../services/geminiService';
import * as googleAuthService from '../services/googleAuthService';
import * as googleCalendarService from '../services/googleCalendarService';

// FIX: Add type definitions for the Web Speech API to resolve TypeScript errors.
// These are not included in standard TypeScript libraries.
interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onstart: (() => void) | null;
    onresult: ((event: any) => void) | null;
    onend: (() => void) | null;
    onerror: ((event: any) => void) | null;
    start: () => void;
    stop: () => void;
}

interface SpeechRecognitionStatic {
    new(): SpeechRecognition;
}

declare global {
    interface Window {
        SpeechRecognition: SpeechRecognitionStatic;
        webkitSpeechRecognition: SpeechRecognitionStatic;
    }
    // Add gender property to SpeechSynthesisVoice
    interface SpeechSynthesisVoice {
        gender?: string;
    }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

export const useVoiceAssistant = () => {
    // --- STATE MANAGEMENT ---
    const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>(PermissionStatus.PROMPT);
    const [assistantStatus, setAssistantStatus] = useState<AssistantStatus>(AssistantStatus.SLEEPING);
    const [isActivated, setIsActivated] = useState(false);
    const [isAwake, setIsAwake] = useState(false);
    const [showLoginScreen, setShowLoginScreen] = useState(false);
    const [isGoogleSignedIn, setIsGoogleSignedIn] = useState(false);
    const [isMeetingMode, setIsMeetingMode] = useState(false);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
    const [recognitionLang, setRecognitionLang] = useState('en-US');

    // State for multitasking and downloads
    const [tasks, setTasks] = useState<Task[]>([]);
    const [downloadableFiles, setDownloadableFiles] = useState<DownloadableFile[]>([]);


    // FIX: Use the SpeechRecognition interface for the ref type to fix TypeScript error.
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    const meetingTranscriptRef = useRef<string>('');
    // FIX: Use `number` for the timer ID, as `setTimeout` in browsers returns a number, not a NodeJS.Timeout object.
    const silenceTimerRef = useRef<number | null>(null);
    const isUnmountingRef = useRef(false);
    const shouldBeListeningRef = useRef(true);
    
    // Refs for queued speech synthesis
    const speechQueueRef = useRef<string[]>([]);
    const isSpeakingRef = useRef(false);

    // --- INITIALIZATION & PERMISSIONS ---

    useEffect(() => {
        isUnmountingRef.current = false;
        geminiService.initializeGemini();

        navigator.permissions?.query({ name: 'microphone' as PermissionName }).then((permission) => {
            setPermissionStatus(permission.state as PermissionStatus);
            permission.onchange = () => setPermissionStatus(permission.state as PermissionStatus);
        });
        
        googleAuthService.initializeGis((token) => {
             setIsGoogleSignedIn(!!token);
             if (token) {
                 setShowLoginScreen(false);
             }
        });
        
        const loadVoices = () => {
            const availableVoices = window.speechSynthesis.getVoices();
            if (availableVoices.length > 0) {
                setVoices(availableVoices);
            }
        };

        // Voices are loaded asynchronously
        window.speechSynthesis.onvoiceschanged = loadVoices;
        loadVoices(); // Initial attempt

        return () => {
            isUnmountingRef.current = true;
            window.speechSynthesis.onvoiceschanged = null;
        };

    }, []);
    
    const requestPermission = useCallback(async () => {
        try {
            await navigator.mediaDevices.getUserMedia({ audio: true });
            setPermissionStatus(PermissionStatus.GRANTED);
        } catch (error) {
            console.error("Microphone permission denied:", error);
            setPermissionStatus(PermissionStatus.DENIED);
        }
    }, []);

    // --- SPEECH SYNTHESIS ---

    const processSpeechQueue = useCallback(() => {
        if (isSpeakingRef.current || speechQueueRef.current.length === 0) {
            return;
        }

        const text = speechQueueRef.current.shift();
        if (!text) return;

        isSpeakingRef.current = true;
        shouldBeListeningRef.current = false;
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }

        setAssistantStatus(AssistantStatus.SPEAKING);
        const utterance = new SpeechSynthesisUtterance(text);
        
        if (selectedVoice) {
            utterance.voice = selectedVoice;
        } else if (voices.length > 0) {
             const autoSelectedVoice = 
                voices.find(voice => voice.name.includes('Google') && voice.name.includes('Female')) ||
                voices.find(voice => voice.name.includes('Female')) ||
                voices.find(voice => voice.lang.startsWith('en-') && voice.name.includes('Female')) ||
                voices.find(voice => voice.lang.startsWith('en-') && (voice.name.includes('Woman') || voice.gender === 'female')) ||
                voices.find(voice => voice.lang.startsWith('en-'));
            
            if (autoSelectedVoice) utterance.voice = autoSelectedVoice;
        }

        const onSpeechEnd = () => {
            isSpeakingRef.current = false;
            if (speechQueueRef.current.length > 0) {
                processSpeechQueue(); // Process next item
            } else {
                // Queue is empty, go back to idle/sleeping and restart the recognition loop.
                setAssistantStatus(isAwake ? AssistantStatus.IDLE : AssistantStatus.SLEEPING);
                shouldBeListeningRef.current = true;

                // The recognition loop was stopped to allow the assistant to speak.
                // It must be manually restarted now that speaking is complete.
                if (isActivated && recognitionRef.current) {
                    try {
                        recognitionRef.current.start();
                    } catch (e) {
                        // This error can occur if the recognition service tries to restart itself
                        // at the same moment. It's a benign race condition.
                        if (e instanceof DOMException && e.name === 'InvalidStateError') {
                            console.warn('Recognition was already starting, which is acceptable.');
                        } else {
                            console.error('Failed to restart recognition after speaking:', e);
                        }
                    }
                }
            }
        };

        utterance.onend = onSpeechEnd;
        utterance.onerror = (e) => {
            console.error("Speech synthesis error:", e);
            onSpeechEnd(); // Ensure queue continues/resets on error
        };

        window.speechSynthesis.speak(utterance);
    }, [isActivated, voices, selectedVoice, isAwake]);


    const speak = useCallback((text: string, options?: { interrupt?: boolean }) => {
        if (!text) {
            if (!isSpeakingRef.current) {
                setAssistantStatus(isAwake ? AssistantStatus.IDLE : AssistantStatus.SLEEPING);
            }
            return;
        }

        if (options?.interrupt) {
            window.speechSynthesis.cancel(); // This will trigger the onend of the current utterance
            speechQueueRef.current = [];
            isSpeakingRef.current = false;
        }

        speechQueueRef.current.push(text);
        processSpeechQueue();
    }, [processSpeechQueue, isAwake]);

    // --- ACTION HANDLING ---

    const handleAssistantAction = useCallback(async (action: AssistantAction) => {
        try {
            switch (action.action) {
                case 'get_stock_price':
                    speak(`I am sorry, I cannot get live stock prices at the moment.`, { interrupt: true });
                    break;
                case 'google_search':
                    {
                        const taskId = `task_${Date.now()}`;
                        const newTask: Task = { id: taskId, description: `Searching for "${action.query}"`, status: 'in-progress' };
                        setTasks(prev => [...prev, newTask]);
                        speak(`On it. I'm searching for ${action.query}. I'll let you know when I have the results.`, { interrupt: true });

                        (async () => {
                            try {
                                const resultText = await geminiService.performGoogleSearch(action.query);
                                setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'completed', result: resultText } : t));
                                
                                const newFile: DownloadableFile = {
                                    id: `file_${Date.now()}`,
                                    name: `Search results for "${action.query.substring(0, 30)}..."`,
                                    content: resultText
                                };
                                setDownloadableFiles(prev => [...prev, newFile]);

                                speak(`I've finished your search for ${action.query} and added the results to your downloads list.`);
                            } catch (error) {
                                console.error('Background search task failed:', error);
                                setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'failed' } : t));
                                speak(`I ran into an error while searching for ${action.query}. Please try again.`);
                            }
                        })();
                    }
                    break;
                case 'scrape_webpage':
                    speak(`I am sorry, I am unable to scrape webpages currently.`, { interrupt: true });
                    break;
                case 'save_to_pdf':
                    {
                        const newFile: DownloadableFile = {
                            id: `file_${Date.now()}`,
                            name: `Note - ${new Date().toLocaleTimeString()}`,
                            content: action.content
                        };
                        setDownloadableFiles(prev => [...prev, newFile]);
                        speak(`I've saved that to your downloads list.`);
                    }
                    break;
                case 'create_calendar_event':
                case 'find_calendar_events':
                case 'delete_calendar_event':
                    {
                        let resultText = '';
                        if (!isGoogleSignedIn) {
                            setShowLoginScreen(true);
                            resultText = 'You need to sign in with Google first to manage your calendar.';
                        } else if (action.action === 'create_calendar_event') {
                            await googleCalendarService.createEvent(action);
                            resultText = `I've created the event "${action.title}" in your calendar.`;
                        } else if (action.action === 'find_calendar_events') {
                            const events = await googleCalendarService.findEvents(action);
                            if (events.length > 0) {
                                 resultText = `I found ${events.length} event(s): ${events.map(e => e.summary).join(', ')}.`;
                            } else {
                                resultText = `I couldn't find any events in that date range.`;
                            }
                        } else if (action.action === 'delete_calendar_event') {
                            await googleCalendarService.deleteEvent(action.eventId);
                            resultText = 'I have deleted the event from your calendar.';
                        }
                        speak(resultText, { interrupt: true });
                    }
                    break;
                case 'sign_out_google':
                     googleAuthService.signOut();
                     setIsGoogleSignedIn(false);
                     speak("You've been signed out of your Google account.", { interrupt: true });
                     break;
                case 'reset_conversation':
                    geminiService.resetConversation();
                    speak("Our conversation has been reset.", { interrupt: true });
                    break;
            }

        } catch (error: any) {
            console.error(`Error handling action ${action.action}:`, error);
            const errorMessage = `I encountered an error while trying to ${action.action.replace(/_/g, ' ')}. ${error.message || ''}`;
            speak(errorMessage, { interrupt: true });
        }
    }, [isGoogleSignedIn, speak]);

    // --- CORE ASSISTANT LOGIC ---
    
    const processTranscript = useCallback(async (transcript: string) => {
        if (!transcript) return;
        setAssistantStatus(AssistantStatus.THINKING);

        const response = await geminiService.getAssistantResponseOrAction(transcript);
        
        if (typeof response === 'string') {
            if (response === 'QUOTA_EXCEEDED') {
                speak("It seems I've hit my usage limit for the day. Please try again later or check your API key's quota.", { interrupt: true });
            } else {
                speak(response, { interrupt: true });
            }
        } else {
            await handleAssistantAction(response);
        }

    }, [speak, handleAssistantAction]);

    // FIX: Moved toggleMeetingMode declaration before its usage in functionsRef to fix 'used before its declaration' error.
    // --- MEETING MODE ---
    
    const toggleMeetingMode = useCallback(async () => {
        const wasInMeetingMode = isMeetingMode;
        setIsMeetingMode(!wasInMeetingMode);

        if (!wasInMeetingMode) {
            meetingTranscriptRef.current = '';
            speak("Meeting mode started. I'll take notes.", { interrupt: true });
        } else {
            speak("Meeting mode ended. I will summarize the transcript and add it to your downloads.", { interrupt: true });
            if (meetingTranscriptRef.current.trim()) {
                const taskId = `task_${Date.now()}`;
                const transcript = meetingTranscriptRef.current;
                meetingTranscriptRef.current = '';

                const newTask: Task = { id: taskId, description: `Summarizing meeting transcript`, status: 'in-progress' };
                setTasks(prev => [...prev, newTask]);

                (async () => {
                    try {
                        const summary = await geminiService.summarizeTextForPdf(transcript);
                        if (summary !== 'QUOTA_EXCEEDED' && !summary.startsWith('Error:')) {
                            const newFile: DownloadableFile = {
                                id: `file_${Date.now()}`,
                                name: `Meeting Summary - ${new Date().toLocaleDateString()}`,
                                content: summary
                            };
                            setDownloadableFiles(prev => [...prev, newFile]);
                            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'completed', result: summary } : t));
                            speak("I've finished summarizing the meeting and added the notes to your downloads.");
                        } else {
                            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'failed' } : t));
                            speak(summary);
                        }
                    } catch (error) {
                         console.error('Background summary task failed:', error);
                        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'failed' } : t));
                        speak("I'm sorry, I couldn't summarize the meeting notes due to an error.");
                    }
                })();
            } else {
                speak("There was nothing to summarize.");
            }
            setAssistantStatus(isAwake ? AssistantStatus.IDLE : AssistantStatus.SLEEPING);
        }
    }, [isMeetingMode, speak, isAwake]);

    // --- Refs for stable useEffect ---
    const stateRef = useRef({ isAwake, isMeetingMode });
    useEffect(() => {
        stateRef.current = { isAwake, isMeetingMode };
    }, [isAwake, isMeetingMode]);

    const functionsRef = useRef({ processTranscript, speak, toggleMeetingMode });
    useEffect(() => {
        functionsRef.current = { processTranscript, speak, toggleMeetingMode };
    }, [processTranscript, speak, toggleMeetingMode]);


    // --- PERSISTENT LISTENING LOOP ---
    useEffect(() => {
        if (!isActivated || permissionStatus !== PermissionStatus.GRANTED || !SpeechRecognition) {
            return;
        }

        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = recognitionLang;
        
        let fullTranscript = '';

        recognition.onstart = () => {
            if (stateRef.current.isMeetingMode) {
                setAssistantStatus(AssistantStatus.LISTENING);
            } else if (stateRef.current.isAwake) {
                setAssistantStatus(AssistantStatus.IDLE);
            } else {
                setAssistantStatus(AssistantStatus.SLEEPING);
            }
        };

        recognition.onresult = (event) => {
            if (!stateRef.current.isMeetingMode) {
                setAssistantStatus(AssistantStatus.LISTENING);
            }
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

            fullTranscript = Array.from(event.results).map(r => r[0].transcript).join('');
            
            silenceTimerRef.current = setTimeout(() => {
                const transcriptToProcess = fullTranscript.toLowerCase().trim();
                fullTranscript = '';

                if (!transcriptToProcess) return;

                if (stateRef.current.isMeetingMode) {
                    meetingTranscriptRef.current += transcriptToProcess + ' ';
                    return;
                }

                if (!stateRef.current.isAwake) {
                    if (transcriptToProcess.includes('hello friday')) {
                        setIsAwake(true);
                        functionsRef.current.speak("Hello. How can I help you today?", { interrupt: true });
                    }
                } else {
                    if (transcriptToProcess.includes('bye friday')) {
                        setIsAwake(false);
                        functionsRef.current.speak("Goodbye.", { interrupt: true });
                    } else {
                        functionsRef.current.processTranscript(transcriptToProcess);
                    }
                }
            }, 1200);
        };

        recognition.onend = () => {
            if (isUnmountingRef.current) return;
            // Only restart if the flag is set and we are not trying to speak
            if (isActivated && recognitionRef.current && shouldBeListeningRef.current) {
                try {
                    recognitionRef.current.start();
                } catch (e) {
                    console.error("Recognition restart failed:", e);
                }
            }
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
        };
        
        recognition.start();

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.onend = null;
                recognitionRef.current.stop();
                recognitionRef.current = null;
            }
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        };
    }, [isActivated, permissionStatus, recognitionLang]);


    // --- PUBLIC API OF THE HOOK ---

    const handleMicButtonClick = useCallback(() => {
        if (!isMeetingMode && assistantStatus === AssistantStatus.SLEEPING) {
            setIsActivated(false);
        }
    }, [isMeetingMode, assistantStatus]);

    const activateAssistant = useCallback(() => {
        // Resume audio context on user gesture
        window.speechSynthesis.resume();
        setIsActivated(true);
    }, []);

    const handleSignIn = useCallback(() => {
        const signedIn = googleAuthService.signIn();
        if (!signedIn) {
            speak("I'm sorry, Google Calendar integration isn't configured correctly. A developer needs to set a valid Google Client ID.", { interrupt: true });
            setShowLoginScreen(false);
        }
    }, [speak]);

    const cancelSignIn = useCallback(() => {
        setShowLoginScreen(false);
    }, []);

    const handleVoiceChange = useCallback((voice: SpeechSynthesisVoice) => {
        setSelectedVoice(voice);
        const sampleUtterance = new SpeechSynthesisUtterance("This is the new voice for Friday.");
        sampleUtterance.voice = voice;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(sampleUtterance);
    }, []);

    const handleSignOut = useCallback(() => {
        googleAuthService.signOut();
        setIsGoogleSignedIn(false);
        speak("You've been signed out of your Google account.", { interrupt: true });
    }, [speak]);
    
    const handleResetConversation = useCallback(() => {
        geminiService.resetConversation();
        speak("Our conversation has been reset.", { interrupt: true });
    }, [speak]);
    
    const handleRecognitionLangChange = (lang: string) => {
        setRecognitionLang(lang);
    };

    const removeDownloadableFile = useCallback((fileId: string) => {
        setDownloadableFiles(prev => prev.filter(f => f.id !== fileId));
    }, []);

    return {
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
        handleSignOut,
        handleResetConversation,
        handleRecognitionLangChange,
    };
};