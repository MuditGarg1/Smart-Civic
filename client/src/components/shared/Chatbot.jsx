import { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Minimize2, Maximize2, Sparkles, RefreshCw, MessageCircle, FileText } from 'lucide-react';
import api from '../../services/api';
import { motion, AnimatePresence } from 'framer-motion';

const QUICK_PROMPTS = [
  'Which department handles potholes?',
  'How do I track my complaint?',
  'What is the SLA timeline?',
  'List all departments',
  'How to escalate a complaint?',
  'How does AI auto-classify?',
];

// ─── Simple markdown renderer (no library needed) ──────────────────────────────
function renderInline(textSegment) {
  const tokens = textSegment.split(/(\*\*.*?\*\*|`.*?`|\*[^*\n]+?\*)/g);
  return tokens.map((token, j) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={j} className="font-bold text-white">{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return <code key={j} className="px-1.5 py-0.5 rounded bg-slate-700/80 text-cyan-300 text-xs font-mono">{token.slice(1, -1)}</code>;
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return <em key={j} className="italic text-slate-100">{token.slice(1, -1)}</em>;
    }
    return token;
  });
}

function renderCellWithBreaks(cellText) {
  const segments = cellText.replace(/<\/?(ul|ol)>/gi, '').replace(/<li>/gi, '• ').replace(/<\/li>/gi, '<br/>').split(/<br\s*\/?>/gi);
  return segments.map((seg, idx) => (
    <span key={idx}>
      {renderInline(seg.trim())}
      {idx < segments.length - 1 && <br />}
    </span>
  ));
}

