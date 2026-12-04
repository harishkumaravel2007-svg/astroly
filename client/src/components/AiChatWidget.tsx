import React, { useEffect, useState } from 'react';
import { Sparkles, Send, Mic, Volume2 } from 'lucide-react';
import { getT } from '../i18n/translations';
import { apiRequest } from '../services/api';
import { AppLanguage, JathagamData } from '../types/astro';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  providerUsed?: string;
  isLiveAi?: boolean;
  modelUsed?: string;
  fallbackReason?: string | null;
  facts?: string[];
  interpretations?: string[];
}

interface Props {
  module: string;
  activeChart?: JathagamData | null;
  activeChartId?: string | null;
  language?: AppLanguage;
}

const SUGGESTIONS_BY_LANG: Record<AppLanguage, string[]> = {
  en: [
    'When does marriage appear favorable in this chart?',
    'What does the current Dasha & Bhukti indicate for career?',
    'Explain today Rahu Kalam & auspicious timings',
    'Are there any doshas present in this horoscope?',
  ],
  ta: [
    'இந்த ஜாதகத்தில் திருமணம் எப்போது நடைபெறும்?',
    'தற்போதைய தசா புக்தி தொழில் வளர்ச்சிக்கு எப்படி உள்ளது?',
    'இன்றைய ராகு காலம் மற்றும் சுப நேரங்களைக் கூறுங்கள்',
    'இந்த ஜாதகத்தில் தோஷங்கள் ஏதேனும் உள்ளதா?',
  ],
  tanglish: [
    'Indha jathagathula marriage eppo nadakkum?',
    'Ippodhaiya Dasha Bhukti velai matrum thozhilukku epdi irukku?',
    'Indraya Rahu Kaalam matrum nalla neram sollu',
    'Indha jathagathula dosham edhaavadhu irukkaa?',
  ],
};

export const AiChatWidget: React.FC<Props> = ({ module, activeChart, activeChartId, language = 'en' }) => {
  const t = getT(language);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: t.ai.greeting },
  ]);

  useEffect(() => {
    setMessages([{ role: 'assistant', text: t.ai.greeting }]);
  }, [language]);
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
        providerUsed?: string;
        isLiveAi?: boolean;
        modelUsed?: string;
        fallbackReason?: string | null;
        calculatedFacts: string[];
        traditionalInterpretations: string[];
      }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          language,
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
          providerUsed: res.providerUsed,
          isLiveAi: res.isLiveAi,
          modelUsed: res.modelUsed,
          fallbackReason: res.fallbackReason,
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
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Browser SpeechRecognition is not supported in this browser. Please type your question.',
          providerUsed: 'LOCAL_DETERMINISTIC',
          isLiveAi: false,
        },
      ]);
      return;
    }
    const rec = new SpeechRec();
    rec.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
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
            {t.ai.title}
          </h3>
        </div>
        {activeChart && (
          <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] text-[#D4AF37]">
            {activeChart.input.name}
          </span>
        )}
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {SUGGESTIONS_BY_LANG[language].map((s) => (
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
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => speak(m.text)}
                  className="inline-flex items-center gap-1 text-[10px] text-[#D4AF37] hover:underline"
                >
                  <Volume2 className="h-3 w-3" /> {t.ai.listen}
                </button>
                {m.providerUsed && (
                  <span className="text-[10px] text-[#C9C0AE]/80">
                    {m.isLiveAi ? 'Live AI' : 'Fallback'}: {m.providerUsed}
                    {m.modelUsed ? ` (${m.modelUsed})` : ''}
                    {m.fallbackReason ? ` · ${m.fallbackReason}` : ''}
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
        {loading && <div className="text-xs italic text-[#D4AF37]">{t.ai.analyzing}</div>}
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
          placeholder={t.ai.placeholder}
          className="flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" /> {t.ai.ask}
        </button>
      </form>
    </div>
  );
};
