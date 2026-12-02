import React, { useEffect, useState } from 'react';
import { Mic, MicOff, Send, Volume2, X, ShieldAlert } from 'lucide-react';
import { getT } from '../i18n/translations';
import { AppLanguage, ModuleKey } from '../types/astro';

interface VoiceModalProps {
  open: boolean;
  language: AppLanguage;
  onClose: () => void;
  onNavigate: (mod: ModuleKey) => void;
  onSearch: (q: string) => void;
  onTriggerAction: (action: 'generate-pdf' | 'print-report' | 'generate-jathagam') => void;
}

export const VoiceAssistantModal: React.FC<VoiceModalProps> = ({
  open,
  language,
  onClose,
  onNavigate,
  onSearch,
  onTriggerAction,
}) => {
  const t = getT(language);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<'en-IN' | 'ta-IN'>(language === 'ta' ? 'ta-IN' : 'en-IN');
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(t.voice.defaultFeedback);
  const [pendingConfirm, setPendingConfirm] = useState<{ label: string; action: () => void } | null>(null);

  useEffect(() => {
    setLang(language === 'ta' ? 'ta-IN' : 'en-IN');
    setFeedback(t.voice.defaultFeedback);
  }, [language]);

  if (!open) return null;

  const speakResponse = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      window.speechSynthesis.speak(utter);
    }
  };

  const processCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    if (cmd.includes('jathagam') || cmd.includes('horoscope') && !cmd.includes('pdf')) {
      if (cmd.includes('generate') || cmd.includes('create')) {
        onNavigate('jathagam');
        onTriggerAction('generate-jathagam');
        const msg = 'Opening Jathagam and generating horoscope.';
        setFeedback(msg);
        speakResponse(msg);
        return;
      }
      onNavigate('jathagam');
      const msg = lang === 'ta-IN' ? 'ஜாதகம் பக்கம் திறக்கப்படுகிறது.' : 'Opening Jathagam module.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('marriage') || cmd.includes('porutham') || cmd.includes('thirumana')) {
      onNavigate('marriage');
      const msg = lang === 'ta-IN' ? 'திருமணப் பொருத்தம் திறக்கப்படுகிறது.' : 'Opening Marriage Matching module.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('panchangam') || cmd.includes('பஞ்சாங்கம்')) {
      onNavigate('panchangam');
      const msg = lang === 'ta-IN' ? 'இன்றைய வாக்கிய பஞ்சாங்கம் காட்டப்படுகிறது.' : 'Showing Today Vakya Panchangam.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('customer') || cmd.includes('வாடிக்கையாளர்')) {
      onNavigate('customers');
      setFeedback('Opening Customer Records.');
      speakResponse('Opening Customer Records.');
      return;
    }

    if (cmd.includes('pdf') || cmd.includes('download')) {
      setPendingConfirm({
        label: 'Confirm generating and downloading the PDF report?',
        action: () => {
          onTriggerAction('generate-pdf');
          setFeedback('Generating PDF report...');
          speakResponse('Generating PDF report.');
          setPendingConfirm(null);
        },
      });
      return;
    }

    if (cmd.includes('print')) {
      setPendingConfirm({
        label: 'Confirm printing this astrology report? (Contains customer details)',
        action: () => {
          onTriggerAction('print-report');
          setFeedback('Opening print dialog...');
          setPendingConfirm(null);
        },
      });
      return;
    }

    if (cmd.startsWith('search ')) {
      const query = raw.slice(7).trim();
      onSearch(query);
      setFeedback(`Searching for "${query}"`);
      return;
    }

    setFeedback(`Command received: "${raw}". Try "Open Jathagam", "Marriage matching open pannu", "Indraya Panchangam kaatu", "Generate horoscope PDF", or "Print this report".`);
  };

  const startListening = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setFeedback('Browser speech recognition is unavailable here. Please use the text command input below.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      setListening(false);
      processCommand(text);
    };
    recognition.onerror = () => {
      setListening(false);
      setFeedback('Microphone permission denied or unavailable. Use text fallback below.');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/40 bg-[#0B1222] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4AF37]/20 pb-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-[#D4AF37]" />
            <h3 className="font-serif-luxury text-base font-semibold text-[#FBF8F1]">
              {t.voice.title}
            </h3>
          </div>
          <button onClick={onClose} className="text-[#C9C0AE] hover:text-[#FBF8F1]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setLang('en-IN')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                lang === 'en-IN' ? 'bg-[#D4AF37] text-[#070B16]' : 'bg-[#121B31] text-[#C9C0AE]'
              }`}
            >
              English (India)
            </button>
            <button
              onClick={() => setLang('ta-IN')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                lang === 'ta-IN' ? 'bg-[#D4AF37] text-[#070B16]' : 'bg-[#121B31] text-[#C9C0AE]'
              }`}
            >
              தமிழ் (Tamil)
            </button>
          </div>

          <button
            onClick={startListening}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              listening
                ? 'animate-pulse bg-red-500 text-white'
                : 'bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-[#070B16]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {listening ? t.voice.listening : t.voice.tapToSpeak}
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[#D4AF37]/20 bg-[#070B16] p-3 text-xs text-[#EAE2D0]">
          {feedback}
        </div>

        {pendingConfirm && (
          <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-950/30 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <ShieldAlert className="h-4 w-4" />
              {t.voice.confirmRequired}
            </div>
            <p className="mt-1 text-xs text-[#FBF8F1]">{pendingConfirm.label}</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={pendingConfirm.action}
                className="rounded-md bg-[#D4AF37] px-3 py-1 text-xs font-semibold text-[#070B16]"
              >
                {t.voice.confirmProceed}
              </button>
              <button
                onClick={() => setPendingConfirm(null)}
                className="rounded-md border border-[#D4AF37]/30 px-3 py-1 text-xs text-[#C9C0AE]"
              >
                {t.common.cancel}
              </button>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            processCommand(transcript);
          }}
          className="mt-4 flex gap-2"
        >
          <input
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={t.voice.placeholder}
            className="flex-1 rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16]"
          >
            <Send className="h-3.5 w-3.5" /> {t.voice.run}
          </button>
        </form>
      </div>
    </div>
  );
};
