import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  Mic,
  Paperclip,
  RefreshCw,
  RotateCw,
  Square,
  Trash2,
  Upload,
  AlertTriangle,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export interface SmartBirthPatch {
  name?: string;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  gender?: string;
  notes?: string;
}

export interface AttachmentItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  base64: string;
  uploadedPath?: string;
  uploading?: boolean;
}

interface Props {
  customerId?: string | null;
  onApplyExtracted: (patch: SmartBirthPatch, uncertainFields: string[]) => void;
  onAttachmentsChange?: (items: AttachmentItem[]) => void;
}

const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 8 * 1024 * 1024;

function fileToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('கோப்பைப் படிக்க முடியவில்லை.'));
    reader.readAsDataURL(blob);
  });
}

async function processDocumentImage(
  dataUrl: string,
  rotateDeg = 0,
  enhance = true
): Promise<{ dataUrl: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const swap = rotateDeg % 180 !== 0;
      const w = swap ? img.height : img.width;
      const h = swap ? img.width : img.height;

      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('படச் செயலாக்கம் தோல்வியடைந்தது.'));

      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      if (enhance) {
        ctx.filter = 'contrast(1.18) brightness(1.04) saturate(1.05)';
      }
      const dw = swap ? ch : cw;
      const dh = swap ? cw : ch;
      ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();

      // Auto-detect bright paper boundary vs dark background if clear margins exist
      const imgData = ctx.getImageData(0, 0, cw, ch);
      const data = imgData.data;
      let minX = cw, minY = ch, maxX = 0, maxY = 0, brightCount = 0;
      const step = 4;
      for (let y = 0; y < ch; y += step) {
        for (let x = 0; x < cw; x += step) {
          const idx = (y * cw + x) * 4;
          const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (lum > 105) {
            brightCount++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const cropW = maxX - minX;
      const cropH = maxY - minY;
      if (brightCount > 100 && cropW > cw * 0.45 && cropH > ch * 0.45 && (cropW < cw * 0.96 || cropH < ch * 0.96)) {
        const pad = 12;
        const sx = Math.max(0, minX - pad);
        const sy = Math.max(0, minY - pad);
        const sw = Math.min(cw - sx, cropW + pad * 2);
        const sh = Math.min(ch - sy, cropH + pad * 2);
        const cropped = document.createElement('canvas');
        cropped.width = sw;
        cropped.height = sh;
        const cctx = cropped.getContext('2d');
        if (cctx) {
          cctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
          const outUrl = cropped.toDataURL('image/jpeg', 0.88);
          return resolve({ dataUrl: outUrl, base64: outUrl.split(',')[1] || '' });
        }
      }

      const outUrl = canvas.toDataURL('image/jpeg', 0.88);
      resolve({ dataUrl: outUrl, base64: outUrl.split(',')[1] || '' });
    };
    img.onerror = () => reject(new Error('படத்தை ஏற்ற முடியவில்லை.'));
    img.src = dataUrl;
  });
}

const FIELD_LABELS_TA: Record<string, string> = {
  name: 'பெயர்',
  birthDate: 'பிறந்த தேதி',
  birthTime: 'பிறந்த நேரம்',
  birthPlace: 'பிறந்த இடம்',
};

