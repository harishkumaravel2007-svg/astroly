import React, { useState } from 'react';
import { Download, Printer, RefreshCw, AlertCircle } from 'lucide-react';
import { getT } from '../i18n/translations';
import { extractTamilTerm, toTamilLocation, toTamilPaksham } from '../i18n/tamilLabels';
import { apiRequest, openProtectedPdf } from '../services/api';
import { AppLanguage, CalculationMethod, LocationPreset, PanchangamData } from '../types/astro';

interface Props {
  panchangam: PanchangamData | null;
  locations: LocationPreset[];
  language: AppLanguage;
  onRefresh: (date: string, loc: LocationPreset, method: CalculationMethod) => void;
}

export const PanchangamPage: React.FC<Props> = ({ panchangam, locations, language, onRefresh }) => {
  const t = getT(language);
  const [tab, setTab] = useState<'daily' | 'monthly' | 'annual'>('daily');
  const [date, setDate] = useState(panchangam?.date || new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<CalculationMethod>(panchangam?.calculationMethod || 'VAKYA');
  const [selectedLocName, setSelectedLocName] = useState(panchangam?.locationName || 'Chennai, India');
  const [monthlyDays, setMonthlyDays] = useState<PanchangamData[]>([]);
  const [annualObs, setAnnualObs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [prokeralaRef, setProkeralaRef] = useState<any>(null);
  const [prokeralaErr, setProkeralaErr] = useState<string | null>(null);

  const handleLoadProkeralaRef = async () => {
    setProkeralaErr(null);
    try {
      const res = await apiRequest('/prokerala/panchang', {
        method: 'POST',
        body: JSON.stringify({
          date,
          latitude: currentLoc.latitude,
          longitude: currentLoc.longitude,
          timezone: currentLoc.timezone,
          la: language === 'ta' ? 'ta' : 'en',
        }),
      });
      setProkeralaRef(res);
    } catch (err: any) {
      setProkeralaErr(err.message || 'Prokerala reference unavailable');
    }
  };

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
      await openProtectedPdf(res.report.storagePath);
      setPdfUrl(res.report.storagePath);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222]/90 p-5">
        <div>
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
            {t.panchangam.title}
          </h1>
          <p className="text-xs text-[#C9C0AE]">
            {t.panchangam.subtitle}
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
                {toTamilLocation(l.name)}
              </option>
            ))}
          </select>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as CalculationMethod)}
            className="rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs font-semibold text-[#D4AF37]"
          >
            <option value="VAKYA">{t.common.vakyaLabel}</option>
            <option value="DRIK">{t.common.drikLabel}</option>
          </select>
          <button
            onClick={handleLoadDaily}
            className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> {t.common.calculate}
          </button>
          <button
            onClick={handleExportPdf}
            disabled={loading}
            className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
          >
            <Download className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.exportPdf}
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]"
          >
            <Printer className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.print}
          </button>
        </div>
      </div>

      {pdfUrl && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-300">
          ஆவணம் உருவாக்கப்பட்டுச் சேமிக்கப்பட்டது:{' '}
          <a href={pdfUrl} target="_blank" rel="noreferrer" className="underline">
            ஆவணத்தைத் திற
          </a>
        </div>
      )}

      {/* TABS */}
      <div className="flex gap-2">
        {[
          { k: 'daily', label: t.panchangam.dailyTab },
          { k: 'monthly', label: t.panchangam.monthlyTab },
          { k: 'annual', label: t.panchangam.annualTab },
        ].map((tabItem) => (
          <button
            key={tabItem.k}
            onClick={() => {
              setTab(tabItem.k as any);
              if (tabItem.k === 'monthly' && monthlyDays.length === 0) handleLoadMonthly();
              if (tabItem.k === 'annual' && annualObs.length === 0) handleLoadAnnual();
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              tab === tabItem.k ? 'bg-[#D4AF37] text-[#070B16]' : 'border border-[#D4AF37]/25 bg-[#0B1222] text-[#C9C0AE]'
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {tab === 'daily' && panchangam && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">{t.panchangam.tamilCalendar}</div>
              <div className="mt-2 space-y-1 text-[#EAE2D0]">
                <div>ஆண்டு: <strong>{panchangam.tamilYear.ta}</strong></div>
                <div>மாதம்: <strong>{panchangam.tamilMonth.ta}</strong></div>
                <div>தேதி: <strong>{panchangam.tamilDay}</strong></div>
                <div>பக்ஷம்: <strong>{toTamilPaksham(panchangam.paksham)}</strong></div>
              </div>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">{t.panchangam.panchaAngas}</div>
              <div className="mt-2 space-y-1 text-[#EAE2D0]">
                <div>வாரம்: <strong>{panchangam.varam.ta}</strong></div>
                <div>திதி: <strong>{extractTamilTerm(panchangam.tithi.name)}</strong></div>
                <div>நட்சத்திரம்: <strong>{panchangam.nakshatram.tamilName}</strong></div>
                <div>யோகம்: <strong>{extractTamilTerm(panchangam.yogam.name)}</strong> • கரணம்: <strong>{extractTamilTerm(panchangam.karanam.name)}</strong></div>
              </div>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">{t.panchangam.auspiciousWindows}</div>
              <div className="mt-2 space-y-1 text-[#EAE2D0]">
                <div>இராகு காலம்: <strong className="text-rose-300">{panchangam.rahuKalam}</strong></div>
                <div>எமகண்டம்: <strong className="text-rose-300">{panchangam.yamagandam}</strong></div>
                <div>குளிகை: <strong className="text-emerald-300">{panchangam.kuligai}</strong></div>
                <div>அபிஜித்: <strong className="text-emerald-300">{panchangam.abhijitMuhurtham}</strong></div>
              </div>
            </div>
          </div>

          {/* Discrepancy Report */}
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
                <AlertCircle className="h-4 w-4" />
                {t.panchangam.discrepancyTitle}
              </div>
              <button
                type="button"
                onClick={handleLoadProkeralaRef}
                className="rounded-lg border border-[#D4AF37]/35 bg-[#121B31] px-3 py-1 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10"
              >
                வெளிப்புற ஒப்பீட்டுத் தரவைப் பார்
              </button>
            </div>
            {prokeralaErr && <div className="mb-2 text-xs text-amber-300">{prokeralaErr}</div>}
            {prokeralaRef && (
              <div className="mb-3 rounded-lg border border-[#D4AF37]/25 bg-[#070B16] p-3 text-xs text-[#EAE2D0]">
                <strong className="text-[#D4AF37]">வெளிப்புற ஒப்பீட்டுத் தரவு ({prokeralaRef.ayanamsa}):</strong>{' '}
                {prokeralaRef.disclaimer}
                <pre className="mt-1 max-h-32 overflow-auto text-[10px] text-[#C9C0AE]">
                  {JSON.stringify(prokeralaRef.raw?.data || prokeralaRef.raw, null, 2).slice(0, 600)}
                </pre>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">அளவீடு</th>
                    <th className="py-2">வாக்கிய முறை</th>
                    <th className="py-2">திருக்கணிதம்</th>
                    <th className="py-2">வேறுபாடு</th>
                    <th className="py-2">குறிப்பு</th>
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
            <h3 className="text-sm font-semibold text-[#D4AF37]">{t.panchangam.monthlyTab} ({date.slice(0, 7)})</h3>
            <button onClick={handleLoadMonthly} className="rounded bg-[#D4AF37] px-3 py-1 text-xs font-semibold text-[#070B16]">
              {t.panchangam.reloadMonth}
            </button>
          </div>
          {loading ? (
            <div className="text-xs text-[#D4AF37]">{t.common.calculating}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">தேதி</th>
                    <th className="py-2">தமிழ் தேதி</th>
                    <th className="py-2">வாரம்</th>
                    <th className="py-2">திதி</th>
                    <th className="py-2">நட்சத்திரம்</th>
                    <th className="py-2">விசேஷங்கள்</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {monthlyDays.map((d) => (
                    <tr key={d.date}>
                      <td className="py-2 font-medium text-[#FBF8F1]">{d.date}</td>
                      <td className="py-2 text-[#D4AF37]">{d.tamilMonth.ta} {d.tamilDay}</td>
                      <td className="py-2">{d.varam.ta}</td>
                      <td className="py-2">{extractTamilTerm(d.tithi.name)}</td>
                      <td className="py-2">{d.nakshatram.tamilName}</td>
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
              வருடாந்திர அமாவாசை, பௌர்ணமி, ஏகாதசி, பிரதோஷம் & பண்டிகைகள் ({date.slice(0, 4)})
            </h3>
            <button onClick={handleLoadAnnual} className="rounded bg-[#D4AF37] px-3 py-1 text-xs font-semibold text-[#070B16]">
              {t.panchangam.reloadYear}
            </button>
          </div>
          <div className="max-h-[480px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                  <th className="py-2">தேதி</th>
                  <th className="py-2">தமிழ் தேதி</th>
                  <th className="py-2">நட்சத்திரம்</th>
                  <th className="py-2">விசேஷம்</th>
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
