import React, { useState } from 'react';
import { Download, HeartHandshake, Printer } from 'lucide-react';
import { getT } from '../i18n/translations';
import { toTamilLocation, toTamilNakshatra } from '../i18n/tamilLabels';
import { apiRequest, openProtectedPdf } from '../services/api';
import { AppLanguage, CalculationMethod, LocationPreset } from '../types/astro';

interface Props {
  locations: LocationPreset[];
  language: AppLanguage;
}

export const MarriagePage: React.FC<Props> = ({ locations, language }) => {
  const t = getT(language);
  const [bride, setBride] = useState({
    name: 'திவ்யா பாரதி',
    birthDate: '1997-05-12',
    birthTime: '09:15:00',
    birthPlace: 'Madurai, India',
    latitude: 9.9252,
    longitude: 78.1198,
    timezone: 'Asia/Kolkata',
  });
  const [groom, setGroom] = useState({
    name: 'கார்த்திக் சுந்தர்',
    birthDate: '1995-08-18',
    birthTime: '06:45:00',
    birthPlace: 'Chennai, India',
    latitude: 13.0827,
    longitude: 80.2707,
    timezone: 'Asia/Kolkata',
  });
  const [method, setMethod] = useState<CalculationMethod>('VAKYA');
  const [result, setResult] = useState<any>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{ result: any; reportId: string | null }>('/marriage/match', {
        method: 'POST',
        body: JSON.stringify({
          bride: { ...bride, gender: 'Female', calculationMethod: method },
          groom: { ...groom, gender: 'Male', calculationMethod: method },
          saveToDatabase: true,
        }),
      });
      setResult(res.result);
      setReportId(res.reportId);
    } finally {
      setLoading(false);
    }
  };

  const handlePdf = async () => {
    if (!result) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ report: { storagePath: string } }>('/reports/pdf', {
        method: 'POST',
        body: JSON.stringify({
          reportType: 'MARRIAGE',
          language,
          title: `Marriage Matching - ${bride.name} & ${groom.name}`,
          marriageReportId: reportId ?? undefined,
          payload: result,
        }),
      });
      await openProtectedPdf(res.report.storagePath);
    } finally {
      setLoading(false);
    }
  };

  const updatePersonPlace = (setter: any, current: any, locName: string) => {
    const found = locations.find((l) => l.name === locName);
    setter({
      ...current,
      birthPlace: locName,
      latitude: found ? found.latitude : current.latitude,
      longitude: found ? found.longitude : current.longitude,
      timezone: found ? found.timezone : current.timezone,
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleMatch} className="no-print rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222]/90 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
              {t.marriage.title}
            </h1>
            <p className="text-xs text-[#C9C0AE]">
              {t.marriage.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as CalculationMethod)}
              className="rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs font-semibold text-[#D4AF37]"
            >
              <option value="VAKYA">{t.common.vakyaLabel}</option>
              <option value="DRIK">{t.common.drikLabel}</option>
            </select>
            {result && (
              <>
                <button type="button" onClick={handlePdf} className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]">
                  <Download className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.exportPdf}
                </button>
                <button type="button" onClick={() => window.print()} className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] px-3 py-1.5 text-xs text-[#FBF8F1]">
                  <Printer className="h-3.5 w-3.5 text-[#D4AF37]" /> {t.common.print}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* BRIDE */}
          <div className="space-y-3 rounded-xl border border-[#D4AF37]/20 bg-[#070B16] p-4">
            <div className="text-xs font-semibold text-[#D4AF37]">{t.marriage.brideDetails}</div>
            <input
              required
              value={bride.name}
              onChange={(e) => setBride({ ...bride, name: e.target.value })}
              placeholder="மணமகள் பெயர்"
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={bride.birthDate}
                onChange={(e) => setBride({ ...bride, birthDate: e.target.value })}
                className="rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
              />
              <input
                type="time"
                step="1"
                required
                value={bride.birthTime}
                onChange={(e) => setBride({ ...bride, birthTime: e.target.value })}
                className="rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
              />
            </div>
            <select
              value={bride.birthPlace}
              onChange={(e) => updatePersonPlace(setBride, bride, e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              {locations.map((l) => (
                <option key={l.name} value={l.name}>{toTamilLocation(l.name)}</option>
              ))}
            </select>
          </div>

          {/* GROOM */}
          <div className="space-y-3 rounded-xl border border-[#D4AF37]/20 bg-[#070B16] p-4">
            <div className="text-xs font-semibold text-[#D4AF37]">{t.marriage.groomDetails}</div>
            <input
              required
              value={groom.name}
              onChange={(e) => setGroom({ ...groom, name: e.target.value })}
              placeholder="மணமகன் பெயர்"
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                value={groom.birthDate}
                onChange={(e) => setGroom({ ...groom, birthDate: e.target.value })}
                className="rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
              />
              <input
                type="time"
                step="1"
                required
                value={groom.birthTime}
                onChange={(e) => setGroom({ ...groom, birthTime: e.target.value })}
                className="rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
              />
            </div>
            <select
              value={groom.birthPlace}
              onChange={(e) => updatePersonPlace(setGroom, groom, e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#0B1222] px-3 py-1.5 text-xs text-[#FBF8F1]"
            >
              {locations.map((l) => (
                <option key={l.name} value={l.name}>{toTamilLocation(l.name)}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-4 flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8860B] px-5 py-2 text-xs font-semibold text-[#070B16]"
        >
          <HeartHandshake className="h-4 w-4" />
          {loading ? t.marriage.evaluating : t.marriage.evaluateBtn}
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[#C9C0AE]">{t.marriage.verdictLabel} ({result.calculationMethod === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'})</div>
                <div className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
                  {result.overallVerdict} (பத்து பொருத்தங்களில் {result.matchedCount} பொருந்தியுள்ளது)
                </div>
              </div>
              <div className="text-xs text-[#EAE2D0]">
                <div>மணமகள்: {toTamilNakshatra(result.brideChart.panchangamAtBirth.nakshatra)} • {result.brideChart.moonSign.tamilName}</div>
                <div>மணமகன்: {toTamilNakshatra(result.groomChart.panchangamAtBirth.nakshatra)} • {result.groomChart.moonSign.tamilName}</div>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#EAE2D0]">{result.summaryNarrative}</p>
            <p className="mt-1 text-[11px] italic text-[#C9C0AE]">{result.disclaimer}</p>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="font-serif-luxury mb-3 text-sm font-semibold text-[#D4AF37]">
              {t.marriage.tenPoruthamTitle}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                    <th className="py-2">பொருத்தம்</th>
                    <th className="py-2">முடிவு</th>
                    <th className="py-2">கணக்கீடு</th>
                    <th className="py-2">விளக்கம் மற்றும் குறிப்புகள்</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10">
                  {result.poruthams.map((p: any) => (
                    <tr key={p.name}>
                      <td className="py-2.5 font-semibold text-[#FBF8F1]">
                        {p.tamilName || p.name}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                            p.result.includes('Match')
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : p.result.includes('Moderate')
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {p.result.includes('Match') ? 'பொருந்துகிறது' : p.result.includes('Moderate') ? 'மிதமான பொருத்தம்' : 'பொருந்தவில்லை'}
                        </span>
                      </td>
                      <td className="py-2.5 text-[#EAE2D0]">{p.calculationDetails}</td>
                      <td className="py-2.5 text-[#C9C0AE]">
                        <div>{p.explanation}</div>
                        <div className="text-[10px] text-[#D4AF37]/80">ஆதாரம்: {p.traditionalReference} • குறிப்பு: {p.caveats}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">{t.marriage.kujaDosham}</div>
              <div className="mt-1 font-medium text-[#FBF8F1]">{result.criticalChecks.kujaDosham.status}</div>
              <p className="mt-1 text-[#C9C0AE]">{result.criticalChecks.kujaDosham.details}</p>
            </div>
            <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4 text-xs">
              <div className="font-semibold text-[#D4AF37]">{t.marriage.seventhHouse}</div>
              <p className="mt-1 text-[#EAE2D0]">{result.criticalChecks.seventhHouseAnalysis}</p>
              <p className="mt-1 text-[#C9C0AE]">{result.criticalChecks.venusJupiterAnalysis}</p>
              <p className="mt-1 text-[#C9C0AE]">{result.criticalChecks.dashaCompatibility}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
