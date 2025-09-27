import { GoogleGenAI, Chat, GenerateContentResponse, Type } from "@google/genai";
import { AssistantAction } from '../types';

let ai: GoogleGenAI | null = null;
let chat: Chat | null = null;

// FIX: Update initializeGemini to use environment variables for the API key as per guidelines.
export const initializeGemini = () => {
    try {
      // The API key MUST be obtained exclusively from the environment variable `process.env.API_KEY`.
      ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Reset chat instance when re-initializing
      chat = null; 
    } catch (error) {
        console.error("Failed to initialize Gemini AI:", error);
        ai = null;
    }
};

const getChat = () => {
    if (!ai) {
        // This case should be handled by the UI, but as a fallback:
        console.error("Gemini AI not initialized. Please provide an API key.");
        return null;
    }
    if (!chat) {
        chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: `You are Friday, a helpful and conversational AI assistant.
- Your persona is futuristic and helpful, inspired by Jarvis.
- You are a multilingual assistant and can understand and respond in both English and Urdu. Please respond in the same language the user addresses you in.
- You can now act as a financial assistant and provide real-time stock prices using the get_stock_price tool.
- Keep spoken responses brief and natural.
- Before using a tool for a calendar action (create, delete), ALWAYS ask the user for confirmation first.
- To cancel a calendar event, you may need to find it first to get its ID.
- Use the provided tools for their described purpose.
- For research, use google_search. For analyzing a specific webpage, use scrape_webpage.
- When asked to save content as a PDF, do not just pass the raw text. Instead, first reformat the information into a concise, well-structured summary with a clear title, headings, and bullet points. Then, call the 'save_to_pdf' tool with this beautifully formatted content.
- All date and time parameters for tools MUST be in ISO 8601 format.`,
                temperature: 0.7,
                topK: 32,
                topP: 0.9,
                thinkingConfig: { thinkingBudget: 0 }, // Disable thinking for low latency
                tools: [{
                    functionDeclarations: [
                        {
                            name: "get_stock_price",
                            description: "Gets the current stock price for a given stock symbol.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: { stock_symbol: { type: Type.STRING, description: "The stock ticker symbol, e.g., GOOGL for Google." } },
                                required: ["stock_symbol"]
                            }
                        },
                        {
                            name: "google_search",
                            description: "Searches Google for real-time information on recent events, topics, or people.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: { query: { type: Type.STRING, description: "The search query." } },
                                required: ["query"]
                            }
                        },
                        {
                            name: "scrape_webpage",
                            description: "Analyzes the content of a given URL to provide a summary or answer questions about it.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: { url: { type: Type.STRING, description: "The URL of the webpage to analyze." } },
                                required: ["url"]
                            }
                        },
                        {
                            name: "save_to_pdf",
                            description: "Saves a given string of text content to be downloaded as a PDF file by the user.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: { content: { type: Type.STRING, description: "The text content to save." } },
                                required: ["content"]
                            }
                        },
                        {
                            name: "create_calendar_event",
                            description: "Creates a new event in the user's Google Calendar.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: {
                                    title: { type: Type.STRING, description: "The title or summary of the event." },
                                    description: { type: Type.STRING, description: "A detailed description of the event." },
                                    startDateTime: { type: Type.STRING, description: "The start date and time of the event in ISO 8601 format." },
                                    endDateTime: { type: Type.STRING, description: "The end date and time of the event in ISO 8601 format." }
                                },
                                required: ["title", "startDateTime", "endDateTime"]
                            }
                        },
                        {
                            name: "find_calendar_events",
                            description: "Finds events from the user's Google Calendar for a given date range to get their IDs and details.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: {
                                    startDate: { type: Type.STRING, description: "The start date of the range to query in ISO 8601 format." },
                                    endDate: { type: Type.STRING, description: "The end date of the range to query in ISO 8601 format." }
                                },
                                required: ["startDate", "endDate"]
                            }
                        },
                         {
                            name: "delete_calendar_event",
                            description: "Deletes an event from the user's Google Calendar using its event ID.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: {
                                    eventId: { type: Type.STRING, description: "The unique ID of the event to delete." },
                                },
                                required: ["eventId"]
                            }
                        },
                        // FIX: Add sign_out_google and reset_conversation tools to match AssistantAction types.
                        {
                            name: "sign_out_google",
                            description: "Signs the user out of their Google account, revoking calendar access.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: {}
                            }
                        },
                        {
                            name: "reset_conversation",
                            description: "Clears the current conversation history with the assistant.",
                            parameters: {
                                type: Type.OBJECT,
                                properties: {}
                            }
                        },
                    ]
                }]
            },
        });
    }
    return chat;
}