function renderMarkdown(text) {
  const lines = text.split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    // Markdown table block (header + separator + rows)
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const parseRow = (row) =>
        row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

      const headers = parseRow(lines[i]);
      i += 2; // skip header and separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }

      elements.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-xl border border-slate-700">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-700/60 text-white">
                {headers.map((h, hi) => (
                  <th key={hi} className="px-2.5 py-2 font-bold border-b border-slate-700">{renderCellWithBreaks(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri} className="border-b border-slate-700/60 last:border-b-0">
                  {r.map((cell, ci) => (
                    <td key={ci} className="px-2.5 py-2 align-top text-slate-200">{renderCellWithBreaks(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (!trimmed) {
      elements.push(<div key={i} className="h-2" />);
      i++;
      continue;
    }

    // Headings (###, ##, #)
    const headingMatch = trimmed.match(/^#{1,3}\s+(.*)/);
    if (headingMatch) {
      elements.push(<p key={i} className="text-sm font-bold text-white mt-2 mb-0.5">{renderCellWithBreaks(headingMatch[1])}</p>);
      i++;
      continue;
    }

    // Bullet points (•, -, *)
    if (trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const content = trimmed.replace(/^[•\-\*]\s*/, '');
      elements.push(
        <div key={i} className="flex gap-2 mt-1">
          <span className="shrink-0 text-primary-300 mt-0.5 text-xs">▸</span>
          <span className="text-sm">{renderCellWithBreaks(content)}</span>
        </div>
      );
      i++;
      continue;
    }

    // Numbered list
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <div key={i} className="flex gap-2 mt-1">
          <span className="shrink-0 text-primary-300 font-bold text-xs mt-0.5 w-4">{numMatch[1]}.</span>
          <span className="text-sm">{renderCellWithBreaks(numMatch[2])}</span>
        </div>
      );
      i++;
      continue;
    }

    elements.push(<p key={i} className="text-sm mt-1">{renderCellWithBreaks(lines[i])}</p>);
    i++;
  }

  return elements;
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 items-end">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-cyan-500 flex items-center justify-center shrink-0 shadow-md">
        <Bot size={14} className="text-white" />
      </div>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl rounded-bl-sm px-4 py-3">
        <div className="flex gap-1.5 items-center">
          <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'items-end'}`}
    >
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${
        isUser
          ? 'bg-gradient-to-br from-violet-500 to-purple-600'
          : 'bg-gradient-to-br from-primary-500 to-cyan-500'
      }`}>
        {isUser ? <User size={14} className="text-white" /> : <Bot size={14} className="text-white" />}
      </div>

      <div className={`max-w-[82%] space-y-1 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`rounded-2xl px-4 py-3 leading-relaxed ${
          isUser
            ? 'bg-gradient-to-br from-primary-600 to-primary-500 text-white rounded-tr-sm shadow-md shadow-primary-500/20 text-sm'
            : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-bl-sm'
        }`}>
          {isUser
            ? <span className="text-sm">{msg.text}</span>
            : <div className="space-y-0.5">{renderMarkdown(msg.text)}</div>
          }
        </div>

        {/* Citations */}
        {msg.citations && msg.citations.length > 0 && (
          <div className="flex flex-wrap gap-1 px-1">
            {msg.citations.map((cite, i) => (
              <span key={i} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 bg-slate-700 text-slate-400 rounded-full truncate max-w-[150px]" title={cite}>
                <FileText size={9} /> {cite}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hello! I'm your **Civic Assistant**, powered by AI.\n\nAsk me anything about:\n• Which department handles your issue\n• How to track your complaint\n• SLA timelines and escalation\n• Helpline numbers and FAQs`,
      citations: []
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState('Interactive AI · RAG Active');
  const endOfMessagesRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen, isMinimized]);

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const history = messages
      .filter(m => m.id !== 'welcome' && m.id !== 'welcome-reset')
      .slice(-10)
      .map(m => ({ role: m.role, content: m.text }));

    const userMessage = { id: Date.now().toString(), role: 'user', text: trimmed };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const { data } = await api.post('/ai/chat', { message: trimmed, history });
      if (data.provider === 'groq') setAiStatus('Groq AI · Interactive Assistant');
      else if (data.provider === 'huggingface') setAiStatus('HuggingFace AI · Interactive');
      else if (data.provider) setAiStatus('Offline Knowledge Base');

      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: data.reply || 'Sorry, I could not get a response.',
          citations: data.citations || []
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: `I'm having trouble connecting to the server. Please check your connection and try again.\n\n**Quick Help:**\n• Potholes/Roads → PWD (1800-11-4565)\n• Water issues → Jal Board (1916)\n• Electricity → DISCOM (19123)\n• Garbage → Sanitation (1533)`,
          citations: []
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([{
      id: 'welcome-reset',
      role: 'assistant',
      text: `Chat cleared! How can I help you today?\n\n• Ask about departments and helplines\n• Check SLA timelines\n• Learn how to track or escalate a complaint`,
      citations: []
    }]);
  };

  return (
    <>
      {/* Floating Action Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => { setIsOpen(true); setIsMinimized(false); }}
            className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-primary-600 to-cyan-600 text-white rounded-full shadow-2xl shadow-primary-500/40 flex items-center justify-center z-50 hover:scale-110 transition-transform"
            title="Chat with AI Civic Assistant"
          >
            <MessageCircle size={24} />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white dark:border-gray-950 animate-pulse" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.85 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`fixed right-6 z-50 bg-slate-900 border border-slate-700/50 rounded-3xl shadow-2xl shadow-black/40 flex flex-col overflow-hidden transition-all duration-300 ${
              isMinimized ? 'bottom-6 w-72 h-16' : 'bottom-6 w-[390px] h-[580px]'
            }`}
            style={{ backdropFilter: 'blur(20px)' }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary-700 via-primary-600 to-cyan-700 p-4 flex justify-between items-center shrink-0">
              <button className="flex items-center gap-2.5 flex-1" onClick={() => setIsMinimized(!isMinimized)}>
                <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <Bot size={18} className="text-white" />
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold text-sm">Civic Assistant</span>
                    <span className="flex items-center gap-1 px-1.5 py-0.5 bg-white/20 rounded-full text-[9px] text-white font-bold">
                      <Sparkles size={8} /> AI + RAG
                    </span>
                  </div>
                  {!isMinimized && (
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                      <span className="text-white/70 text-[10px]">{aiStatus}</span>
                    </div>
                  )}
                </div>
              </button>
              <div className="flex items-center gap-1">
                {!isMinimized && (
                  <button onClick={handleReset} className="p-1.5 hover:bg-white/20 rounded-xl transition-colors" title="Clear chat">
                    <RefreshCw size={14} className="text-white/70" />
                  </button>
                )}
                <button onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}
                  className="p-1.5 hover:bg-white/20 rounded-xl transition-colors">
                  {isMinimized ? <Maximize2 size={14} className="text-white" /> : <Minimize2 size={14} className="text-white" />}
                </button>
                <button onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
                  className="p-1.5 hover:bg-white/20 rounded-xl transition-colors">
                  <X size={14} className="text-white" />
                </button>
              </div>
            </div>

            {/* Chat body */}
            {!isMinimized && (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                  {messages.map(msg => (
                    <MessageBubble key={msg.id} msg={msg} />
                  ))}
                  {isLoading && <TypingIndicator />}
                  <div ref={endOfMessagesRef} />
                </div>

                {/* Quick prompts */}
                {messages.length === 1 && (
                  <div className="px-4 pb-2">
                    <p className="text-slate-500 text-[10px] font-semibold uppercase tracking-wider mb-2">Quick Questions</p>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PROMPTS.map((p, i) => (
                        <button key={i} onClick={() => sendMessage(p)}
                          className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-primary-500/50 text-slate-300 hover:text-white rounded-full transition-all">
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input area */}
                <form onSubmit={handleSend} className="p-3 border-t border-slate-800 flex gap-2 shrink-0">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Ask about departments, SLA, tracking..."
                    className="flex-1 bg-slate-800 border border-slate-700 text-slate-200 placeholder-slate-600 text-sm rounded-2xl px-4 py-2.5 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                    disabled={isLoading}
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-600 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-primary-500/30 hover:scale-105 disabled:opacity-40 disabled:hover:scale-100 transition-all shrink-0"
                  >
                    <Send size={15} />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
