import React from 'react';
import {
  Sun, Sunset, Moon, MapPin, Calendar, Clock, AlertTriangle, Sparkles, Users, FileText
} from 'lucide-react';
import { JathagamData, ModuleKey, PanchangamData } from '../types/astro';

interface Props {
  panchangam: PanchangamData | null;
  recentCustomers: any[];
  recentCharts: Array<{ id: string; customerName: string; nakshatra: string; calculationMethod: string; createdAt: string; chartData: JathagamData }>;
  onNavigate: (m: ModuleKey) => void;
  onSelectChart: (chart: JathagamData, chartId: string) => void;
}

export const DashboardPage: React.FC<Props> = ({
  panchangam,
  recentCustomers,
  recentCharts,
  onNavigate,
  onSelectChart,
}) => {
  if (!panchangam) {
    return <div className="p-8 text-center text-sm text-[#D4AF37]">Loading Vakya Panchangam Dashboard...</div>;
  }

  const cards12 = [
    { label: '1. Tithi (திதி)', value: panchangam.tithi.name, sub: `${panchangam.tithi.percentElapsed}% elapsed` },
    { label: '2. Varam (வாரம்)', value: `${panchangam.varam.en}`, sub: `${panchangam.varam.ta} • Lord ${panchangam.varam.lord}` },
    { label: '3. Nakshatram (நட்சத்திரம்)', value: `${panchangam.nakshatram.name} (${panchangam.nakshatram.tamilName})`, sub: `Pada ${panchangam.nakshatram.pada} • ${panchangam.nakshatram.percentElapsed}%` },
    { label: '4. Yogam (யோகம்)', value: panchangam.yogam.name, sub: 'Nitya Yoga' },
    { label: '5. Karanam (கரணம்)', value: panchangam.karanam.name, sub: 'Half-Tithi' },
    { label: '6. Chandrashtamam', value: `${panchangam.chandrashtamam.rasiName}`, sub: panchangam.chandrashtamam.tamilName },
    { label: '7. Rahu Kalam (ராகு காலம்)', value: panchangam.rahuKalam, sub: 'Inauspicious', tone: 'warn' },
    { label: '8. Yamagandam (எமகண்டம்)', value: panchangam.yamagandam, sub: 'Inauspicious', tone: 'warn' },
    { label: '9. Kuligai (குளிகை)', value: panchangam.kuligai, sub: 'Favorable for growth', tone: 'good' },
    { label: '10. Abhijit Muhurtham', value: panchangam.abhijitMuhurtham, sub: 'Midday Auspicious', tone: 'good' },
    { label: '11. Durmuhurtham', value: panchangam.durmuhurtham, sub: 'Avoid new starts', tone: 'warn' },
    { label: '12. Amrita Kalam', value: panchangam.amritaKalam, sub: 'Nectarine Window', tone: 'good' },
  ];

  return (
    <div className="space-y-6">
      {/* TOP HERO SECTION */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#0D1528] via-[#0B1222] to-[#141E36] p-6 shadow-2xl">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-5">
            <img
              src="/images/thiruvalluvar-portrait.jpg"
              alt="Thiruvalluvar"
              className="h-24 w-24 shrink-0 rounded-full border-2 border-[#D4AF37] object-cover shadow-xl"
            />
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-0.5 text-[11px] font-semibold tracking-wider text-[#D4AF37]">
                {panchangam.traditionLabel}
              </div>
              <h1 className="font-serif-luxury mt-2 text-2xl font-bold tracking-wide text-[#FBF8F1] md:text-3xl">
                VAKYA ASTRO <span className="text-[#D4AF37]">– Professional Edition</span>
              </h1>
              <p className="mt-1 text-xs text-[#C9C0AE]">Ancient Wisdom. Intelligent Astrology.</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#EAE2D0]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {panchangam.date}
                </span>
                <span className="text-[#D4AF37]">•</span>
                <span className="font-semibold text-[#D4AF37]">
                  {panchangam.tamilYear.en} ({panchangam.tamilYear.ta}) • {panchangam.tamilMonth.en} ({panchangam.tamilMonth.ta}) {panchangam.tamilDay}
                </span>
                <span className="text-[#D4AF37]">•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {panchangam.locationName}
                </span>
              </div>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto">
            {[
              { label: 'Sunrise', val: panchangam.sunrise, icon: Sun },
              { label: 'Sunset', val: panchangam.sunset, icon: Sunset },
              { label: 'Moonrise', val: panchangam.moonrise, icon: Moon },
              { label: 'Moonset', val: panchangam.moonset, icon: Clock },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.label} className="rounded-xl border border-[#D4AF37]/25 bg-[#070B16]/80 px-3.5 py-2.5 text-center">
                  <Icon className="mx-auto h-4 w-4 text-[#D4AF37]" />
                  <div className="mt-1 text-[10px] uppercase tracking-wider text-[#C9C0AE]">{t.label}</div>
                  <div className="mt-0.5 text-xs font-semibold text-[#FBF8F1]">{t.val}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Additional Solar/Lunar Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#D4AF37]/20 pt-4 text-xs sm:grid-cols-5">
          <div>
            <span className="text-[#C9C0AE]">Tamil Month:</span>{' '}
            <strong className="text-[#FBF8F1]">{panchangam.tamilMonth.en} ({panchangam.tamilMonth.ta})</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">Tamil Year:</span>{' '}
            <strong className="text-[#FBF8F1]">{panchangam.tamilYear.en} ({panchangam.tamilYear.ta})</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">Paksham:</span>{' '}
            <strong className="text-[#FBF8F1]">{panchangam.paksham}</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">Moon Sign:</span>{' '}
            <strong className="text-[#D4AF37]">{panchangam.moonSign.name}</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">Sun Sign:</span>{' '}
            <strong className="text-[#FBF8F1]">{panchangam.sunSign.name}</strong>
          </div>
        </div>
      </section>

      {/* 12 DAILY PANCHANGAM CARDS */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif-luxury text-base font-semibold tracking-wider text-[#D4AF37]">
            Daily Panchangam Essentials (தினசரி பஞ்சாங்கம்)
          </h2>
          <button
            onClick={() => onNavigate('panchangam')}
            className="text-xs font-medium text-[#D4AF37] hover:underline"
          >
            Open Full Vakya Panchangam →
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cards12.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border p-3.5 transition hover:border-[#D4AF37]/50 ${
                c.tone === 'warn'
                  ? 'border-amber-500/25 bg-[#16121E]'
                  : c.tone === 'good'
                  ? 'border-emerald-500/25 bg-[#0D1A24]'
                  : 'border-[#D4AF37]/20 bg-[#0B1222]/90'
              }`}
            >
              <div className="text-[11px] font-medium text-[#C9C0AE]">{c.label}</div>
              <div className="mt-1 text-sm font-semibold text-[#FBF8F1]">{c.value}</div>
              <div className="mt-0.5 text-[11px] text-[#D4AF37]/80">{c.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 24-HOUR DAILY TIMELINE */}
      <section className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5">
        <h2 className="font-serif-luxury mb-3 text-sm font-semibold tracking-wider text-[#D4AF37]">
          24-Hour Daily Muhurtham & Kalam Timeline
        </h2>
        <div className="relative mb-4 h-8 w-full overflow-hidden rounded-lg border border-[#D4AF37]/25 bg-[#070B16]">
          {panchangam.timeline.map((slot, idx) => {
            const left = Math.max(0, Math.min(100, (slot.startHour / 24) * 100));
            const width = Math.max(2.5, Math.min(100 - left, ((slot.endHour - slot.startHour) / 24) * 100));
            return (
              <div
                key={idx}
                title={`${slot.label}: ${slot.start} - ${slot.end}`}
                style={{ left: `${left}%`, width: `${width}%` }}
                className={`absolute inset-y-0 ${
                  slot.quality === 'auspicious' ? 'bg-emerald-500/60' : 'bg-rose-500/60'
                }`}
              />
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {panchangam.timeline.map((slot, idx) => (
            <div key={idx} className="flex items-start justify-between rounded-lg border border-[#D4AF37]/15 bg-[#070B16]/80 p-2.5 text-xs">
              <div>
                <div className="font-semibold text-[#FBF8F1]">{slot.label}</div>
                <div className="text-[11px] text-[#C9C0AE]">{slot.description}</div>
              </div>
              <span
                className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold ${
                  slot.quality === 'auspicious'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-rose-500/20 text-rose-300'
                }`}
              >
                {slot.start}–{slot.end}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* PLANETARY POSITIONS + SUMMARY & ALERTS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5 lg:col-span-2">
          <h2 className="font-serif-luxury mb-3 text-sm font-semibold tracking-wider text-[#D4AF37]">
            Today's Planetary Positions ({panchangam.calculationMethod})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                  <th className="py-2">Planet</th>
                  <th className="py-2">Rasi</th>
                  <th className="py-2">Degree</th>
                  <th className="py-2">Nakshatra</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/10">
                {panchangam.planetaryPositions.map((pl) => (
                  <tr key={pl.planet}>
                    <td className="py-2 font-semibold text-[#FBF8F1]">{pl.planet}</td>
                    <td className="py-2 text-[#EAE2D0]">{pl.signName} ({pl.signTamil})</td>
                    <td className="py-2 font-mono text-[#D4AF37]">{pl.degreeFormatted}</td>
                    <td className="py-2 text-[#EAE2D0]">{pl.nakshatra} (P{pl.pada})</td>
                    <td className="py-2">
                      {pl.isRetrograde ? (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">Retro</span>
                      ) : (
                        <span className="text-[10px] text-[#C9C0AE]">Direct</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <Sparkles className="h-4 w-4" /> Today's Summary & Observances
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#EAE2D0]">
              {panchangam.tamilYear.en} {panchangam.tamilMonth.en} {panchangam.tamilDay} • {panchangam.paksham}. Moon transits{' '}
              <strong>{panchangam.moonSign.name}</strong> in <strong>{panchangam.nakshatram.name}</strong>.
            </p>
            {panchangam.observances.length > 0 ? (
              <ul className="mt-2 space-y-1 text-xs text-emerald-300">
                {panchangam.observances.map((o, i) => (
                  <li key={i}>• {o}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#C9C0AE]">Standard Nitya Panchangam day; Abhijit Muhurtham favorable.</p>
            )}
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <AlertTriangle className="h-4 w-4" /> Transit & Chandrashtamam Alert
            </div>
            <p className="mt-2 text-xs text-[#EAE2D0]">
              Chandrashtamam today for <strong>{panchangam.chandrashtamam.rasiName}</strong> (
              {panchangam.chandrashtamam.tamilName}) natives.
            </p>
          </div>
        </div>
      </div>

      {/* RECENT CUSTOMERS & RECENT HOROSCOPES */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Users className="h-4 w-4" /> Recent Customer Records
            </h3>
            <button onClick={() => onNavigate('customers')} className="text-xs text-[#D4AF37] hover:underline">
              View All
            </button>
          </div>
          <div className="space-y-2">
            {recentCustomers.slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#D4AF37]/15 bg-[#070B16] p-2.5 text-xs">
                <div>
                  <div className="font-semibold text-[#FBF8F1]">{c.fullName}</div>
                  <div className="text-[11px] text-[#C9C0AE]">{c.phone || c.email || 'No contact'}</div>
                </div>
                <span className="text-[10px] text-[#D4AF37]">{c.charts?.length || 0} Charts</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <FileText className="h-4 w-4" /> Recently Generated Horoscopes
            </h3>
            <button onClick={() => onNavigate('jathagam')} className="text-xs text-[#D4AF37] hover:underline">
              New Jathagam
            </button>
          </div>
          <div className="space-y-2">
            {recentCharts.slice(0, 4).map((ch) => (
              <button
                key={ch.id}
                onClick={() => {
                  onSelectChart(ch.chartData, ch.id);
                  onNavigate('jathagam');
                }}
                className="flex w-full items-center justify-between rounded-lg border border-[#D4AF37]/15 bg-[#070B16] p-2.5 text-left text-xs transition hover:border-[#D4AF37]/50"
              >
                <div>
                  <div className="font-semibold text-[#FBF8F1]">{ch.customerName}</div>
                  <div className="text-[11px] text-[#C9C0AE]">{ch.nakshatra}</div>
                </div>
                <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                  {ch.calculationMethod}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
