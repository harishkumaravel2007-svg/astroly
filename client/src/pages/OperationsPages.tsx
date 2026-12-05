import React, { useState } from 'react';
import { toTamilNakshatra, toTamilPlanet, toTamilRasi } from '../i18n/tamilLabels';
import { apiRequest } from '../services/api';
import { CalculationMethod, JathagamData, LocationPreset, PanchangamData } from '../types/astro';

const RASIS_LIST = [
  'மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி',
  'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்',
];

const DIR_TA: Record<string, string> = {
  North: 'வடக்கு',
  East: 'கிழக்கு',
  South: 'தெற்கு',
  West: 'மேற்கு',
  'North-East': 'வடகிழக்கு (ஈசானியம்)',
  'South-East': 'தென்கிழக்கு (அக்னி)',
  'South-West': 'தென்மேற்கு (நிருதி)',
  'North-West': 'வடமேற்கு (வாயு)',
  Square: 'சதுரம்',
  Rectangle: 'செவ்வகம்',
  Irregular: 'ஒழுங்கற்ற வடிவம்',
};

export const DashaBhuktiPage: React.FC<{ activeChart: JathagamData | null }> = ({ activeChart }) => {
  const [mIdx, setMIdx] = useState(0);
  const [bIdx, setBIdx] = useState(0);

  if (!activeChart) {
    return <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-6 text-sm text-[#C9C0AE]">முதலில் ஒரு ஜாதகத்தைக் கணிக்கவும் அல்லது தேர்ந்தெடுக்கவும்.</div>;
  }
  const md = activeChart.dashas[mIdx];
  const bh = md?.bhuktis[bIdx];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">தசா, புக்தி & அந்தரம் ({activeChart.input.name})</h1>
        <p className="text-xs text-[#C9C0AE]">120-ஆண்டு விம்சோத்தரி சுழற்சி • ஜென்ம நட்சத்திரம்: {toTamilNakshatra(activeChart.panchangamAtBirth.nakshatra)}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4">
          <div className="mb-2 text-xs font-semibold text-[#D4AF37]">1. மகா தசை</div>
          <div className="space-y-1.5">
            {activeChart.dashas.map((d, idx) => (
              <button
                key={d.planet}
                onClick={() => { setMIdx(idx); setBIdx(0); }}
                className={`flex w-full justify-between rounded-lg px-3 py-2 text-xs ${mIdx === idx ? 'bg-[#D4AF37] font-semibold text-[#070B16]' : 'bg-[#070B16] text-[#EAE2D0]'}`}
              >
                <span>{d.tamilName || toTamilPlanet(d.planet)}</span>
                <span>{d.startDate.slice(0, 4)}–{d.endDate.slice(0, 4)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4">
          <div className="mb-2 text-xs font-semibold text-[#D4AF37]">2. புக்தி ({toTamilPlanet(md.planet)})</div>
          <div className="space-y-1.5">
            {md.bhuktis.map((b, idx) => (
              <button
                key={b.planet}
                onClick={() => setBIdx(idx)}
                className={`flex w-full justify-between rounded-lg px-3 py-2 text-xs ${bIdx === idx ? 'bg-[#D4AF37] font-semibold text-[#070B16]' : 'bg-[#070B16] text-[#EAE2D0]'}`}
              >
                <span>{toTamilPlanet(b.planet)}</span>
                <span>{b.startDate} → {b.endDate}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-4">
          <div className="mb-2 text-xs font-semibold text-[#D4AF37]">3. அந்தரம் ({toTamilPlanet(md.planet)}–{toTamilPlanet(bh?.planet)})</div>
          <div className="space-y-1.5">
            {bh?.antaras.map((a) => (
              <div key={a.planet} className="flex justify-between rounded-lg bg-[#070B16] px-3 py-2 text-xs text-[#EAE2D0]">
                <span className="font-semibold text-[#D4AF37]">{toTamilPlanet(a.planet)}</span>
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
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">கோசார பலன்கள்</h1>
        <p className="text-xs text-[#C9C0AE]">
          தற்போதைய {panchangam.calculationMethod === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'} கோசார நிலைகள் • {activeChart ? `${activeChart.input.name} ஜென்ம இராசி (${activeChart.moonSign.tamilName})` : `இன்றைய சந்திர இராசி (${panchangam.moonSign.tamilName})`}
        </p>
      </div>
      <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
              <th className="py-2">கோள்</th><th className="py-2">கோசார இராசி</th><th className="py-2">பாகை</th><th className="py-2">ஜென்ம இராசியிலிருந்து பாவம்</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/10">
            {panchangam.planetaryPositions.map((p) => {
              const tSign = Math.floor(p.siderealLongitude / 30);
              const houseFromMoon = ((tSign - natalMoonIdx + 12) % 12) + 1;
              return (
                <tr key={p.planet}>
                  <td className="py-2 font-semibold text-[#FBF8F1]">{toTamilPlanet(p.planet)}</td>
                  <td className="py-2">{p.signTamil}</td>
                  <td className="py-2 font-mono text-[#D4AF37]">{p.degreeFormatted}</td>
                  <td className="py-2 font-semibold">சந்திரனிலிருந்து {houseFromMoon}-ம் இடம்</td>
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
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">சுப முகூர்த்தம் கண்டறிதல்</h1>
          <p className="text-xs text-[#C9C0AE]">சுப திதி, நட்சத்திரம் மற்றும் வார அடிப்படையில் முகூர்த்த நாட்கள்</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <select value={eventType} onChange={(e) => setEventType(e.target.value as any)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]">
            <option value="Marriage">திருமணம்</option>
            <option value="Grihapravesam">கிரகப்பிரவேசம்</option>
            <option value="Business">தொழில் தொடக்கம்</option>
            <option value="Naming">பெயர் சூட்டு விழா</option>
          </select>
          <select value={method} onChange={(e) => setMethod(e.target.value as CalculationMethod)} className="rounded-lg border border-[#D4AF37]/25 bg-[#121B31] px-3 py-1.5 text-xs text-[#D4AF37]">
            <option value="VAKYA">வாக்கியம்</option>
            <option value="DRIK">திருக்கணிதம்</option>
          </select>
          <button onClick={search} disabled={loading} className="rounded-lg bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#070B16]">
            {loading ? 'தேடப்படுகிறது...' : 'நாட்களைக் காண்க'}
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
                <th className="py-2">தேதி</th><th className="py-2">தமிழ் தேதி</th><th className="py-2">நட்சத்திரம்</th><th className="py-2">பொருத்தம்</th><th className="py-2">நேரக் குறிப்புகள்</th>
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
  const [question, setQuestion] = useState('புதிய தொழில் கூட்டாண்மை வெற்றியடையுமா?');
  const [arudhaNumber, setArudhaNumber] = useState(27);
  const [method] = useState<CalculationMethod>('VAKYA');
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
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">பிரசன்னம்</h1>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input value={question} onChange={(e) => setQuestion(e.target.value)} className="md:col-span-2 rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <input type="number" min={1} max={108} value={arudhaNumber} onChange={(e) => setArudhaNumber(Number(e.target.value))} placeholder="ஆருட எண் (1-108)" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">பிரசன்னம் கணி ({method === 'VAKYA' ? 'வாக்கியம்' : 'திருக்கணிதம்'})</button>
        </div>
      </form>
      {res && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 text-xs space-y-2">
          <div className="text-sm font-semibold text-[#D4AF37]">{res.indication}</div>
          <div>உதய இலக்கினம்: <strong>{toTamilRasi(res.udayaLagna)}</strong> • ஆருட இராசி: <strong>{toTamilRasi(res.arudhaRasi)}</strong> (பாவம் {res.arudhaHouseFromUdaya})</div>
          <p className="text-[#EAE2D0]">{res.interpretation}</p>
        </div>
      )}
    </div>
  );
};

export const AshtakavargaPage: React.FC<{ activeChart: JathagamData | null }> = ({ activeChart }) => {
  if (!activeChart) return <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-6 text-sm text-[#C9C0AE]">முதலில் ஒரு ஜாதகத்தைக் கணிக்கவும் அல்லது தேர்ந்தெடுக்கவும்.</div>;
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">அஷ்டவர்க்கம் & சர்வாஷ்டவர்க்கம் ({activeChart.input.name})</h1>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {activeChart.ashtakavarga.sarvashtakavarga.map((val, idx) => (
          <div key={idx} className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-3 text-center">
            <div className="text-xs text-[#C9C0AE]">{RASIS_LIST[idx]}</div>
            <div className={`mt-1 text-xl font-bold ${val >= 28 ? 'text-emerald-400' : 'text-[#D4AF37]'}`}>{val}</div>
            <div className="text-[10px] text-[#C9C0AE]">பரல்கள்</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const YogaDoshaPage: React.FC<{ activeChart: JathagamData | null }> = ({ activeChart }) => {
  if (!activeChart) return <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-6 text-sm text-[#C9C0AE]">முதலில் ஒரு ஜாதகத்தைக் கணிக்கவும் அல்லது தேர்ந்தெடுக்கவும்.</div>;
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-3">
        <h2 className="font-serif-luxury text-lg font-bold text-[#D4AF37]">யோகங்கள்</h2>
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
        <h2 className="font-serif-luxury text-lg font-bold text-[#D4AF37]">தோஷங்கள்</h2>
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
  const [fullName, setFullName] = useState('திருவள்ளுவர்');
  const [birthDate, setBirthDate] = useState('1994-06-15');
  const [res, setRes] = useState<any>(null);

  const calc = async (e: React.FormEvent) => {
    e.preventDefault();
    setRes(await apiRequest('/specialized/numerology', { method: 'POST', body: JSON.stringify({ fullName, birthDate }) }));
  };

  return (
    <div className="space-y-5">
      <form onSubmit={calc} className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-3">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">எண் கணிதம்</h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="முழுப் பெயர்" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]" />
          <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">எண் கணிதம் கணி</button>
        </div>
      </form>
      {res && (
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 text-xs sm:grid-cols-4">
          <div><span className="text-[#C9C0AE]">உயிர் எண்:</span><div className="text-lg font-bold text-[#D4AF37]">{res.birthNumber}</div></div>
          <div><span className="text-[#C9C0AE]">விதி எண்:</span><div className="text-lg font-bold text-[#D4AF37]">{res.destinyNumber}</div></div>
          <div><span className="text-[#C9C0AE]">பெயர் எண்:</span><div className="text-lg font-bold text-[#FBF8F1]">{res.nameCompound} → {res.nameSingle}</div></div>
          <div><span className="text-[#C9C0AE]">அதிபதி கோள்:</span><div className="font-semibold text-[#FBF8F1]">{res.rulingPlanetTamil || toTamilPlanet(res.rulingPlanet)}</div></div>
          <div className="col-span-2 sm:col-span-4 text-[#EAE2D0]">{res.compatibilityNote} • அதிர்ஷ்ட நிறங்கள்: {res.luckyColors.join(', ')} • அதிர்ஷ்ட நாட்கள்: {res.luckyDays.join(', ')}</div>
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
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">வாஸ்து சாஸ்திர ஆய்வு</h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <select value={facing} onChange={(e) => setFacing(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['North', 'East', 'South', 'West'].map((d) => <option key={d} value={d}>திசை: {DIR_TA[d]}</option>)}
          </select>
          <select value={plotShape} onChange={(e) => setPlotShape(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['Square', 'Rectangle', 'Irregular'].map((d) => <option key={d} value={d}>மனை: {DIR_TA[d]}</option>)}
          </select>
          <select value={mainDoorDir} onChange={(e) => setMainDoorDir(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['North', 'East', 'North-East', 'South', 'West'].map((d) => <option key={d} value={d}>தலைவாசல்: {DIR_TA[d]}</option>)}
          </select>
          <select value={kitchenDir} onChange={(e) => setKitchenDir(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['South-East', 'North-West', 'North-East', 'South-West'].map((d) => <option key={d} value={d}>சமையலறை: {DIR_TA[d]}</option>)}
          </select>
          <select value={masterBedDir} onChange={(e) => setMasterBedDir(e.target.value)} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-2.5 py-2 text-xs text-[#FBF8F1]">
            {['South-West', 'South', 'West', 'North-East'].map((d) => <option key={d} value={d}>படுக்கையறை: {DIR_TA[d]}</option>)}
          </select>
          <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">வாஸ்து ஆய்வு செய்</button>
        </div>
      </form>
      {res && (
        <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-2 text-xs">
          <div className="text-sm font-bold text-[#D4AF37]">{res.overallAssessment} ({res.auspiciousCount}/{res.totalChecks} பொருத்தம்)</div>
          {res.checks.map((c: any) => (
            <div key={c.element} className="flex justify-between rounded-lg bg-[#070B16] p-3">
              <div><strong className="text-[#FBF8F1]">{c.element}</strong> ({DIR_TA[c.placed] || c.placed}) — <span className="text-[#C9C0AE]">{c.note}</span></div>
              <span className={c.status === 'Auspicious' ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                {c.status === 'Auspicious' ? 'சுபம்' : 'கவனம் தேவை'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
