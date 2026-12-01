import React, { useState } from 'react';
import { apiRequest } from '../services/api';
import { CalculationMethod, JathagamData, LocationPreset, PanchangamData } from '../types/astro';

const RASIS_LIST = [
  'Mesha', 'Rishabha', 'Mithuna', 'Kataka', 'Simha', 'Kanya',
  'Thula', 'Vrischika', 'Dhanus', 'Makara', 'Kumbha', 'Meena',
];

export const DashaBhuktiPage: React.FC<{ activeChart: JathagamData | null }> = ({ activeChart }) => {
  const [mIdx, setMIdx] = useState(0);
  const [bIdx, setBIdx] = useState(0);

  if (!activeChart) {
    return <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-6 text-sm text-[#C9C0AE]">Generate or select a Jathagam first.</div>;
  }
  const md = activeChart.dashas[mIdx];
  const bh = md?.bhuktis[bIdx];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Dasha, Bhukti & Antara Explorer ({activeChart.input.name})</h1>
        <p className="text-xs text-[#C9C0AE]">120-Year Vimshottari Cycle • Birth Star: {activeChart.panchangamAtBirth.nakshatra}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4">
          <div className="mb-2 text-xs font-semibold text-[#D4AF37]">1. Maha Dasha</div>
          <div className="space-y-1.5">
            {activeChart.dashas.map((d, idx) => (
              <button
                key={d.planet}
                onClick={() => { setMIdx(idx); setBIdx(0); }}
                className={`flex w-full justify-between rounded-lg px-3 py-2 text-xs ${mIdx === idx ? 'bg-[#D4AF37] font-semibold text-[#070B16]' : 'bg-[#070B16] text-[#EAE2D0]'}`}
              >
                <span>{d.planet} ({d.tamilName})</span>
                <span>{d.startDate.slice(0, 4)}–{d.endDate.slice(0, 4)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4">
          <div className="mb-2 text-xs font-semibold text-[#D4AF37]">2. Bhukti ({md.planet})</div>
          <div className="space-y-1.5">
            {md.bhuktis.map((b, idx) => (
              <button
                key={b.planet}
                onClick={() => setBIdx(idx)}
                className={`flex w-full justify-between rounded-lg px-3 py-2 text-xs ${bIdx === idx ? 'bg-[#D4AF37] font-semibold text-[#070B16]' : 'bg-[#070B16] text-[#EAE2D0]'}`}
              >
                <span>{b.planet}</span>
                <span>{b.startDate} → {b.endDate}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4">
          <div className="mb-2 text-xs font-semibold text-[#D4AF37]">3. Antara ({md.planet}–{bh?.planet})</div>
          <div className="space-y-1.5">
            {bh?.antaras.map((a) => (
              <div key={a.planet} className="flex justify-between rounded-lg bg-[#070B16] px-3 py-2 text-xs text-[#EAE2D0]">
                <span className="font-semibold text-[#D4AF37]">{a.planet}</span>
                <span>{a.startDate} → {a.endDate}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const TransitPage: React.FC<{ panchangam: PanchangamData | null; activeChart: JathagamData | null }> = ({ panchangam, activeChart }) => {
  if (!panchangam) return null;
  const natalMoonIdx = activeChart?.moonSign.index ?? panchangam.moonSign.index;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Transit / Gochara (கோசார பலன்கள்)</h1>
        <p className="text-xs text-[#C9C0AE]">
          Current {panchangam.calculationMethod} Planetary Transits relative to {activeChart ? `${activeChart.input.name}'s Janma Rasi (${activeChart.moonSign.name})` : `Today's Moon Sign (${panchangam.moonSign.name})`}
        </p>
      </div>
      <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
              <th className="py-2">Planet</th><th className="py-2">Transit Sign</th><th className="py-2">Degree</th><th className="py-2">House from Janma Rasi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/10">
            {panchangam.planetaryPositions.map((p) => {
              const tSign = Math.floor(p.siderealLongitude / 30);
              const houseFromMoon = ((tSign - natalMoonIdx + 12) % 12) + 1;
              return (
                <tr key={p.planet}>
                  <td className="py-2 font-semibold text-[#FBF8F1]">{p.planet}</td>
                  <td className="py-2">{p.signName} ({p.signTamil})</td>
                  <td className="py-2 font-mono text-[#D4AF37]">{p.degreeFormatted}</td>
                  <td className="py-2 font-semibold">House {houseFromMoon} from Moon</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const MuhurthamPage: React.FC<{ locations: LocationPreset[] }> = ({ locations }) => {
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [eventType, setEventType] = useState<'Marriage' | 'Grihapravesam' | 'Business' | 'Naming'>('Marriage');
  const [method, setMethod] = useState<CalculationMethod>('VAKYA');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const search = async () => {
    setLoading(true);
    try {
      const loc = locations[0] || { name: 'Chennai, India', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata' };
      const res = await apiRequest<{ muhurthams: any[] }>('/specialized/muhurtham', {
        method: 'POST',
        body: JSON.stringify({
          startDate, daysCount: 45, eventType,
          locationName: loc.name, latitude: loc.latitude, longitude: loc.longitude, timezone: loc.timezone, method,
        }),
      });
      setResults(res.muhurthams);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <div>
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Muhurtham Finder (சுப முகூர்த்தம்)</h1>
          <p className="text-xs text-[#C9C0AE]">Screens auspicious Tithi, Nakshatram & Varam windows</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <select value={eventType} onChange={(e) => setEventType(e.target.value as any)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]">
            <option value="Marriage">Marriage (திருமணம்)</option>
            <option value="Grihapravesam">Grihapravesam (கிரகப்பிரவேசம்)</option>
            <option value="Business">Business Launch</option>
            <option value="Naming">Naming Ceremony</option>
          </select>
          <select value={method} onChange={(e) => setMethod(e.target.value as CalculationMethod)} className="rounded-lg border border-[#D4AF37]/25 bg-[#121B31] px-3 py-1.5 text-xs text-[#D4AF37]">
            <option value="VAKYA">Vakya</option>
            <option value="DRIK">Drik</option>
          </select>
          <button onClick={search} disabled={loading} className="rounded-lg bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#070B16]">
            {loading ? 'Searching...' : 'Find Dates'}
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                <th className="py-2">Date</th><th className="py-2">Tamil Date</th><th className="py-2">Nakshatram</th><th className="py-2">Suitability</th><th className="py-2">Timing Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/10">
              {results.map((r) => (
                <tr key={r.date}>
                  <td className="py-2 font-semibold text-[#FBF8F1]">{r.date} ({r.varam})</td>
                  <td className="py-2 text-[#D4AF37]">{r.tamilDate}</td>
                  <td className="py-2">{r.nakshatram}</td>
                  <td className="py-2 text-emerald-300">{r.suitability}</td>
                  <td className="py-2 text-[#C9C0AE]">{r.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const PrasannamPage: React.FC = () => {
  const [question, setQuestion] = useState('Will the upcoming business partnership prosper?');
  const [arudhaNumber, setArudhaNumber] = useState(27);
  const [method, setMethod] = useState<CalculationMethod>('VAKYA');
  const [res, setRes] = useState<any>(null);

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await apiRequest('/specialized/prasannam', {
      method: 'POST',
      body: JSON.stringify({ question, arudhaNumber: Number(arudhaNumber), method }),
    });
    setRes(data);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={run} className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-3">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Prasannam / Horary (பிரசன்னம்)</h1>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input value={question} onChange={(e) => setQuestion(e.target.value)} className="md:col-span-2 rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <input type="number" min={1} max={108} value={arudhaNumber} onChange={(e) => setArudhaNumber(Number(e.target.value))} placeholder="Arudha (1-108)" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">Cast Prasannam ({method})</button>
        </div>
      </form>
      {res && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 text-xs space-y-2">
          <div className="text-sm font-semibold text-[#D4AF37]">{res.indication}</div>
          <div>Udaya Lagna: <strong>{res.udayaLagna}</strong> • Arudha Rasi: <strong>{res.arudhaRasi}</strong> (House {res.arudhaHouseFromUdaya})</div>
          <p className="text-[#EAE2D0]">{res.interpretation}</p>
        </div>
      )}
    </div>
  );
};

export const AshtakavargaPage: React.FC<{ activeChart: JathagamData | null }> = ({ activeChart }) => {
  if (!activeChart) return <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-6 text-sm text-[#C9C0AE]">Generate or select a Jathagam first.</div>;
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Ashtakavarga & Sarvashtakavarga ({activeChart.input.name})</h1>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {activeChart.ashtakavarga.sarvashtakavarga.map((val, idx) => (
          <div key={idx} className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-3 text-center">
            <div className="text-xs text-[#C9C0AE]">{RASIS_LIST[idx]}</div>
            <div className={`mt-1 text-xl font-bold ${val >= 28 ? 'text-emerald-400' : 'text-[#D4AF37]'}`}>{val}</div>
            <div className="text-[10px] text-[#C9C0AE]">Bindus</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const YogaDoshaPage: React.FC<{ activeChart: JathagamData | null }> = ({ activeChart }) => {
  if (!activeChart) return <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-6 text-sm text-[#C9C0AE]">Generate or select a Jathagam first.</div>;
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-3">
        <h2 className="font-serif-luxury text-lg font-bold text-[#D4AF37]">Yogas (யோகங்கள்)</h2>
        {activeChart.yogas.map((y) => (
          <div key={y.name} className="rounded-lg border border-[#D4AF37]/20 bg-[#070B16] p-3 text-xs">
            <div className="flex justify-between font-semibold text-[#FBF8F1]">
              <span>{y.name}</span>
              <span className={y.present ? 'text-emerald-400' : 'text-[#C9C0AE]'}>{y.strength}</span>
            </div>
            <p className="mt-1 text-[#C9C0AE]">{y.description}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-3">
        <h2 className="font-serif-luxury text-lg font-bold text-[#D4AF37]">Doshas (தோஷங்கள்)</h2>
        {activeChart.doshas.map((d) => (
          <div key={d.name} className="rounded-lg border border-[#D4AF37]/20 bg-[#070B16] p-3 text-xs">
            <div className="flex justify-between font-semibold text-[#FBF8F1]">
              <span>{d.name}</span>
              <span className={d.present ? 'text-amber-400' : 'text-emerald-400'}>{d.severity}</span>
            </div>
            <p className="mt-1 text-[#C9C0AE]">{d.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const NumerologyPage: React.FC = () => {
  const [fullName, setFullName] = useState('Thiruvalluvar');
  const [birthDate, setBirthDate] = useState('1994-06-15');
  const [res, setRes] = useState<any>(null);

  const calc = async (e: React.FormEvent) => {
    e.preventDefault();
    setRes(await apiRequest('/specialized/numerology', { method: 'POST', body: JSON.stringify({ fullName, birthDate }) }));
  };

  return (
    <div className="space-y-5">
      <form onSubmit={calc} className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-3">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Vedic & Chaldean Numerology (எண் கணிதம்)</h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">Calculate Numerology</button>
        </div>
      </form>
      {res && (
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 text-xs sm:grid-cols-4">
          <div><span className="text-[#C9C0AE]">Birth Number (உயிர் எண்):</span><div className="text-lg font-bold text-[#D4AF37]">{res.birthNumber}</div></div>
          <div><span className="text-[#C9C0AE]">Destiny Number (விதி எண்):</span><div className="text-lg font-bold text-[#D4AF37]">{res.destinyNumber}</div></div>
          <div><span className="text-[#C9C0AE]">Name Compound:</span><div className="text-lg font-bold text-[#FBF8F1]">{res.nameCompound} → {res.nameSingle}</div></div>
          <div><span className="text-[#C9C0AE]">Ruling Planet:</span><div className="font-semibold text-[#FBF8F1]">{res.rulingPlanet} ({res.rulingPlanetTamil})</div></div>
          <div className="col-span-2 sm:col-span-4 text-[#EAE2D0]">{res.compatibilityNote} • Lucky Colors: {res.luckyColors.join(', ')} • Lucky Days: {res.luckyDays.join(', ')}</div>
        </div>
      )}
    </div>
  );
};

export const VastuPage: React.FC = () => {
  const [facing, setFacing] = useState('East');
  const [plotShape, setPlotShape] = useState('Square');
  const [mainDoorDir, setMainDoorDir] = useState('East');
  const [kitchenDir, setKitchenDir] = useState('South-East');
  const [masterBedDir, setMasterBedDir] = useState('South-West');
  const [res, setRes] = useState<any>(null);

  const evaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setRes(await apiRequest('/specialized/vastu', { method: 'POST', body: JSON.stringify({ facing, plotShape, mainDoorDir, kitchenDir, masterBedDir }) }));
  };

  return (
    <div className="space-y-5">
      <form onSubmit={evaluate} className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-3">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">Vastu Shastra Evaluator (வாஸ்து சாஸ்திரம்)</h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <select value={facing} onChange={(e) => setFacing(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['North', 'East', 'South', 'West'].map((d) => <option key={d} value={d}>Facing: {d}</option>)}
          </select>
          <select value={plotShape} onChange={(e) => setPlotShape(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['Square', 'Rectangle', 'Irregular'].map((d) => <option key={d} value={d}>Plot: {d}</option>)}
          </select>
          <select value={mainDoorDir} onChange={(e) => setMainDoorDir(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['North', 'East', 'North-East', 'South', 'West'].map((d) => <option key={d} value={d}>Door: {d}</option>)}
          </select>
          <select value={kitchenDir} onChange={(e) => setKitchenDir(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['South-East', 'North-West', 'North-East', 'South-West'].map((d) => <option key={d} value={d}>Kitchen: {d}</option>)}
          </select>
          <select value={masterBedDir} onChange={(e) => setMasterBedDir(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['South-West', 'South', 'West', 'North-East'].map((d) => <option key={d} value={d}>Master Bed: {d}</option>)}
          </select>
          <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">Evaluate Vastu</button>
        </div>
      </form>
      {res && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-2 text-xs">
          <div className="text-sm font-bold text-[#D4AF37]">{res.overallAssessment} ({res.auspiciousCount}/{res.totalChecks} Compliant)</div>
          {res.checks.map((c: any) => (
            <div key={c.element} className="flex justify-between rounded-lg bg-[#070B16] p-3">
              <div><strong className="text-[#FBF8F1]">{c.element}</strong> ({c.placed}) — <span className="text-[#C9C0AE]">{c.note}</span></div>
              <span className={c.status === 'Auspicious' ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>{c.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
