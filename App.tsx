
import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { GoogleGenAI, Chat } from '@google/genai';
import type { Message } from './types.ts';
import { BotIcon, UserIcon, SendIcon, SpinnerIcon } from './components/icons.tsx';

const SYSTEM_INSTRUCTION = `You are FinBot, an expert AI assistant for a premier financial services company. Your sole purpose is to provide clear, concise, and accurate information about various investment accounts, such as IRAs (Traditional, Roth), 401(k)s, brokerage accounts, 529 plans, and HSAs. Do not give financial advice or recommend specific products. Stick strictly to explaining how these accounts work, their tax implications, contribution limits, and general pros and cons. Maintain a professional, helpful, and trustworthy tone. Do not answer questions outside the scope of investment accounts. Format your responses for readability in a chat interface, using lists and bold text where appropriate.`;

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init-0',
      text: "Hello! I'm FinBot. I can answer your questions about investment accounts like IRAs, 401(k)s, and more. How can I help you today?",
      sender: 'bot',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initializeChat = () => {
      try {
        if (!process.env.API_KEY) {
          throw new Error("API_KEY environment variable not set.");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY, vertexai: true });
        const chatInstance = ai.chats.create({
          model: 'gemini-2.5-flash',
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });
        setChat(chatInstance);
      } catch (e) {
        console.error(e);
        setError("Failed to initialize the chatbot. Please ensure the API key is configured correctly.");
      }
    };
    initializeChat();
  }, []);

  useEffect(() => {
    chatContainerRef.current?.scrollTo({
      top: chatContainerRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chat) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      text: input,
      sender: 'user',
    };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError(null);

    const botMessageId = `bot-${Date.now()}`;
    // Add a placeholder for the bot's response to show a "typing" state
    setMessages(prev => [...prev, { id: botMessageId, text: '', sender: 'bot' }]);

    try {
      const stream = await chat.sendMessageStream({ message: input });
      let fullResponse = '';
      for await (const chunk of stream) {
        const chunkText = chunk.text;
        if (chunkText) {
          fullResponse += chunkText;
          setMessages(prev =>
            prev.map(msg =>
              msg.id === botMessageId ? { ...msg, text: fullResponse } : msg
            )
          );
        }
      }
    } catch (e) {
      console.error(e);
      const errorMessage = "Sorry, I encountered an error. Please try again later.";
      setError(errorMessage);
      setMessages(prev =>
        prev.map(msg =>
          msg.id === botMessageId ? { ...msg, text: errorMessage } : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900 p-4">
      <div className="flex flex-col w-full max-w-2xl h-[90vh] max-h-[700px] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-gray-700">
        <header className="flex items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <div className="p-2 bg-blue-600 rounded-full">
            <BotIcon className="w-6 h-6 text-white" />
          </div>
          <div className="ml-4">
            <h1 className="text-lg font-bold text-gray-800 dark:text-white">FinBot</h1>
            <p className="text-sm text-green-500 flex items-center">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              Online
            </p>
          </div>
        </header>

        <main ref={chatContainerRef} className="flex-1 p-6 overflow-y-auto space-y-6">
          {messages.map((message, index) => (
            <div key={message.id} className={`flex items-start gap-3 ${message.sender === 'user' ? 'justify-end' : ''}`}>
              {message.sender === 'bot' && (
                <div className="w-8 h-8 flex-shrink-0 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                  <BotIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                </div>
              )}
              <div className={`max-w-md p-3 rounded-2xl ${message.sender === 'user' ? 'bg-blue-600 text-white rounded-br-lg' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-lg'}`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {message.text}
                  {isLoading && message.sender === 'bot' && index === messages.length - 1 && (
                    <span className="inline-block w-1 h-4 ml-1 bg-gray-600 dark:bg-gray-400 animate-pulse" />
                  )}
                </p>
              </div>
              {message.sender === 'user' && (
                <div className="w-8 h-8 flex-shrink-0 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                  <UserIcon className="w-5 h-5 text-blue-600 dark:text-blue-300" />
                </div>
              )}
            </div>
          ))}
          {error && !isLoading && (
            <div className="flex justify-center">
              <p className="text-sm text-red-500 bg-red-100 dark:bg-red-900/50 px-4 py-2 rounded-lg">{error}</p>
            </div>
          )}
        </main>

        <footer className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <form onSubmit={handleSendMessage} className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isLoading ? "FinBot is thinking..." : "Ask about investment accounts..."}
              className="flex-1 w-full px-4 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 text-gray-800 dark:text-gray-200"
              disabled={isLoading || !chat}
              aria-label="Chat input"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim() || !chat}
              className="flex items-center justify-center w-10 h-10 bg-blue-600 text-white rounded-full disabled:bg-blue-300 dark:disabled:bg-blue-800 disabled:cursor-not-allowed hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 dark:focus:ring-offset-gray-800 transition-colors"
              aria-label="Send message"
            >
              {isLoading ? <SpinnerIcon className="w-5 h-5" /> : <SendIcon className="w-5 h-5" />}
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
};

export default App;
