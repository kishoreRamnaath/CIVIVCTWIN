import React, { useState } from 'react';
import { api } from '../lib/api';
import { CivicIssue } from '../types';
import {
  Bot,
  Send,
  Sparkles,
  X,
  MapPin,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Compass,
  FileText,
  Radio,
  Flame
} from 'lucide-react';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFlyToLocation?: (lat: number, lng: number, zoom?: number, issueId?: string) => void;
  issues?: CivicIssue[];
  defaultQuery?: string;
}

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  actions?: Array<{
    label: string;
    actionType: 'FLY_TO_COORDS' | 'SELECT_ISSUE' | 'TRIGGER_ANOMALY' | 'FILTER_CATEGORY';
    payload: any;
  }>;
  prompts?: string[];
  timestamp: string;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  onFlyToLocation,
  issues = [],
  defaultQuery = '',
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: `### 🤖 Greater Chennai Corporation (GCC) AI Urban Assistant
I am your **CivicTwin Digital Twin AI Copilot**, connected to Chennai's IoT telemetry mesh and Tamil Nadu state civic databases.

How can I assist your municipal command operations today?`,
      prompts: [
        '🌊 Analyze Velachery flood risk & recommend emergency pump deployment',
        '🚦 Suggest traffic rerouting plan for OMR & Kathipara junction',
        '💧 Diagnose water pressure loss in Anna Nagar & Kilpauk',
        '📋 Draft Greater Chennai Corporation (GCC) emergency public advisory',
      ],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputQuery, setInputQuery] = useState(defaultQuery);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || inputQuery.trim();
    if (!textToSend || loading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);

    try {
      const response = await api.askAiAssistant({
        message: textToSend,
        context: {
          state: 'Tamil Nadu',
          zone: 'Chennai Metropolitan Area',
        },
      });

      const aiMsg: Message = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: response.reply,
        actions: response.suggestedActions,
        prompts: response.suggestedPrompts,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: `⚠️ **AI Intelligence Alert**: Unable to connect to backend AI stream. Falling back to local offline diagnostic matrix for Chennai Corporation.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (action: Message['actions'] extends (infer T)[] ? T : never) => {
    if (action.actionType === 'FLY_TO_COORDS' && action.payload && onFlyToLocation) {
      onFlyToLocation(
        action.payload.latitude,
        action.payload.longitude,
        action.payload.zoom || 15,
        action.payload.issueId
      );
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-3xl h-[650px] bg-[#070e1d] border border-cyan-800/60 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100 font-sans">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0b1528] shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 text-white">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">
                  Chennai Digital Twin AI Assistant
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                  Gemini 3.7 Flash
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Greater Chennai Corporation & State of Tamil Nadu Urban Intelligence
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-5 py-4 text-xs md:text-sm leading-relaxed shadow-lg ${
                  msg.sender === 'user'
                    ? 'bg-cyan-600 text-white rounded-br-none'
                    : 'bg-[#0f1b31] border border-slate-700/80 text-slate-200 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-line font-sans space-y-2">
                  {msg.text}
                </div>

                {/* Render Action Buttons if available */}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-700/80 flex flex-wrap gap-2">
                    {msg.actions.map((act, i) => (
                      <button
                        key={i}
                        onClick={() => handleActionClick(act)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 border border-cyan-500/40 transition-all cursor-pointer shadow-sm"
                      >
                        <Compass className="w-3.5 h-3.5 text-cyan-400" />
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Render Prompt Suggestions */}
              {msg.prompts && msg.prompts.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 max-w-[90%]">
                  {msg.prompts.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(p)}
                      className="text-[11px] px-3 py-1.5 rounded-full bg-slate-800/80 hover:bg-cyan-950 text-slate-300 hover:text-cyan-300 border border-slate-700 hover:border-cyan-600 transition-all cursor-pointer text-left"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}

              <span className="text-[10px] text-slate-500 mt-1 font-mono px-1">
                {msg.timestamp}
              </span>
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-2 text-cyan-400 text-xs font-mono bg-[#0f1b31] p-3 rounded-2xl w-fit border border-slate-800">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              <span>Analyzing Chennai IoT Mesh & Generating AI Response...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-800 bg-[#0b1528] shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask about Chennai civic issues, flood risk, OMR traffic, water leakage..."
              className="flex-1 bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-xs md:text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="px-4 py-2.5 rounded-xl font-semibold text-xs md:text-sm bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <Send className="w-4 h-4" />
              <span>Ask AI</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
