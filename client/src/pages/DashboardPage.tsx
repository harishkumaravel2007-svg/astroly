import React, { useEffect, useState } from 'react';
import {
  Sun, Sunset, Moon, MapPin, Calendar, Clock, AlertTriangle, Sparkles, Users, FileText, HeartHandshake, Compass, CalendarCheck
} from 'lucide-react';
import { getT } from '../i18n/translations';
import { extractTamilTerm, toTamilLocation, toTamilNakshatra, toTamilPaksham, toTamilPlanet } from '../i18n/tamilLabels';
import { apiRequest } from '../services/api';
import { AppLanguage, JathagamData, ModuleKey, PanchangamData } from '../types/astro';

interface Props {
  panchangam: PanchangamData | null;
  recentCustomers: any[];
  recentCharts: Array<{ id: string; customerName: string; nakshatra: string; calculationMethod: string; createdAt: string; chartData: JathagamData }>;
  language: AppLanguage;
  onNavigate: (m: ModuleKey) => void;
  onSelectChart: (chart: JathagamData, chartId: string) => void;
}

export const DashboardPage: React.FC<Props> = ({
  panchangam,
  recentCustomers,
  recentCharts,
  language,
  onNavigate,
  onSelectChart,
}) => {
  const t = getT(language);
  const [muhurthams, setMuhurthams] = useState<any[]>([]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    apiRequest<{ muhurthams: any[] }>('/specialized/muhurtham', {
      method: 'POST',
      body: JSON.stringify({ startDate: today, daysCount: 15, eventType: 'Marriage', method: 'VAKYA' }),
    })
      .then((r) => setMuhurthams((r.muhurthams || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  if (!panchangam) {
    return <div className="p-8 text-center text-sm text-[#D4AF37]">{t.common.loading}</div>;
  }

  const cards12 = [
    { label: t.dashboard.cards[0], value: extractTamilTerm(panchangam.tithi.name), sub: `${panchangam.tithi.percentElapsed}%` },
    { label: t.dashboard.cards[1], value: panchangam.varam.ta, sub: toTamilPlanet(panchangam.varam.lord) },
    { label: t.dashboard.cards[2], value: panchangam.nakshatram.tamilName, sub: `பாதம் ${panchangam.nakshatram.pada} • ${panchangam.nakshatram.percentElapsed}%` },
    { label: t.dashboard.cards[3], value: extractTamilTerm(panchangam.yogam.name), sub: 'நித்திய யோகம்' },
    { label: t.dashboard.cards[4], value: extractTamilTerm(panchangam.karanam.name), sub: 'கரணம்' },
    { label: t.dashboard.cards[5], value: panchangam.chandrashtamam.tamilName, sub: panchangam.chandrashtamam.tamilName },
    { label: t.dashboard.cards[6], value: panchangam.rahuKalam, sub: 'இராகு', tone: 'warn' },
    { label: t.dashboard.cards[7], value: panchangam.yamagandam, sub: 'எமகண்டம்', tone: 'warn' },
    { label: t.dashboard.cards[8], value: panchangam.kuligai, sub: 'குளிகை', tone: 'good' },
    { label: t.dashboard.cards[9], value: panchangam.abhijitMuhurtham, sub: 'அபிஜித்', tone: 'good' },
    { label: t.dashboard.cards[10], value: panchangam.durmuhurtham, sub: 'துர்முகூர்த்தம்', tone: 'warn' },
    { label: t.dashboard.cards[11], value: panchangam.amritaKalam, sub: 'அமிர்தம்', tone: 'good' },
  ];

  return (
    <div className="space-y-6">
      {/* TOP HERO SECTION */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#0D1528] via-[#0B1222] to-[#141E36] p-6 shadow-2xl">
        <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-center gap-5">
            <img
              src="/images/thiruvalluvar-portrait.jpg"
              alt="திருவள்ளுவர்"
              className="h-24 w-24 shrink-0 rounded-full border-2 border-[#D4AF37] object-cover shadow-xl"
            />
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-0.5 text-[11px] font-semibold tracking-wider text-[#D4AF37]">
                {panchangam.calculationMethod === 'VAKYA' ? t.common.vakyaLabel : t.common.drikLabel}
              </div>
              <h1 className="font-serif-luxury mt-2 text-2xl font-bold tracking-wide text-[#FBF8F1] md:text-3xl">
                {t.dashboard.heroTitle}
              </h1>
              <p className="mt-1 text-xs text-[#C9C0AE]">{t.tagline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#EAE2D0]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {panchangam.date}
                </span>
                <span className="text-[#D4AF37]">•</span>
                <span className="font-semibold text-[#D4AF37]">
                  {panchangam.tamilYear.ta} • {panchangam.tamilMonth.ta} {panchangam.tamilDay}
                </span>
                <span className="text-[#D4AF37]">•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {toTamilLocation(panchangam.locationName)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto">
            {[
              { label: t.dashboard.sunrise, val: panchangam.sunrise, icon: Sun },
              { label: t.dashboard.sunset, val: panchangam.sunset, icon: Sunset },
              { label: t.dashboard.moonrise, val: panchangam.moonrise, icon: Moon },
              { label: t.dashboard.moonset, val: panchangam.moonset, icon: Clock },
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
            <span className="text-[#C9C0AE]">{t.dashboard.tamilMonth}:</span>{' '}
            <strong className="text-[#FBF8F1]">{language === 'ta' ? panchangam.tamilMonth.ta : panchangam.tamilMonth.en}</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">{t.dashboard.tamilYear}:</span>{' '}
            <strong className="text-[#FBF8F1]">{language === 'ta' ? panchangam.tamilYear.ta : panchangam.tamilYear.en}</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">{t.dashboard.paksham}:</span>{' '}
            <strong className="text-[#FBF8F1]">{toTamilPaksham(panchangam.paksham)}</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">{t.dashboard.moonSign}:</span>{' '}
            <strong className="text-[#D4AF37]">{language === 'ta' ? panchangam.moonSign.tamilName : panchangam.moonSign.name}</strong>
          </div>
          <div>
            <span className="text-[#C9C0AE]">{t.dashboard.sunSign}:</span>{' '}
            <strong className="text-[#FBF8F1]">{language === 'ta' ? panchangam.sunSign.tamilName : panchangam.sunSign.name}</strong>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS & STUDIO STATISTICS */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-3.5">
          <div className="text-[11px] text-[#C9C0AE]">வாடிக்கையாளர்கள்</div>
          <div className="mt-1 text-xl font-bold text-[#D4AF37]">{recentCustomers.length}</div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-3.5">
          <div className="text-[11px] text-[#C9C0AE]">சேமிக்கப்பட்ட சாதகங்கள்</div>
          <div className="mt-1 text-xl font-bold text-[#FBF8F1]">{recentCharts.length}</div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-3.5">
          <div className="text-[11px] text-[#C9C0AE]">வரவிருக்கும் முகூர்த்தங்கள்</div>
          <div className="mt-1 text-xl font-bold text-emerald-400">{muhurthams.length}</div>
        </div>
        <button onClick={() => onNavigate('jathagam')} className="flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#121B31] p-3.5 text-left text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/15">
          <Sparkles className="h-4 w-4 shrink-0" /> {t.nav.jathagam}
        </button>
        <button onClick={() => onNavigate('marriage')} className="flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#121B31] p-3.5 text-left text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/15">
          <HeartHandshake className="h-4 w-4 shrink-0" /> {t.nav.marriage}
        </button>
        <button onClick={() => onNavigate('predictions')} className="flex items-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#121B31] p-3.5 text-left text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/15">
          <Compass className="h-4 w-4 shrink-0" /> {t.nav.predictions}
        </button>
      </section>

      {/* 12 DAILY PANCHANGAM CARDS */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif-luxury text-base font-semibold tracking-wider text-[#D4AF37]">
            {t.dashboard.dailyEssentials}
          </h2>
          <button
            onClick={() => onNavigate('panchangam')}
            className="text-xs font-medium text-[#D4AF37] hover:underline"
          >
            {t.dashboard.openFullPanchangam} →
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
          {t.dashboard.timelineTitle}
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
            {t.dashboard.planetaryTitle} ({panchangam.calculationMethod === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                  <th className="py-2">கோள்</th>
                  <th className="py-2">இராசி</th>
                  <th className="py-2">பாகை</th>
                  <th className="py-2">நட்சத்திரம்</th>
                  <th className="py-2">நிலை</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/10">
                {panchangam.planetaryPositions.map((pl) => (
                  <tr key={pl.planet}>
                    <td className="py-2 font-semibold text-[#FBF8F1]">{toTamilPlanet(pl.planet)}</td>
                    <td className="py-2 text-[#EAE2D0]">{pl.signTamil}</td>
                    <td className="py-2 font-mono text-[#D4AF37]">{pl.degreeFormatted}</td>
                    <td className="py-2 text-[#EAE2D0]">{toTamilNakshatra(pl.nakshatra)} (பாதம் {pl.pada})</td>
                    <td className="py-2">
                      {pl.isRetrograde ? (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">வக்ரம்</span>
                      ) : (
                        <span className="text-[10px] text-[#C9C0AE]">நேர்கதி</span>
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
              <Sparkles className="h-4 w-4" /> {t.dashboard.summaryTitle}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#EAE2D0]">
              {panchangam.tamilYear.ta} {panchangam.tamilMonth.ta} {panchangam.tamilDay} • {toTamilPaksham(panchangam.paksham)}. சந்திரன்{' '}
              <strong>{panchangam.moonSign.tamilName}</strong> இராசியில் <strong>{panchangam.nakshatram.tamilName}</strong> நட்சத்திரத்தில் சஞ்சரிக்கிறார்.
            </p>
            {panchangam.observances.length > 0 ? (
              <ul className="mt-2 space-y-1 text-xs text-emerald-300">
                {panchangam.observances.map((o, i) => (
                  <li key={i}>• {o}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#C9C0AE]">இயல்பான நித்திய பஞ்சாங்க நாள்; அபிஜித் முகூர்த்தம் சுபமாக உள்ளது.</p>
            )}
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <AlertTriangle className="h-4 w-4" /> {t.dashboard.transitAlertTitle}
            </div>
            <p className="mt-2 text-xs text-[#EAE2D0]">
              இன்று <strong>{panchangam.chandrashtamam.tamilName}</strong> இராசிக்காரர்களுக்குச் சந்திராஷ்டமம்.
            </p>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#D4AF37]">
              <span className="flex items-center gap-1.5"><CalendarCheck className="h-4 w-4" /> வரவிருக்கும் முகூர்த்தங்கள்</span>
              <button onClick={() => onNavigate('muhurtham')} className="text-[11px] hover:underline">{t.dashboard.viewAll}</button>
            </div>
            <div className="mt-2 space-y-1.5 text-xs">
              {muhurthams.map((m) => (
                <div key={m.date} className="flex justify-between rounded bg-[#070B16] px-2.5 py-1.5">
                  <span className="font-medium text-[#FBF8F1]">{m.date}</span>
                  <span className="text-[#D4AF37]">{m.nakshatram.split(' ')[0]}</span>
                </div>
              ))}
              {muhurthams.length === 0 && <div className="text-[#C9C0AE]">{t.common.calculating}</div>}
            </div>
          </div>
        </div>
      </div>

      {/* RECENT CUSTOMERS & RECENT HOROSCOPES */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Users className="h-4 w-4" /> {t.dashboard.recentCustomers}
            </h3>
            <button onClick={() => onNavigate('customers')} className="text-xs text-[#D4AF37] hover:underline">
              {t.dashboard.viewAll}
            </button>
          </div>
          <div className="space-y-2">
            {recentCustomers.slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#D4AF37]/15 bg-[#070B16] p-2.5 text-xs">
                <div>
                  <div className="font-semibold text-[#FBF8F1]">{c.fullName}</div>
                  <div className="text-[11px] text-[#C9C0AE]">{c.phone || c.email || 'தொடர்பு இல்லை'}</div>
                </div>
                <span className="text-[10px] text-[#D4AF37]">{c.charts?.length || 0} சாதகங்கள்</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222]/90 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
              <FileText className="h-4 w-4" /> {t.dashboard.recentHoroscopes}
            </h3>
            <button onClick={() => onNavigate('jathagam')} className="text-xs text-[#D4AF37] hover:underline">
              {t.common.newJathagam}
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
                  <div className="text-[11px] text-[#C9C0AE]">{toTamilNakshatra(ch.nakshatra)}</div>
                </div>
                <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                  {ch.calculationMethod === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