export const SmartHoroscopeInputPanel: React.FC<Props> = ({
  customerId,
  onApplyExtracted,
  onAttachmentsChange,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [uncertainList, setUncertainList] = useState<string[]>([]);
  const [rawExtractedText, setRawExtractedText] = useState('');

  // Camera Modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraFallbackRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const attachInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);

  // Voice recording state
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    onAttachmentsChange?.(attachments);
  }, [attachments]);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
      if (voiceStreamRef.current) {
        voiceStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const openRearCamera = async () => {
    setErrorMsg('');
    setCameraError('');
    setCameraOpen(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('இந்த உலாவியில் நேரடி கேமரா ஆதரவு இல்லை. கீழே உள்ள "படமெடுத்துப் பதிவேற்று" பொத்தானைப் பயன்படுத்தவும்.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraError('கேமரா அனுமதி மறுக்கப்பட்டது அல்லது கேமரா கிடைக்கவில்லை. படத்தொகுப்பு அல்லது கோப்பு பதிவேற்றத்தைப் பயன்படுத்தலாம்.');
    }
  };

  const addAttachmentAndRunOcr = async (
    fileName: string,
    mimeType: string,
    previewUrl: string,
    base64: string,
    runOcr = true
  ) => {
    const sizeBytes = Math.round((base64.length * 3) / 4);
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newItem: AttachmentItem = {
      id,
      fileName,
      mimeType,
      sizeBytes,
      previewUrl,
      base64,
      uploading: true,
    };

    setAttachments((prev) => [...prev, newItem]);

    // Upload securely in background
    apiRequest<{ objectPath: string }>('/jathagam/attachments/upload', {
      method: 'POST',
      body: JSON.stringify({
        customerId: customerId || undefined,
        fileName,
        mimeType,
        contentBase64: base64,
      }),
    })
      .then((res) => {
        setAttachments((prev) =>
          prev.map((it) => (it.id === id ? { ...it, uploadedPath: res.objectPath, uploading: false } : it))
        );
      })
      .catch(() => {
        setAttachments((prev) => prev.map((it) => (it.id === id ? { ...it, uploading: false } : it)));
      });

    if (runOcr) {
      setOcrLoading(true);
      setErrorMsg('');
      setStatusMsg('ஆவணத்திலிருந்து பிறப்பு விவரங்கள் படிக்கப்படுகின்றன...');
      try {
        const res = await apiRequest<{
          rawText: string;
          parsed: SmartBirthPatch;
          uncertainFields: string[];
          warning?: string;
        }>('/jathagam/ocr', {
          method: 'POST',
          body: JSON.stringify({ mimeType, contentBase64: base64 }),
        });
        setRawExtractedText(res.rawText || '');
        setUncertainList(res.uncertainFields || []);
        onApplyExtracted(res.parsed || {}, res.uncertainFields || []);
        setStatusMsg(
          res.warning ||
            'ஆவண விவரங்கள் படிவத்தில் நிரப்பப்பட்டுள்ளன. தயவுசெய்து அனைத்து விவரங்களையும் சரிபார்த்து உறுதிப்படுத்தவும்.'
        );
      } catch (err: any) {
        setErrorMsg(err?.message || 'ஆவணத்தைப் படிப்பதில் பிழை ஏற்பட்டது. விவரங்களை கைமுறையாக உள்ளிடவும்.');
      } finally {
        setOcrLoading(false);
      }
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const rawUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCameraStream();
    setCameraOpen(false);
    try {
      const processed = await processDocumentImage(rawUrl, 0, true);
      await addAttachmentAndRunOcr(`scan_${Date.now()}.jpg`, 'image/jpeg', processed.dataUrl, processed.base64, true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'படம் செயலாக்க முடியவில்லை.');
    }
  };

  const handleFilesSelected = async (files: FileList | null, runOcr: boolean, replaceIndex: number | null = null) => {
    if (!files || files.length === 0) return;
    setErrorMsg('');
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!ALLOWED_MIMES.includes(file.type)) {
        setErrorMsg(`அனுமதிக்கப்படாத கோப்பு வகை (${file.name}). JPG, PNG, WebP அல்லது PDF மட்டும் இணைக்கவும்.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setErrorMsg(`கோப்பு அளவு மிக அதிகம் (${file.name}). அதிகபட்சம் 8 MB மட்டுமே அனுமதிக்கப்படும்.`);
        continue;
      }
      try {
        const rawBase64 = await fileToBase64(file);
        let previewUrl = file.type === 'application/pdf' ? '' : `data:${file.type};base64,${rawBase64}`;
        let finalBase64 = rawBase64;
        let finalMime = file.type;

        if (file.type.startsWith('image/')) {
          const processed = await processDocumentImage(previewUrl, 0, true);
          previewUrl = processed.dataUrl;
          finalBase64 = processed.base64;
          finalMime = 'image/jpeg';
        }

        if (replaceIndex !== null && i === 0) {
          const targetId = attachments[replaceIndex]?.id;
          setAttachments((prev) =>
            prev.map((it, idx) =>
              idx === replaceIndex
                ? {
                    ...it,
                    fileName: file.name,
                    mimeType: finalMime,
                    sizeBytes: Math.round((finalBase64.length * 3) / 4),
                    previewUrl,
                    base64: finalBase64,
                    uploadedPath: undefined,
                  }
                : it
            )
          );
          if (targetId) {
            setStatusMsg('இணைப்பு மாற்றப்பட்டது.');
          }
        } else {
          await addAttachmentAndRunOcr(file.name, finalMime, previewUrl, finalBase64, runOcr && i === 0);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'கோப்பை இணைக்க முடியவில்லை.');
      }
    }
  };

  const rotateAttachment = async (index: number) => {
    const item = attachments[index];
    if (!item || !item.mimeType.startsWith('image/') || !item.previewUrl) return;
    try {
      const processed = await processDocumentImage(item.previewUrl, 90, true);
      setAttachments((prev) =>
        prev.map((it, idx) =>
          idx === index
            ? {
                ...it,
                previewUrl: processed.dataUrl,
                base64: processed.base64,
                sizeBytes: Math.round((processed.base64.length * 3) / 4),
              }
            : it
        )
      );
      setStatusMsg('படம் 90° சுழற்றி தெளிவுபடுத்தப்பட்டது.');
    } catch {
      setErrorMsg('படத்தைச் சுழற்ற முடியவில்லை.');
    }
  };

  const moveAttachment = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= attachments.length) return;
    setAttachments((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Voice recording & Tamil Speech-to-Text
  const startVoiceRecording = async () => {
    setErrorMsg('');
    setAudioUrl(null);
    setAudioBlob(null);
    setVoiceTranscript('');
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        voiceStreamRef.current = null;
      };
      recorder.start();
      setRecording(true);

      // Parallel Web Speech API (ta-IN) if supported
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'ta-IN';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (event: any) => {
            let full = '';
            for (let i = 0; i < event.results.length; i++) {
              full += event.results[i][0].transcript + ' ';
            }
            setVoiceTranscript(full.trim());
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // Optional enhancement only
        }
      }
    } catch {
      setErrorMsg('ஒலிவாங்கி (Microphone) அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் அனுமதி வழங்கி மீண்டும் முயற்சிக்கவும் அல்லது கைமுறையாக உள்ளிடவும்.');
    }
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const processVoiceDetails = async () => {
    if (!audioBlob && !voiceTranscript.trim()) {
      setErrorMsg('முதலில் குரல் பதிவைப் பதிவு செய்யவும் அல்லது உரையை உள்ளிடவும்.');
      return;
    }
    setVoiceLoading(true);
    setErrorMsg('');
    try {
      const payload: Record<string, string> = {};
      if (voiceTranscript.trim()) payload.transcriptText = voiceTranscript.trim();
      if (audioBlob) {
        payload.mimeType = audioBlob.type || 'audio/webm';
        payload.audioBase64 = await fileToBase64(audioBlob);
      }
      const res = await apiRequest<{
        rawText: string;
        parsed: SmartBirthPatch;
        uncertainFields: string[];
      }>('/jathagam/voice-transcribe', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res.rawText) setVoiceTranscript(res.rawText);
      setRawExtractedText(res.rawText || voiceTranscript);
      setUncertainList(res.uncertainFields || []);
      onApplyExtracted(res.parsed || {}, res.uncertainFields || []);
      setStatusMsg('குரல் விவரங்கள் படிவத்தில் நிரப்பப்பட்டுள்ளன. தயவுசெய்து சரிபார்த்து உறுதிப்படுத்தவும்.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'குரல் உரை மாற்றம் தோல்வியடைந்தது. விவரங்களை கைமுறையாகத் திருத்தவும்.');
    } finally {
      setVoiceLoading(false);
    }
  };

  return (
    <div className="mb-4 rounded-xl border border-[#D4AF37]/30 bg-[#070B16]/80 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#D4AF37]">
          பிறப்பு விவரங்களை உள்ளிடும் விரைவு வழிகள் (கைமுறை / கேமரா / ஆவணம் / குரல்)
        </div>
      </div>

      {/* 3 Smart Input Action Buttons */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={openRearCamera}
          className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#070B16]"
        >
          <Camera className="h-4 w-4 shrink-0" />
          <span>காகிதத்தைப் படம்பிடிக்க</span>
        </button>

        <button
          type="button"
          onClick={() => attachInputRef.current?.click()}
          className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-2 text-xs font-semibold text-[#EAE2D0] hover:border-[#D4AF37] hover:text-[#D4AF37]"
        >
          <Paperclip className="h-4 w-4 shrink-0" />
          <span>படம் அல்லது ஆவணத்தை இணைக்க</span>
        </button>

        <button
          type="button"
          onClick={() => setVoiceOpen((v) => !v)}
          className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
            voiceOpen
              ? 'border-[#D4AF37] bg-[#D4AF37] text-[#070B16]'
              : 'border-[#D4AF37]/40 bg-[#121B31] text-[#EAE2D0] hover:border-[#D4AF37] hover:text-[#D4AF37]'
          }`}
        >
          <Mic className="h-4 w-4 shrink-0" />
          <span>குரல் மூலம் விவரங்களைச் சேர்க்க</span>
        </button>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={cameraFallbackRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          setCameraOpen(false);
          handleFilesSelected(e.target.files, true);
          e.target.value = '';
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          setCameraOpen(false);
          handleFilesSelected(e.target.files, true);
          e.target.value = '';
        }}
      />
      <input
        ref={attachInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, true);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files, false, replaceIdx);
          setReplaceIdx(null);
          e.target.value = '';
        }}
      />

      {/* Voice Panel */}
      {voiceOpen && (
        <div className="rounded-lg border border-[#D4AF37]/30 bg-[#0B1222] p-3 space-y-2.5">
          <div className="text-[11px] text-[#C9C0AE]">
            பெயர், பிறந்த தேதி, பிறந்த நேரம், பிறந்த ஊர் மற்றும் குறிப்புகளைத் தமிழில் தெளிவாகக் கூறவும்.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!recording ? (
              <button
                type="button"
                onClick={startVoiceRecording}
                className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]"
              >
                <Mic className="h-3.5 w-3.5" /> பேச்சைப் பதிவு செய்
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceRecording}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white animate-pulse"
              >
                <Square className="h-3.5 w-3.5" /> பதிவை நிறுத்து
              </button>
            )}

            {audioUrl && (
              <>
                <audio controls src={audioUrl} className="h-8 max-w-[210px]" />
                <button
                  type="button"
                  onClick={() => {
                    setAudioUrl(null);
                    setAudioBlob(null);
                    setVoiceTranscript('');
                  }}
                  className="flex items-center gap-1 rounded border border-red-500/40 px-2 py-1 text-[11px] text-red-300"
                >
                  <Trash2 className="h-3 w-3" /> நீக்கு
                </button>
              </>
            )}
          </div>

          <textarea
            rows={2}
            value={voiceTranscript}
            onChange={(e) => setVoiceTranscript(e.target.value)}
            placeholder="உணரப்பட்ட தமிழ் உரை இங்கே தோன்றும் (தேவைப்பட்டால் திருத்தலாம்)..."
            className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]"
          />

          <button
            type="button"
            disabled={voiceLoading || (!audioBlob && !voiceTranscript.trim())}
            onClick={processVoiceDetails}
            className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37] bg-[#121B31] px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#070B16] disabled:opacity-50"
          >
            {voiceLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            {voiceLoading ? 'குரல் பகுப்பாய்வு செய்யப்படுகிறது...' : 'குரல் விவரங்களைப் படிவத்தில் நிரப்பு'}
          </button>
        </div>
      )}

      {/* Status / Progress / Warnings */}
      {ocrLoading && (
        <div className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/30 bg-[#121B31] px-3 py-2 text-xs text-[#D4AF37]">
          <Loader2 className="h-4 w-4 animate-spin" /> ஆவணம் படிக்கப்படுகிறது... தயவுசெய்து காத்திருக்கவும்.
        </div>
      )}
      {statusMsg && !ocrLoading && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-200">
          {errorMsg}
        </div>
      )}
      {uncertainList.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            சில விவரங்கள் தெளிவாகக் கண்டறியப்படவில்லை:{' '}
            <strong>{uncertainList.map((f) => FIELD_LABELS_TA[f] || f).join(', ')}</strong>. தயவுசெய்து கீழே உள்ள
            படிவத்தில் சரிபார்த்து உறுதிப்படுத்தவும்.
          </div>
        </div>
      )}
      {rawExtractedText && (
        <details className="rounded-lg border border-[#D4AF37]/20 bg-[#0B1222] px-3 py-2 text-[11px] text-[#C9C0AE]">
          <summary className="cursor-pointer font-medium text-[#D4AF37]">கண்டறியப்பட்ட மூல உரை (பார்வை & சரிபார்ப்பு)</summary>
          <pre className="mt-1.5 whitespace-pre-wrap font-sans text-[#EAE2D0]">{rawExtractedText}</pre>
        </details>
      )}

      {/* Attachment Previews & Management */}
      {attachments.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-medium text-[#C9C0AE]">
            இணைக்கப்பட்ட ஆவணங்கள் / பக்கங்கள் ({attachments.length})
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {attachments.map((att, idx) => (
              <div
                key={att.id}
                className="flex items-center gap-2.5 rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] p-2"
              >
                {att.mimeType.startsWith('image/') && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.fileName}
                    className="h-14 w-14 shrink-0 rounded object-cover border border-[#D4AF37]/20"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-[#D4AF37]/20 bg-[#121B31] text-[#D4AF37]">
                    <FileText className="h-6 w-6" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-[#FBF8F1]">{att.fileName}</div>
                  <div className="text-[10px] text-[#C9C0AE]">
                    {(att.sizeBytes / 1024).toFixed(0)} KB •{' '}
                    {att.uploading ? 'பதிவேற்றப்படுகிறது...' : att.uploadedPath ? 'பாதுகாப்பாகச் சேமிக்கப்பட்டது' : 'தயார்'}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {att.mimeType.startsWith('image/') && (
                      <button
                        type="button"
                        onClick={() => rotateAttachment(idx)}
                        title="சுழற்று"
                        className="rounded border border-[#D4AF37]/25 px-1.5 py-0.5 text-[10px] text-[#D4AF37]"
                      >
                        <RotateCw className="inline h-3 w-3" /> சுழற்று
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceIdx(idx);
                        replaceInputRef.current?.click();
                      }}
                      className="rounded border border-[#D4AF37]/25 px-1.5 py-0.5 text-[10px] text-[#EAE2D0]"
                    >
                      <RefreshCw className="inline h-3 w-3" /> மாற்று
                    </button>
                    <button
                      type="button"
                      onClick={() => moveAttachment(idx, -1)}
                      disabled={idx === 0}
                      className="rounded border border-[#D4AF37]/25 px-1 py-0.5 text-[10px] text-[#EAE2D0] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveAttachment(idx, 1)}
                      disabled={idx === attachments.length - 1}
                      className="rounded border border-[#D4AF37]/25 px-1 py-0.5 text-[10px] text-[#EAE2D0] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAttachment(idx)}
                      className="rounded border border-red-500/30 px-1.5 py-0.5 text-[10px] text-red-300"
                    >
                      <Trash2 className="inline h-3 w-3" /> நீக்கு
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Camera Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/40 bg-[#0B1222] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-luxury text-sm font-bold text-[#D4AF37]">காகிதத்தைப் படம்பிடிக்க (பின்புற கேமரா)</h3>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraOpen(false);
                }}
                className="rounded p-1 text-[#C9C0AE] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cameraError ? (
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                {cameraError}
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-black">
                <video ref={videoRef} playsInline muted autoPlay className="max-h-[55vh] w-full object-contain" />
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => cameraFallbackRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#121B31] px-3 py-2 text-xs text-[#EAE2D0]"
                >
                  <Upload className="h-3.5 w-3.5" /> சாதன கேமரா / கோப்பு
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#121B31] px-3 py-2 text-xs text-[#EAE2D0]"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> படத்தொகுப்பு
                </button>
              </div>
              {!cameraError && (
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#070B16]"
                >
                  <Camera className="h-4 w-4" /> படம் எடு
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