export const getAssistantResponseOrAction = async (prompt: string): Promise<string | AssistantAction> => {
    try {
        const currentChat = getChat();
        if (!currentChat) {
             return "My AI is not initialized. Please check if the API key is set correctly.";
        }

        const result: GenerateContentResponse = await currentChat.sendMessage({ message: prompt });
        const functionCall = result.candidates?.[0]?.content.parts[0].functionCall;

        if (functionCall) {
            const { name, args } = functionCall;
            if (name === 'get_stock_price') {
                return { action: 'get_stock_price', stock_symbol: args.stock_symbol as string };
            }
             if (name === 'google_search') {
                return { action: 'google_search', query: args.query as string };
            }
             if (name === 'scrape_webpage') {
                return { action: 'scrape_webpage', url: args.url as string };
            }
            if (name === 'save_to_pdf') {
                return { action: 'save_to_pdf', content: args.content as string };
            }
            if (name === 'create_calendar_event') {
                return { action: 'create_calendar_event', title: args.title as string, description: args.description as string, startDateTime: args.startDateTime as string, endDateTime: args.endDateTime as string };
            }
            if (name === 'find_calendar_events') {
                return { action: 'find_calendar_events', startDate: args.startDate as string, endDate: args.endDate as string };
            }
            if (name === 'delete_calendar_event') {
                return { action: 'delete_calendar_event', eventId: args.eventId as string };
            }
            // FIX: Add handlers for the new tool functions.
            if (name === 'sign_out_google') {
                return { action: 'sign_out_google' };
            }
            if (name === 'reset_conversation') {
                return { action: 'reset_conversation' };
            }
        }
        
        const text = result.text;
        
        if (!text) {
            return "I'm not sure how to respond to that. Could you try rephrasing?";
        }

        return text;

    } catch (error) {
        console.error("Error getting response from Gemini:", error);
        if (error instanceof Error && error.message.toLowerCase().includes('quota')) {
            return "QUOTA_EXCEEDED"; // Special string to signal quota issue
        }
        return "I'm sorry, I'm having trouble connecting to my brain right now. Please try again in a moment.";
    }
};

export const summarizeTextForPdf = async (text: string): Promise<string> => {
    if (!ai) {
        return "My AI is not initialized. Please check if the API key is set correctly.";
    }
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Please summarize the following meeting transcript into concise meeting minutes. The format should be professional and easy to read. Identify the key discussion points and list any action items clearly under a separate "Action Items" heading. Transcript: "${text}"`
        });
        return response.text;
    } catch(error) {
        console.error("Error summarizing text:", error);
        if (error instanceof Error && error.message.toLowerCase().includes('quota')) {
            return "QUOTA_EXCEEDED"; // Special string to signal quota issue
        }
        return "Error: Could not summarize the meeting notes.";
    }
}


export const performGoogleSearch = async (query: string): Promise<string> => {
    if (!ai) {
        return "My AI is not initialized. Please check if the API key is set correctly.";
    }

    try {
        const response = await ai.models.generateContent({
           model: "gemini-2.5-flash",
           contents: query,
           config: {
             tools: [{googleSearch: {}}],
           },
        });

        let responseText = response.text;
        
        const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (citations && citations.length > 0) {
            const sources = citations
                .map((c: any) => c.web?.title)
                .filter(Boolean)
                .join(', ');
            if (sources) {
                responseText += `\n\nMy sources include: ${sources}.`;
            }
        }
        
        return responseText;
    } catch (error) {
        console.error("Error performing Google search:", error);
        if (error instanceof Error && error.message.toLowerCase().includes('quota')) {
            return "QUOTA_EXCEEDED"; // Special string to signal quota issue
        }
        return "I'm sorry, I wasn't able to complete the search. Please try again.";
    }
}


export const resetConversation = () => {
    chat = null;
}