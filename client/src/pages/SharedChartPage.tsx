import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { SouthIndianChart } from '../components/SouthIndianChart';
import { toTamilDignity, toTamilLocation, toTamilMonth, toTamilNakshatra, toTamilPlanet, toTamilRasi } from '../i18n/tamilLabels';
import { apiRequest } from '../services/api';
import { JathagamData } from '../types/astro';

interface SharedChartPageProps {
  token: string;
  onGoLogin: () => void;
}

export const SharedChartPage: React.FC<SharedChartPageProps> = ({ token, onGoLogin }) => {
  const [chart, setChart] = useState<JathagamData | null>(null);
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest<{ chart: JathagamData; expiresAt: string }>(`/public/share/${encodeURIComponent(token)}`)
      .then((res) => {
        setChart(res.chart);
        setExpiresAt(res.expiresAt);
      })
      .catch((err: any) => {
        setError(err?.message || 'இந்தப் பகிர்வு இணைப்பு செல்லுபடியாகாதது அல்லது காலாவதியானது.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-[#070B16] px-4 py-6 text-[#FBF8F1]">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#8E6B1E] text-[#070B16]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif-luxury text-lg font-bold text-[#D4AF37]">
                வாக்கிய அஸ்ட்ரோ – பகிரப்பட்ட ஜாதகம் (பார்வை மட்டும்)
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                பாதுகாப்பான படிக்க-மட்டுமான இணைப்பு • உள்நுழைவு விவரங்கள் பாதுகாக்கப்பட்டுள்ளன
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoLogin}
            className="flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#121B31] px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#070B16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> முகப்பு / உள்நுழைவு
          </button>
        </div>

        {loading && (
          <div className="rounded-2xl border border-[#D4AF37]/20 bg-[#0B1222] p-8 text-center text-sm text-[#D4AF37]">
            பகிரப்பட்ட ஜாதக விவரங்கள் ஏற்றப்படுகின்றன...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-500/40 bg-red-950/30 p-6 text-center text-sm text-red-200">
            {error}
          </div>
        )}

        {!loading && chart && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 md:grid-cols-4">
                <div>
                  <span className="text-[#C9C0AE]">பெயர்: </span>
                  <span className="font-semibold text-[#FBF8F1]">{chart.input.name}</span>
                </div>
                <div>
                  <span className="text-[#C9C0AE]">பிறந்த தேதி & நேரம்: </span>
                  <span className="font-semibold text-[#FBF8F1]">{chart.input.birthDate} • {chart.input.birthTime}</span>
                </div>
                <div>
                  <span className="text-[#C9C0AE]">பிறந்த இடம்: </span>
                  <span className="font-semibold text-[#FBF8F1]">{toTamilLocation(chart.input.birthPlace)}</span>
                </div>
                <div>
                  <span className="text-[#C9C0AE]">லக்னம் / ராசி: </span>
                  <span className="font-semibold text-[#D4AF37]">
                    {toTamilRasi(chart.lagna?.signName)} / {toTamilRasi(chart.moonSign?.name)}
                  </span>
                </div>
              </div>
              {chart.panchangamAtBirth && (
                <div className="mt-3 border-t border-[#D4AF37]/15 pt-3 text-xs text-[#C9C0AE]">
                  நட்சத்திரம்: <span className="text-[#FBF8F1]">{toTamilNakshatra(chart.panchangamAtBirth.nakshatra)} (பாதம் {chart.panchangamAtBirth.nakshatraPada})</span> •
                  தமிழ் மாதம்: <span className="text-[#FBF8F1]">{toTamilMonth(chart.panchangamAtBirth.tamilMonth)}</span>
                  {expiresAt ? ` • இணைப்பு காலாவதி: ${new Date(expiresAt).toLocaleDateString('ta-IN')}` : ''}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SouthIndianChart
                title="இராசி கட்டம்"
                subtitle="விளக்கம் காண எந்தவொரு பாவம் அல்லது கோளையும் அழுத்தவும்"
                entries={[
                  { planet: 'Lagna', signIndex: chart.lagna.signIndex },
                  ...chart.planets.map((p) => ({ planet: p.planet, signIndex: p.signIndex })),
                ]}
                lagnaSignIndex={chart.lagna.signIndex}
                chart={chart}
              />
              <SouthIndianChart
                title="நவாம்ச கட்டம்"
                subtitle="வர்க்க கிரக நிலை"
                entries={chart.divisionalCharts?.D9 || []}
                lagnaSignIndex={chart.divisionalCharts?.D9?.find((x) => x.planet === 'Lagna')?.signIndex}
                chart={chart}
              />
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
              <h2 className="mb-3 font-serif-luxury text-base font-semibold text-[#D4AF37]">கிரக நிலைகள்</h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#D4AF37]/25 text-[#D4AF37]">
                    <th className="py-2 pr-3">கோள்</th>
                    <th className="py-2 pr-3">இராசி</th>
                    <th className="py-2 pr-3">பாகை</th>
                    <th className="py-2 pr-3">பாதம்</th>
                    <th className="py-2 pr-3">நட்சத்திரம் (பாதம்)</th>
                    <th className="py-2 pr-3">நிலை</th>
                  </tr>
                </thead>
                <tbody>
                  {chart.planets.map((p) => (
                    <tr key={p.planet} className="border-b border-[#D4AF37]/10 text-[#EAE2D0]">
                      <td className="py-2 pr-3 font-semibold text-[#FBF8F1]">{toTamilPlanet(p.planet)}</td>
                      <td className="py-2 pr-3">{p.signTamil}</td>
                      <td className="py-2 pr-3 font-mono">{p.degreeFormatted}</td>
                      <td className="py-2 pr-3">பாதம் {p.pada}</td>
                      <td className="py-2 pr-3">{toTamilNakshatra(p.nakshatra)} ({p.pada})</td>
                      <td className="py-2 pr-3">{toTamilDignity(p.dignity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
