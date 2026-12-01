import React, { useState } from 'react';
import { Sparkles, Send, Mic, Volume2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { JathagamData } from '../types/astro';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  facts?: string[];
  interpretations?: string[];
}

interface Props {
  module: string;
  activeChart?: JathagamData | null;
  activeChartId?: string | null;
}

const SUGGESTIONS = [
  'Indha jathagathula marriage eppo nadakkum?',
  'What does the current Dasha & Bhukti indicate for career?',
  'Explain today Rahu Kalam & auspicious timings',
  'இந்த ஜாதகத்தில் தோஷங்கள் ஏதேனும் உள்ளதா?',
];

export const AiChatWidget: React.FC<Props> = ({ module, activeChart, activeChartId }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Vanakkam! Ask me anything in Tamil, English, or Tanglish. I separate verified astrological calculations from traditional interpretations.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        reply: string;
        calculatedFacts: string[];
        traditionalInterpretations: string[];
      }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          module,
          chartId: activeChartId ?? undefined,
          chart: activeChart ?? undefined,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          facts: res.calculatedFacts,
          interpretations: res.traditionalInterpretations,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, ''));
      u.lang = /[\u0B80-\u0BFF]/.test(text) ? 'ta-IN' : 'en-IN';
      window.speechSynthesis.speak(u);
    }
  };

  const startVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setInput(t);
    };
    rec.start();
  };

  return (
    <div className="flex flex-col rounded-xl border border-[#D4AF37]/30 bg-[#0B1222]/95 p-4 shadow-xl">
      <div className="mb-3 flex items-center justify-between border-b border-[#D4AF37]/20 pb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#D4AF37]" />
          <h3 className="font-serif-luxury text-sm font-semibold text-[#D4AF37]">
            AI Jyotisha Assistant (Tamil • English • Tanglish)
          </h3>
        </div>
        {activeChart && (
          <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] text-[#D4AF37]">
            Chart: {activeChart.input.name}
          </span>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => sendMessage(s)}
            className="rounded-full border border-[#D4AF37]/25 bg-[#121B31] px-2.5 py-1 text-[11px] text-[#EAE2D0] transition hover:border-[#D4AF37]/60"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mb-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-lg p-3 text-xs leading-relaxed ${
              m.role === 'user'
                ? 'ml-8 border border-[#D4AF37]/30 bg-[#17233D] text-[#FBF8F1]'
                : 'mr-4 border border-[#D4AF37]/15 bg-[#070B16] text-[#EAE2D0]'
            }`}
          >
            <div className="whitespace-pre-wrap">{m.text}</div>
            {m.role === 'assistant' && (
              <button
                type="button"
                onClick={() => speak(m.text)}
                className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-[#D4AF37] hover:underline"
              >
                <Volume2 className="h-3 w-3" /> Listen
              </button>
            )}
          </div>
        ))}
        {loading && <div className="text-xs italic text-[#D4AF37]">Analyzing planetary factors...</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex gap-2"
      >
        <button
          type="button"
          onClick={startVoiceInput}
          title="Voice input"
          className="rounded-lg border border-[#D4AF37]/30 bg-[#121B31] p-2 text-[#D4AF37] hover:bg-[#D4AF37]/10"
        >
          <Mic className="h-4 w-4" />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in Tamil, English, or Tanglish..."
          className="flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" /> Ask
        </button>
      </form>
    </div>
  );
};
