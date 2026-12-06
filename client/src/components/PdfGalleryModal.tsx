import React, { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { CheckSquare, Download, Image as ImageIcon, Loader2, Share2, Square, X } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface Props {
  open: boolean;
  pdfBlob: Blob | null;
  chartName: string;
  onClose: () => void;
}

export const PdfGalleryModal: React.FC<Props> = ({ open, pdfBlob, chartName, onClose }) => {
  const [numPages, setNumPages] = useState(0);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPage, setPreviewPage] = useState<number>(1);

  useEffect(() => {
    if (!open || !pdfBlob) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setProgress('PDF பக்கங்கள் தயாராகின்றன...');

    pdfBlob
      .arrayBuffer()
      .then((buf) => pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise)
      .then(async (doc) => {
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setSelectedPages([1, 2, 3, 4, 5].filter((p) => p <= doc.numPages));
        await renderPreview(doc, 1);
      })
      .catch(() => {
        if (!cancelled) setError('PDF பக்கங்களைப் படங்களாக மாற்ற முடியவில்லை.');
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setProgress('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, pdfBlob]);

  const renderPreview = async (doc: any, pageNum: number) => {
    try {
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.3 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      await page.render({ canvasContext: ctx, viewport }).promise;
      setPreviewUrl(canvas.toDataURL('image/png'));
      setPreviewPage(pageNum);
    } catch {
      // Ignore preview errors
    }
  };

  const renderPageToPngFile = async (pageNum: number): Promise<File> => {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('பட உருவாக்கம் தோல்வியடைந்தது.');
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob: Blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG மாற்றம் தோல்வியடைந்தது.'))), 'image/png')
    );
    const safeName = (chartName || 'jathagam').replace(/[^a-zA-Z0-9\u0B80-\u0BFF_-]/g, '_');
    return new File([blob], `${safeName}_page_${pageNum}.png`, { type: 'image/png' });
  };

  const handleSaveImages = async (pagesToSave: number[]) => {
    if (!pdfDoc || pagesToSave.length === 0) return;
    setSaving(true);
    setError('');
    try {
      const files: File[] = [];
      for (let i = 0; i < pagesToSave.length; i++) {
        const p = pagesToSave[i];
        setProgress(`பக்கம் ${p} படமாக மாற்றப்படுகிறது (${i + 1}/${pagesToSave.length})...`);
        files.push(await renderPageToPngFile(p));
      }

      // On Android / iPhone mobile browsers, navigator.share({ files }) lets the user save directly to Photo Gallery
      const nav = navigator as any;
      if (files.length <= 10 && nav.canShare && nav.canShare({ files })) {
        try {
          await nav.share({
            files,
            title: `சாதகப் பக்கங்கள் – ${chartName}`,
          });
          setProgress('பகிர்வு / கேலரி சேமிப்புத் திரை திறக்கப்பட்டது.');
          setSaving(false);
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            setSaving(false);
            setProgress('');
            return;
          }
          // Fall through to direct image downloads
        }
      }

      for (const file of files) {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15_000);
        await new Promise((r) => setTimeout(r, 180));
      }
      setProgress(`${files.length} சாதகப் பக்கங்கள் PNG படங்களாகச் சேமிக்கப்பட்டன.`);
    } catch (err: any) {
      setError(err?.message || 'படங்களைச் சேமிப்பதில் பிழை ஏற்பட்டது.');
    } finally {
      setSaving(false);
    }
  };

  const togglePage = (p: number) => {
    setSelectedPages((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p].sort((a, b) => a - b)));
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#0B1222] p-4 shadow-2xl space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/20 pb-2.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="font-serif-luxury text-sm sm:text-base font-bold text-[#D4AF37]">
              சாதகப் பக்கங்களைப் படங்களாகச் சேமிக்க ({numPages} பக்கங்கள்)
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-[#C9C0AE] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="text-[11px] text-[#C9C0AE]">
          குறிப்பு: உலாவியில் PDF கோப்பு &ldquo;பதிவிறக்கங்கள்&rdquo; கோப்புறையில் சேமிக்கப்படும். உங்கள் தொலைபேசி புகைப்படக் கேலரியில் சேமிக்க கீழே உள்ள பக்கங்களைத் தேர்ந்தெடுத்துப் படங்களாகச் சேமிக்கவும்.
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#D4AF37]">
            <Loader2 className="h-4 w-4 animate-spin" /> {progress}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-2.5 text-xs text-red-200">{error}</div>
        )}

        {!loading && numPages > 0 && (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto md:grid-cols-2">
            {/* Page Selector */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPages(Array.from({ length: numPages }, (_, i) => i + 1))}
                  className="rounded border border-[#D4AF37]/35 bg-[#121B31] px-2.5 py-1 text-[11px] text-[#D4AF37]"
                >
                  அனைத்தையும் தேர்ந்தெடு ({numPages})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPages([])}
                  className="rounded border border-[#D4AF37]/25 bg-[#121B31] px-2.5 py-1 text-[11px] text-[#C9C0AE]"
                >
                  தேர்வை அழி
                </button>
              </div>
              <div className="grid max-h-[260px] grid-cols-4 gap-1.5 overflow-y-auto rounded-lg border border-[#D4AF37]/20 bg-[#070B16] p-2 sm:grid-cols-5">
                {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => {
                  const checked = selectedPages.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        togglePage(p);
                        if (pdfDoc) renderPreview(pdfDoc, p);
                      }}
                      className={`flex items-center justify-center gap-1 rounded border py-1.5 text-[11px] font-medium ${
                        checked
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]'
                          : 'border-[#D4AF37]/15 bg-[#0B1222] text-[#C9C0AE]'
                      }`}
                    >
                      {checked ? <CheckSquare className="h-3 w-3" /> : <Square className="h-3 w-3" />}
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Page Preview */}
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#D4AF37]/20 bg-[#070B16] p-2">
              <div className="mb-1 text-[11px] text-[#C9C0AE]">மாதிரிப் பார்வை — பக்கம் {previewPage}</div>
              {previewUrl ? (
                <img src={previewUrl} alt={`பக்கம் ${previewPage}`} className="max-h-[260px] rounded border border-[#D4AF37]/25 object-contain" />
              ) : (
                <div className="py-12 text-xs text-[#C9C0AE]">முன்னோட்டம் தயாராகிறது...</div>
              )}
            </div>
          </div>
        )}

        {progress && !loading && (
          <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
            {progress}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#D4AF37]/20 pt-2.5">
          <button
            type="button"
            disabled={saving || selectedPages.length === 0}
            onClick={() => handleSaveImages(selectedPages)}
            className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
            தேர்ந்தெடுத்த பக்கங்களைப் படங்களாகச் சேமி ({selectedPages.length})
          </button>
          <button
            type="button"
            disabled={saving || numPages === 0}
            onClick={() => handleSaveImages(Array.from({ length: numPages }, (_, i) => i + 1))}
            className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3.5 py-2 text-xs font-semibold text-[#D4AF37] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> அனைத்துப் பக்கங்களையும் சேமி
          </button>
        </div>
      </div>
    </div>
  );
};
