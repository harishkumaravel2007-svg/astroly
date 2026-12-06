import React, { useState } from 'react';
import { Copy, Download, Image as ImageIcon, Printer, Share2, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { AiChatWidget } from '../components/AiChatWidget';
import { PdfGalleryModal } from '../components/PdfGalleryModal';
import { SmartBirthPatch, SmartHoroscopeInputPanel } from '../components/SmartHoroscopeInputPanel';
import { SouthIndianChart } from '../components/SouthIndianChart';
import { getT } from '../i18n/translations';
import { toTamilDignity, toTamilLocation, toTamilMonth, toTamilNakshatra, toTamilPlanet } from '../i18n/tamilLabels';
import { apiRequest, fetchProtectedPdfBlob, openProtectedPdf } from '../services/api';
import { AppLanguage, AyanamsaType, CalculationMethod, JathagamData, LocationPreset } from '../types/astro';

interface Props {
  locations: LocationPreset[];
  activeChart: JathagamData | null;
  activeChartId: string | null;
  language: AppLanguage;
  onChartGenerated: (chart: JathagamData, chartId: string | null) => void;
}

export const JathagamPage: React.FC<Props> = ({
  locations,
  activeChart,
  activeChartId,
  language,
  onChartGenerated,
}) => {
  const t = getT(language);
  const [name, setName] = useState(activeChart?.input.name || 'அரவிந்த் சுப்பிரமணியன்');
  const [gender, setGender] = useState(activeChart?.input.gender || 'Male');
  const [birthDate, setBirthDate] = useState(activeChart?.input.birthDate || '1994-06-15');
  const [birthTime, setBirthTime] = useState(activeChart?.input.birthTime || '06:30:00');
  const [birthPlace, setBirthPlace] = useState(activeChart?.input.birthPlace || 'Chennai, India');
  const [latitude, setLatitude] = useState(activeChart?.input.latitude || 13.0827);
  const [longitude, setLongitude] = useState(activeChart?.input.longitude || 80.2707);
  const [timezone, setTimezone] = useState(activeChart?.input.timezone || 'Asia/Kolkata');
  const [method, setMethod] = useState<CalculationMethod>(activeChart?.calculationMethod || 'VAKYA');
  const [ayanamsa, setAyanamsa] = useState<AyanamsaType>(activeChart?.ayanamsa || 'VAKYA_TRADITIONAL');
  const [selectedVarga, setSelectedVarga] = useState('D9');
  const [selectedDashaIdx, setSelectedDashaIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uncertainFields, setUncertainFields] = useState<string[]>([]);
  const [shareUrl, setShareUrl] = useState('');
  const [shareJti, setShareJti] = useState('');
  const [shareMsg, setShareMsg] = useState('');
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [galleryPdfBlob, setGalleryPdfBlob] = useState<Blob | null>(null);

  const handlePlaceChange = (locName: string) => {
    setBirthPlace(locName);
    const found = locations.find((l) => l.name === locName);
    if (found) {
      setLatitude(found.latitude);
      setLongitude(found.longitude);
      setTimezone(found.timezone);
    }
  };

  const applySmartPatch = (patch: SmartBirthPatch, uncertain: string[]) => {
    if (patch.name) setName(patch.name);
    if (patch.gender && ['Male', 'Female', 'Other'].includes(patch.gender)) setGender(patch.gender);
    if (patch.birthDate && /^\d{4}-\d{2}-\d{2}$/.test(patch.birthDate)) setBirthDate(patch.birthDate);
    if (patch.birthTime) {
      const normalized = /^\d{2}:\d{2}$/.test(patch.birthTime) ? `${patch.birthTime}:00` : patch.birthTime;
      if (/^\d{2}:\d{2}(:\d{2})?$/.test(normalized)) setBirthTime(normalized);
    }
    if (patch.birthPlace) handlePlaceChange(patch.birthPlace);
    setUncertainFields(uncertain);
  };

  const handleCreateShareLink = async () => {
    if (!activeChartId) {
      setShareMsg('பகிர்வு இணைப்பு உருவாக்க முதலில் ஜாதகத்தைக் கணித்துச் சேமிக்கவும்.');
      return;
    }
    try {
      const res = await apiRequest<{ sharePath: string; jti: string }>('/jathagam/share', {
        method: 'POST',
        body: JSON.stringify({ chartId: activeChartId, expiresInHours: 168 }),
      });
      const fullUrl = `${window.location.origin}${res.sharePath}`;
      setShareUrl(fullUrl);
      setShareJti(res.jti);
      setShareMsg('பாதுகாப்பான படிக்க-மட்டுமான பகிர்வு இணைப்பு உருவாக்கப்பட்டது (உள்நுழைவு விவரங்கள் ஏதுமில்லை).');
    } catch (err: any) {
      setShareMsg(err?.message || 'பகிர்வு இணைப்பை உருவாக்க முடியவில்லை.');
    }
  };

  const handleRevokeShareLink = async () => {
    if (!shareJti) return;
    try {
      await apiRequest('/jathagam/share/revoke', {
        method: 'POST',
        body: JSON.stringify({ jti: shareJti }),
      });
      setShareUrl('');
      setShareJti('');
      setShareMsg('பகிர்வு இணைப்பு ரத்து செய்யப்பட்டது.');
    } catch (err: any) {
      setShareMsg(err?.message || 'ரத்து செய்ய முடியவில்லை.');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ chart: JathagamData; savedChartId: string | null }>('/jathagam/generate', {
        method: 'POST',
        body: JSON.stringify({
          name,
          gender,
          birthDate,
          birthTime,
          birthPlace,
          latitude: Number(latitude),
          longitude: Number(longitude),
          timezone,
          ayanamsa,
          calculationMethod: method,
          saveToDatabase: true,
        }),
      });
      onChartGenerated(res.chart, res.savedChartId);
    } catch (err: any) {
      setError(err.message || 'சாதகம் கணிக்க முடியவில்லை.');
    } finally {
      setLoading(false);
    }
  };

  const handlePdf = async () => {
    if (!activeChart) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ report: { storagePath: string } }>('/reports/pdf', {
        method: 'POST',
        body: JSON.stringify({
          reportType: 'JATHAGAM',
          language: 'ta',
          title: `சாதகம் - ${activeChart.input.name}`,
          chartId: activeChartId ?? undefined,
          payload: activeChart,
        }),
      });
      await openProtectedPdf(res.report.storagePath);
      setShareMsg('முழுமையான தமிழ் சாதக PDF அறிக்கை உங்கள் சாதனத்தின் பதிவிறக்கங்கள் (Downloads / Files) கோப்புறையில் சேமிக்கப்பட்டது.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePagesAsImages = async () => {
    if (!activeChart) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ report: { storagePath: string } }>('/reports/pdf', {
        method: 'POST',
        body: JSON.stringify({
          reportType: 'JATHAGAM',
          language: 'ta',
          title: `சாதகம் - ${activeChart.input.name}`,
          chartId: activeChartId ?? undefined,
          payload: activeChart,
        }),
      });
      const { blob } = await fetchProtectedPdfBlob(res.report.storagePath);
      setGalleryPdfBlob(blob);
      setGalleryModalOpen(true);
    } catch (err: any) {
      setError(err?.message || 'சாதகப் பக்கங்களைப் படங்களாகத் தயாரிக்க முடியவில்லை.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* INPUT FORM */}
      <form
        onSubmit={handleGenerate}
        className="no-print rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222]/90 p-5 shadow-xl"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
              {t.jathagam.title}
            </h1>
            <p className="text-xs text-[#C9C0AE]">
              {t.jathagam.subtitle}
            </p>
          </div>
          {activeChart && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handlePdf}
                disabled={loading}
                className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-[#D4AF37]" /> சாதக அறிக்கையைப் பதிவிறக்குக
              </button>
              <button
                type="button"
                onClick={handleSavePagesAsImages}
                disabled={loading}
                className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#D4AF37] disabled:opacity-50"
              >
                <ImageIcon className="h-3.5 w-3.5" /> சாதகப் பக்கங்களைப் படங்களாகச் சேமிக்க
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
              >
                <Printer className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.print}
              </button>
              {activeChartId && (
                <button
                  type="button"
                  onClick={handleCreateShareLink}
                  className="flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3 py-1.5 text-xs text-emerald-200 hover:bg-emerald-900/40"
                >
                  <Share2 className="h-3.5 w-3.5" /> பாதுகாப்பான பகிர்வு இணைப்பு
                </button>
              )}
            </div>
          )}
        </div>

        {shareMsg && (
          <div className="mb-3 rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 text-xs text-emerald-200 space-y-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{shareMsg}</span>
            </div>
            {shareUrl && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  readOnly
                  value={shareUrl}
                  className="min-w-[200px] flex-1 rounded border border-emerald-500/30 bg-[#070B16] px-2.5 py-1 text-[11px] text-[#FBF8F1]"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareUrl).catch(() => {});
                    setShareMsg('பகிர்வு இணைப்பு நகலெடுக்கப்பட்டது.');
                  }}
                  className="flex items-center gap-1 rounded border border-[#D4AF37]/40 bg-[#121B31] px-2.5 py-1 text-[11px] text-[#D4AF37]"
                >
                  <Copy className="h-3 w-3" /> நகலெடு
                </button>
                <button
                  type="button"
                  onClick={handleRevokeShareLink}
                  className="flex items-center gap-1 rounded border border-red-500/40 bg-red-950/30 px-2.5 py-1 text-[11px] text-red-200"
                >
                  <XCircle className="h-3 w-3" /> இணைப்பை ரத்து செய்
                </button>
              </div>
            )}
          </div>
        )}

        <SmartHoroscopeInputPanel onApplyExtracted={applySmartPatch} />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.jathagam.nativeName}</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.jathagam.gender}</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              <option value="Male">ஆண்</option>
              <option value="Female">பெண்</option>
              <option value="Other">மற்றவை</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.jathagam.dob}</label>
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.jathagam.birthTime}</label>
            <input
              type="time"
              step="1"
              required
              value={birthTime}
              onChange={(e) => setBirthTime(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.jathagam.birthPlace}</label>
            <select
              value={birthPlace}
              onChange={(e) => handlePlaceChange(e.target.value)}
              className={`w-full rounded-lg border bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1] ${
                uncertainFields.includes('birthPlace') ? 'border-amber-400' : 'border-[#D4AF37]/25'
              }`}
            >
              {!locations.some((l) => l.name === birthPlace) && birthPlace && (
                <option value={birthPlace}>{toTamilLocation(birthPlace)}</option>
              )}
              {locations.map((l) => (
                <option key={l.name} value={l.name}>
                  {toTamilLocation(l.name)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">அட்சரேகை</label>
            <input
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(e) => setLatitude(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">தீர்க்கரேகை</label>
            <input
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(e) => setLongitude(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.common.method}</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as CalculationMethod)}
              className="w-full rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs font-semibold text-[#D4AF37]"
            >
              <option value="VAKYA">{t.common.vakyaLabel}</option>
              <option value="DRIK">{t.common.drikLabel}</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">{t.common.ayanamsa}</label>
            <select
              value={ayanamsa}
              onChange={(e) => setAyanamsa(e.target.value as AyanamsaType)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              <option value="VAKYA_TRADITIONAL">வாக்கிய பாரம்பரியம் (54"/ஆண்டு)</option>
              <option value="LAHIRI">லகிரி (சித்ரா பக்ஷம்)</option>
              <option value="RAMAN">பி.வி. ராமன்</option>
              <option value="KP">கே.பி. முறை</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8860B] py-2 text-xs font-semibold text-[#070B16]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {loading ? t.common.calculating : t.jathagam.generateBtn}
            </button>
          </div>
        </div>
        {error && <div className="mt-2 text-xs text-red-400">{error}</div>}
      </form>

      {activeChart && (
        <>
          {/* SUMMARY BANNER */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs sm:grid-cols-4 lg:grid-cols-6">
            <div><span className="text-[#C9C0AE]">பெயர்:</span><div className="font-semibold text-[#FBF8F1]">{activeChart.input.name}</div></div>
            <div><span className="text-[#C9C0AE]">இலக்கினம்:</span><div className="font-semibold text-[#D4AF37]">{activeChart.lagna.signTamil}</div></div>
            <div><span className="text-[#C9C0AE]">இராசி:</span><div className="font-semibold text-[#FBF8F1]">{activeChart.moonSign.tamilName}</div></div>
            <div><span className="text-[#C9C0AE]">நட்சத்திரம்:</span><div className="font-semibold text-[#FBF8F1]">{toTamilNakshatra(activeChart.panchangamAtBirth.nakshatra)} (பாதம் {activeChart.panchangamAtBirth.nakshatraPada})</div></div>
            <div><span className="text-[#C9C0AE]">தமிழ் தேதி:</span><div className="font-semibold text-[#FBF8F1]">{toTamilMonth(activeChart.panchangamAtBirth.tamilMonth)} {activeChart.panchangamAtBirth.tamilDay}</div></div>
            <div><span className="text-[#C9C0AE]">கணித முறை:</span><div className="font-semibold text-[#D4AF37]">{activeChart.calculationMethod === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'} ({activeChart.ayanamsaDeg}°)</div></div>
          </div>

          {/* CHARTS ROW: D1 Rasi + Selectable D2..D60 */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SouthIndianChart
              title={t.jathagam.rasiChart}
              subtitle="விளக்கம் காண எந்தவொரு பாவம் அல்லது கோளையும் அழுத்தவும்"
              entries={[
                { planet: 'Lagna', signIndex: activeChart.lagna.signIndex },
                ...activeChart.planets.map((p) => ({ planet: p.planet, signIndex: p.signIndex })),
              ]}
              lagnaSignIndex={activeChart.lagna.signIndex}
              chart={activeChart}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#D4AF37]">{t.jathagam.divisionalChart}</span>
                <select
                  value={selectedVarga}
                  onChange={(e) => setSelectedVarga(e.target.value)}
                  className="rounded-lg border border-[#D4AF37]/30 bg-[#121B31] px-2.5 py-1 text-xs text-[#FBF8F1]"
                >
                  {Object.keys(activeChart.divisionalCharts).map((k) => (
                    <option key={k} value={k}>
                      {k} {k === 'D9' ? '(நவாம்சம்)' : k === 'D10' ? '(தசாம்சம்)' : k === 'D7' ? '(சப்தாம்சம்)' : k === 'D60' ? '(ஷஷ்டியாம்சம்)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <SouthIndianChart
                title={`${selectedVarga} சக்கரம்`}
                subtitle="வர்க்க கிரக நிலை"
                entries={activeChart.divisionalCharts[selectedVarga] || []}
                lagnaSignIndex={activeChart.divisionalCharts[selectedVarga]?.find((x) => x.planet === 'Lagna')?.signIndex}
                chart={activeChart}
              />
            </div>
          </div>

          {/* PLANETARY TABLE */}
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="font-serif-luxury mb-3 text-sm font-semibold text-[#D4AF37]">
              {t.jathagam.planetaryTable}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">கோள்</th>
                    <th className="py-2">இராசி</th>
                    <th className="py-2">பாகை</th>
                    <th className="py-2">பாதம்</th>
                    <th className="py-2">நட்சத்திரம் (பாதம்)</th>
                    <th className="py-2">நிலை</th>
                    <th className="py-2">கதி</th>
                    <th className="py-2">ஷட்பலம்</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {activeChart.planets.map((p) => (
                    <tr key={p.planet}>
                      <td className="py-2 font-semibold text-[#FBF8F1]">{toTamilPlanet(p.planet)}</td>
                      <td className="py-2">{p.signTamil}</td>
                      <td className="py-2 font-mono text-[#D4AF37]">{p.degreeFormatted}</td>
                      <td className="py-2">பாதம் {p.houseNumber}</td>
                      <td className="py-2">{toTamilNakshatra(p.nakshatra)} ({p.pada})</td>
                      <td className="py-2">{toTamilDignity(p.dignity)}</td>
                      <td className="py-2">
                        {p.isRetrograde && <span className="mr-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">வக்ரம்</span>}
                        {p.isCombust && <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">அஸ்தங்கம்</span>}
                        {!p.isRetrograde && !p.isCombust && <span className="text-[#C9C0AE]">நேர்கதி</span>}
                      </td>
                      <td className="py-2 font-mono">{p.shadbalaRupas} ரூ</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* DASHA & BHUKTI */}
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="font-serif-luxury mb-3 text-sm font-semibold text-[#D4AF37]">
              {t.jathagam.dashaTitle}
            </h2>
            <div className="mb-3 flex flex-wrap gap-2">
              {activeChart.dashas.map((d, idx) => (
                <button
                  key={d.planet}
                  onClick={() => setSelectedDashaIdx(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedDashaIdx === idx ? 'bg-[#D4AF37] text-[#070B16]' : 'border border-[#D4AF37]/25 bg-[#070B16] text-[#EAE2D0]'
                  }`}
                >
                  {d.tamilName || toTamilPlanet(d.planet)} ({d.startDate.slice(0, 4)}–{d.endDate.slice(0, 4)})
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeChart.dashas[selectedDashaIdx]?.bhuktis.map((b) => (
                <div key={b.planet} className="rounded-lg border border-[#D4AF37]/20 bg-[#070B16] p-3 text-xs">
                  <div className="font-semibold text-[#D4AF37]">
                    {toTamilPlanet(activeChart.dashas[selectedDashaIdx].planet)} – {toTamilPlanet(b.planet)} புக்தி
                  </div>
                  <div className="text-[11px] text-[#C9C0AE]">
                    {b.startDate} முதல் {b.endDate} வரை
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI CHAT INSIDE JATHAGAM */}
          <AiChatWidget module="jathagam" activeChart={activeChart} activeChartId={activeChartId} language={language} />
        </>
      )}

      <PdfGalleryModal
        open={galleryModalOpen}
        pdfBlob={galleryPdfBlob}
        chartName={activeChart?.input.name || 'jathagam'}
        onClose={() => setGalleryModalOpen(false)}
      />
    </div>
  );
};
