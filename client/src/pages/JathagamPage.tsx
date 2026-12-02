import React, { useState } from 'react';
import { Download, Printer, Sparkles } from 'lucide-react';
import { AiChatWidget } from '../components/AiChatWidget';
import { SouthIndianChart } from '../components/SouthIndianChart';
import { getT } from '../i18n/translations';
import { apiRequest, openProtectedPdf } from '../services/api';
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
  const [name, setName] = useState(activeChart?.input.name || 'Aravindh Subramanian');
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

  const handlePlaceChange = (locName: string) => {
    setBirthPlace(locName);
    const found = locations.find((l) => l.name === locName);
    if (found) {
      setLatitude(found.latitude);
      setLongitude(found.longitude);
      setTimezone(found.timezone);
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
      setError(err.message || 'Failed to generate Jathagam');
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
          language,
          title: `Jathagam - ${activeChart.input.name}`,
          chartId: activeChartId ?? undefined,
          payload: activeChart,
        }),
      });
      await openProtectedPdf(res.report.storagePath);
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
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handlePdf}
                className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
              >
                <Download className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.exportPdf}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
              >
                <Printer className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.print}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Native Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Date of Birth</label>
            <input
              type="date"
              required
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Exact Birth Time</label>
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
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Birthplace</label>
            <select
              value={birthPlace}
              onChange={(e) => handlePlaceChange(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              {locations.map((l) => (
                <option key={l.name} value={l.name}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Latitude</label>
            <input
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(e) => setLatitude(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Longitude</label>
            <input
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(e) => setLongitude(Number(e.target.value))}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as CalculationMethod)}
              className="w-full rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs font-semibold text-[#D4AF37]"
            >
              <option value="VAKYA">Vakya Panchangam</option>
              <option value="DRIK">Drik Ganitha</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-[#C9C0AE]">Ayanamsa</label>
            <select
              value={ayanamsa}
              onChange={(e) => setAyanamsa(e.target.value as AyanamsaType)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              <option value="VAKYA_TRADITIONAL">Vakya Traditional (54"/yr)</option>
              <option value="LAHIRI">Lahiri (Chitra Paksha)</option>
              <option value="RAMAN">B.V. Raman</option>
              <option value="KP">KP</option>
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
            <div><span className="text-[#C9C0AE]">Native:</span><div className="font-semibold text-[#FBF8F1]">{activeChart.input.name}</div></div>
            <div><span className="text-[#C9C0AE]">Lagna (லக்னம்):</span><div className="font-semibold text-[#D4AF37]">{activeChart.lagna.signName}</div></div>
            <div><span className="text-[#C9C0AE]">Rasi (ராசி):</span><div className="font-semibold text-[#FBF8F1]">{activeChart.moonSign.name}</div></div>
            <div><span className="text-[#C9C0AE]">Nakshatra:</span><div className="font-semibold text-[#FBF8F1]">{activeChart.panchangamAtBirth.nakshatra} (P{activeChart.panchangamAtBirth.nakshatraPada})</div></div>
            <div><span className="text-[#C9C0AE]">Tamil Date:</span><div className="font-semibold text-[#FBF8F1]">{activeChart.panchangamAtBirth.tamilMonth} {activeChart.panchangamAtBirth.tamilDay}</div></div>
            <div><span className="text-[#C9C0AE]">Method:</span><div className="font-semibold text-[#D4AF37]">{activeChart.calculationMethod} ({activeChart.ayanamsaDeg}°)</div></div>
          </div>

          {/* CHARTS ROW: D1 Rasi + Selectable D2..D60 */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SouthIndianChart
              title="RASI CHART (D1)"
              subtitle="Click any house or planet for interpretation"
              entries={[
                { planet: 'Lagna', signIndex: activeChart.lagna.signIndex },
                ...activeChart.planets.map((p) => ({ planet: p.planet, signIndex: p.signIndex })),
              ]}
              lagnaSignIndex={activeChart.lagna.signIndex}
              chart={activeChart}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#D4AF37]">Divisional Chart (Varga D1–D60)</span>
                <select
                  value={selectedVarga}
                  onChange={(e) => setSelectedVarga(e.target.value)}
                  className="rounded-lg border border-[#D4AF37]/30 bg-[#121B31] px-2.5 py-1 text-xs text-[#FBF8F1]"
                >
                  {Object.keys(activeChart.divisionalCharts).map((k) => (
                    <option key={k} value={k}>
                      {k} {k === 'D9' ? '(Navamsa)' : k === 'D10' ? '(Dasamsa)' : k === 'D7' ? '(Saptamsa)' : k === 'D60' ? '(Shashtiamsa)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <SouthIndianChart
                title={`${selectedVarga} CHART`}
                subtitle="Divisional harmonic placement"
                entries={activeChart.divisionalCharts[selectedVarga] || []}
                lagnaSignIndex={activeChart.divisionalCharts[selectedVarga]?.find((x) => x.planet === 'Lagna')?.signIndex}
                chart={activeChart}
              />
            </div>
          </div>

          {/* PLANETARY TABLE */}
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="font-serif-luxury mb-3 text-sm font-semibold text-[#D4AF37]">
              Planetary Positions, Dignity & Shadbala (கிரக நிலைகள்)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">Planet</th>
                    <th className="py-2">Rasi</th>
                    <th className="py-2">Degree</th>
                    <th className="py-2">House</th>
                    <th className="py-2">Nakshatra (Pada)</th>
                    <th className="py-2">Dignity</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Shadbala</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {activeChart.planets.map((p) => (
                    <tr key={p.planet}>
                      <td className="py-2 font-semibold text-[#FBF8F1]">{p.planet}</td>
                      <td className="py-2">{p.signName} ({p.signTamil})</td>
                      <td className="py-2 font-mono text-[#D4AF37]">{p.degreeFormatted}</td>
                      <td className="py-2">H{p.houseNumber}</td>
                      <td className="py-2">{p.nakshatra} ({p.pada})</td>
                      <td className="py-2">{p.dignity}</td>
                      <td className="py-2">
                        {p.isRetrograde && <span className="mr-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">Retro</span>}
                        {p.isCombust && <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">Combust</span>}
                        {!p.isRetrograde && !p.isCombust && <span className="text-[#C9C0AE]">Direct</span>}
                      </td>
                      <td className="py-2 font-mono">{p.shadbalaRupas} R</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* DASHA & BHUKTI */}
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="font-serif-luxury mb-3 text-sm font-semibold text-[#D4AF37]">
              Vimshottari Dasha, Bhukti & Antara (தசா புக்தி அந்தரம்)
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
                  {d.planet} ({d.startDate.slice(0, 4)}–{d.endDate.slice(0, 4)})
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {activeChart.dashas[selectedDashaIdx]?.bhuktis.map((b) => (
                <div key={b.planet} className="rounded-lg border border-[#D4AF37]/20 bg-[#070B16] p-3 text-xs">
                  <div className="font-semibold text-[#D4AF37]">
                    {activeChart.dashas[selectedDashaIdx].planet} – {b.planet} Bhukti
                  </div>
                  <div className="text-[11px] text-[#C9C0AE]">
                    {b.startDate} to {b.endDate}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI CHAT INSIDE JATHAGAM */}
          <AiChatWidget module="jathagam" activeChart={activeChart} activeChartId={activeChartId} language={language} />
        </>
      )}
    </div>
  );
};
