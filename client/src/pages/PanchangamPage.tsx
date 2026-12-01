import React, { useState } from 'react';
import { Download, Printer, RefreshCw, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';
import { AppLanguage, CalculationMethod, LocationPreset, PanchangamData } from '../types/astro';

interface Props {
  panchangam: PanchangamData | null;
  locations: LocationPreset[];
  language: AppLanguage;
  onRefresh: (date: string, loc: LocationPreset, method: CalculationMethod) => void;
}

export const PanchangamPage: React.FC<Props> = ({ panchangam, locations, language, onRefresh }) => {
  const [tab, setTab] = useState<'daily' | 'monthly' | 'annual'>('daily');
  const [date, setDate] = useState(panchangam?.date || new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<CalculationMethod>(panchangam?.calculationMethod || 'VAKYA');
  const [selectedLocName, setSelectedLocName] = useState(panchangam?.locationName || 'Chennai, India');
  const [monthlyDays, setMonthlyDays] = useState<PanchangamData[]>([]);
  const [annualObs, setAnnualObs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const currentLoc = locations.find((l) => l.name === selectedLocName) || locations[0] || {
    name: 'Chennai, India',
    latitude: 13.0827,
    longitude: 80.2707,
    timezone: 'Asia/Kolkata',
  };

  const handleLoadDaily = () => {
    onRefresh(date, currentLoc, method);
  };

  const handleLoadMonthly = async () => {
    setLoading(true);
    try {
      const [y, m] = date.split('-').map(Number);
      const res = await apiRequest<{ days: PanchangamData[] }>('/panchangam/monthly', {
        method: 'POST',
        body: JSON.stringify({
          year: y,
          month: m,
          locationName: currentLoc.name,
          latitude: currentLoc.latitude,
          longitude: currentLoc.longitude,
          timezone: currentLoc.timezone,
          method,
        }),
      });
      setMonthlyDays(res.days);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadAnnual = async () => {
    setLoading(true);
    try {
      const y = Number(date.split('-')[0]);
      const res = await apiRequest<{ observances: any[] }>('/panchangam/annual', {
        method: 'POST',
        body: JSON.stringify({
          year: y,
          locationName: currentLoc.name,
          latitude: currentLoc.latitude,
          longitude: currentLoc.longitude,
          timezone: currentLoc.timezone,
          method,
        }),
      });
      setAnnualObs(res.observances);
    } finally {
      setLoading(false);
    }
  };

  const handleExportPdf = async () => {
    if (!panchangam) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ report: { storagePath: string } }>('/reports/pdf', {
        method: 'POST',
        body: JSON.stringify({
          reportType: 'PANCHANGAM',
          language,
          title: `Panchangam ${panchangam.date} (${panchangam.calculationMethod})`,
          payload: panchangam,
        }),
      });
      setPdfUrl(res.report.storagePath);
      window.open(res.report.storagePath, '_blank');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222]/90 p-5">
        <div>
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
            Vakya Panchangam (வாக்கிய பஞ்சாங்கம்)
          </h1>
          <p className="text-xs text-[#C9C0AE]">
            Primary: Vakya Tradition (Surya Siddhanta / Vakyakarana) • Separate Drik Ganitha Engine
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
          />
          <select
            value={selectedLocName}
            onChange={(e) => setSelectedLocName(e.target.value)}
            className="rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
          >
            {locations.map((l) => (
              <option key={l.name} value={l.name}>
                {l.name}
              </option>
            ))}
          </select>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as CalculationMethod)}
            className="rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs font-semibold text-[#D4AF37]"
          >
            <option value="VAKYA">Vakya Panchangam (Primary)</option>
            <option value="DRIK">Drik Ganitha (Astronomical)</option>
          </select>
          <button
            onClick={handleLoadDaily}
            className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Calculate
          </button>
          <button
            onClick={handleExportPdf}
            disabled={loading}
            className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
          >
            <Download className="h-3.5 w-3.5 text-[#D4AF37]" /> PDF
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
          >
            <Printer className="h-3.5 w-3.5 text-[#D4AF37]" /> Print
          </button>
        </div>
      </div>

      {pdfUrl && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-300">
          PDF Generated & Saved:{' '}
          <a href={pdfUrl} target="_blank" rel="noreferrer" className="underline">
            Open PDF
          </a>
        </div>
      )}

      {/* TABS */}
      <div className="flex gap-2">
        {[
          { k: 'daily', label: 'Daily Panchangam' },
          { k: 'monthly', label: 'Monthly Panchangam' },
          { k: 'annual', label: 'Annual Festivals & Observances' },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => {
              setTab(t.k as any);
              if (t.k === 'monthly' && monthlyDays.length === 0) handleLoadMonthly();
              if (t.k === 'annual' && annualObs.length === 0) handleLoadAnnual();
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              tab === t.k ? 'bg-[#D4AF37] text-[#070B16]' : 'border border-[#D4AF37]/25 bg-[#0B1222] text-[#C9C0AE]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'daily' && panchangam && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">Tamil Calendar</div>
              <div className="mt-2 space-y-1 text-[#EAE2D0]">
                <div>Year: <strong>{panchangam.tamilYear.en} ({panchangam.tamilYear.ta})</strong></div>
                <div>Month: <strong>{panchangam.tamilMonth.en} ({panchangam.tamilMonth.ta})</strong></div>
                <div>Day: <strong>{panchangam.tamilDay}</strong></div>
                <div>Paksham: <strong>{panchangam.paksham}</strong></div>
              </div>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">Pancha-Angas (5 Limbs)</div>
              <div className="mt-2 space-y-1 text-[#EAE2D0]">
                <div>Varam: <strong>{panchangam.varam.en} / {panchangam.varam.ta}</strong></div>
                <div>Tithi: <strong>{panchangam.tithi.name}</strong></div>
                <div>Nakshatram: <strong>{panchangam.nakshatram.name} ({panchangam.nakshatram.tamilName})</strong></div>
                <div>Yogam: <strong>{panchangam.yogam.name}</strong> • Karanam: <strong>{panchangam.karanam.name}</strong></div>
              </div>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">Auspicious & Inauspicious Windows</div>
              <div className="mt-2 space-y-1 text-[#EAE2D0]">
                <div>Rahu Kalam: <strong className="text-rose-300">{panchangam.rahuKalam}</strong></div>
                <div>Yamagandam: <strong className="text-rose-300">{panchangam.yamagandam}</strong></div>
                <div>Kuligai: <strong className="text-emerald-300">{panchangam.kuligai}</strong></div>
                <div>Abhijit: <strong className="text-emerald-300">{panchangam.abhijitMuhurtham}</strong></div>
              </div>
            </div>
          </div>

          {/* Discrepancy Report */}
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
              <AlertCircle className="h-4 w-4" />
              Vakya vs Drik Calculation Discrepancy Report (Transparent Audit)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">Metric</th>
                    <th className="py-2">Vakya Tradition</th>
                    <th className="py-2">Drik Ganitha</th>
                    <th className="py-2">Delta</th>
                    <th className="py-2">Reference Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {panchangam.discrepancyReport.map((d, i) => (
                    <tr key={i}>
                      <td className="py-2 font-semibold text-[#FBF8F1]">{d.metric}</td>
                      <td className="py-2 text-[#D4AF37]">{d.vakyaValue}</td>
                      <td className="py-2 text-[#EAE2D0]">{d.drikValue}</td>
                      <td className="py-2 font-mono text-xs">{d.deltaDegrees !== undefined ? `${d.deltaDegrees}°` : '—'}</td>
                      <td className="py-2 text-[#C9C0AE]">{d.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'monthly' && (
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#D4AF37]">Monthly Panchangam ({date.slice(0, 7)})</h3>
            <button onClick={handleLoadMonthly} className="rounded bg-[#D4AF37] px-3 py-1 text-xs font-semibold text-[#070B16]">
              Reload Month
            </button>
          </div>
          {loading ? (
            <div className="text-xs text-[#D4AF37]">Calculating month...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">Date</th>
                    <th className="py-2">Tamil Date</th>
                    <th className="py-2">Varam</th>
                    <th className="py-2">Tithi</th>
                    <th className="py-2">Nakshatram</th>
                    <th className="py-2">Observances</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {monthlyDays.map((d) => (
                    <tr key={d.date}>
                      <td className="py-2 font-medium text-[#FBF8F1]">{d.date}</td>
                      <td className="py-2 text-[#D4AF37]">{d.tamilMonth.en} {d.tamilDay}</td>
                      <td className="py-2">{d.varam.en}</td>
                      <td className="py-2">{d.tithi.name}</td>
                      <td className="py-2">{d.nakshatram.name}</td>
                      <td className="py-2 text-emerald-300">{d.observances.join(', ') || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'annual' && (
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#D4AF37]">
              Annual Amavasai, Pournami, Ekadashi, Pradosham & Festivals ({date.slice(0, 4)})
            </h3>
            <button onClick={handleLoadAnnual} className="rounded bg-[#D4AF37] px-3 py-1 text-xs font-semibold text-[#070B16]">
              Reload Year
            </button>
          </div>
          <div className="max-h-[480px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                  <th className="py-2">Date</th>
                  <th className="py-2">Tamil Date</th>
                  <th className="py-2">Nakshatram</th>
                  <th className="py-2">Observance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/10">
                {annualObs.map((o, i) => (
                  <tr key={i}>
                    <td className="py-2 font-medium text-[#FBF8F1]">{o.date}</td>
                    <td className="py-2 text-[#D4AF37]">{o.tamilDate}</td>
                    <td className="py-2">{o.nakshatram}</td>
                    <td className="py-2 text-emerald-300">{o.events.join(' • ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
