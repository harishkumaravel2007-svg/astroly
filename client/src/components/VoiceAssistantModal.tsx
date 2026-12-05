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

    if (cmd.includes('ஜாதகம்') || cmd.includes('jathagam') || (cmd.includes('horoscope') && !cmd.includes('pdf'))) {
      if (cmd.includes('உருவாக்கு') || cmd.includes('கணி') || cmd.includes('generate') || cmd.includes('create')) {
        onNavigate('jathagam');
        onTriggerAction('generate-jathagam');
        const msg = 'ஜாதகம் பக்கம் திறக்கப்பட்டுக் கணிக்கப்படுகிறது.';
        setFeedback(msg);
        speakResponse(msg);
        return;
      }
      onNavigate('jathagam');
      const msg = 'ஜாதகம் பக்கம் திறக்கப்படுகிறது.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('திருமண') || cmd.includes('பொருத்தம்') || cmd.includes('marriage') || cmd.includes('porutham')) {
      onNavigate('marriage');
      const msg = 'திருமணப் பொருத்தம் திறக்கப்படுகிறது.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('பஞ்சாங்கம்') || cmd.includes('panchangam')) {
      onNavigate('panchangam');
      const msg = 'இன்றைய வாக்கிய பஞ்சாங்கம் காட்டப்படுகிறது.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('வாடிக்கையாளர்') || cmd.includes('customer')) {
      onNavigate('customers');
      const msg = 'வாடிக்கையாளர் பதிவுகள் திறக்கப்படுகின்றன.';
      setFeedback(msg);
      speakResponse(msg);
      return;
    }

    if (cmd.includes('ஆவணம்') || cmd.includes('பதிவிறக்கு') || cmd.includes('pdf') || cmd.includes('download')) {
      setPendingConfirm({
        label: 'ஆவணத்தை உருவாக்கிப் பதிவிறக்கவா?',
        action: () => {
          onTriggerAction('generate-pdf');
          setFeedback('ஆவணம் உருவாக்கப்படுகிறது...');
          speakResponse('ஆவணம் உருவாக்கப்படுகிறது.');
          setPendingConfirm(null);
        },
      });
      return;
    }

    if (cmd.includes('அச்சிடு') || cmd.includes('print')) {
      setPendingConfirm({
        label: 'இந்த ஜோதிட அறிக்கையை அச்சிட உறுதிப்படுத்துகிறீர்களா? (வாடிக்கையாளர் விவரங்கள் உள்ளன)',
        action: () => {
          onTriggerAction('print-report');
          setFeedback('அச்சுத் திரை திறக்கப்படுகிறது...');
          setPendingConfirm(null);
        },
      });
      return;
    }

    if (cmd.startsWith('தேடு ') || cmd.startsWith('search ')) {
      const query = raw.replace(/^(தேடு|search)\s+/i, '').trim();
      onSearch(query);
      setFeedback(`"${query}" தேடப்படுகிறது`);
      return;
    }

    setFeedback(`கட்டளை பெறப்பட்டது: "${raw}". "ஜாதகம் திற", "திருமணப் பொருத்தம்", "இன்றைய பஞ்சாங்கம் காட்டு" அல்லது "அச்சிடு" என முயற்சிக்கவும்.`);
  };

  const startListening = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setFeedback('உலாவியில் குரல் அங்கீகாரம் இல்லை. கீழே உள்ள உரைப் பெட்டியில் கட்டளையைத் தட்டச்சு செய்யவும்.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'ta-IN';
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
      setFeedback('ஒலிவாங்கி அனுமதி மறுக்கப்பட்டது அல்லது கிடைக்கவில்லை. கீழே தட்டச்சு செய்யவும்.');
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
            <span className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-medium text-[#070B16]">
              தமிழ்
            </span>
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
