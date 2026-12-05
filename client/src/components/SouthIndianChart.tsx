import React, { useState } from 'react';
import { JathagamData } from '../types/astro';
import { toTamilDignity, toTamilNakshatra, toTamilPlanet } from '../i18n/tamilLabels';
import { X } from 'lucide-react';

const RASI_NAMES = [
  { en: 'Mesha', ta: 'மேஷம்' },
  { en: 'Rishabha', ta: 'ரிஷபம்' },
  { en: 'Mithuna', ta: 'மிதுனம்' },
  { en: 'Kataka', ta: 'கடகம்' },
  { en: 'Simha', ta: 'சிம்மம்' },
  { en: 'Kanya', ta: 'கன்னி' },
  { en: 'Thula', ta: 'துலாம்' },
  { en: 'Vrischika', ta: 'விருச்சிகம்' },
  { en: 'Dhanus', ta: 'தனுசு' },
  { en: 'Makara', ta: 'மகரம்' },
  { en: 'Kumbha', ta: 'கும்பம்' },
  { en: 'Meena', ta: 'மீனம்' },
];

const PLANET_SHORT: Record<string, string> = {
  Sun: 'சூ',
  Moon: 'சந்',
  Mars: 'செ',
  Mercury: 'பு',
  Jupiter: 'கு',
  Venus: 'சு',
  Saturn: 'சனி',
  Rahu: 'ரா',
  Ketu: 'கே',
  Lagna: 'ல',
};

// 4x4 grid positions for South Indian Chart
const GRID_SLOTS: Array<{ sign: number | null }> = [
  { sign: 11 }, { sign: 0 }, { sign: 1 }, { sign: 2 },
  { sign: 10 }, { sign: null }, { sign: null }, { sign: 3 },
  { sign: 9 }, { sign: null }, { sign: null }, { sign: 4 },
  { sign: 8 }, { sign: 7 }, { sign: 6 }, { sign: 5 },
];

interface Props {
  title: string;
  subtitle?: string;
  entries: Array<{ planet: string; signIndex: number }>;
  lagnaSignIndex?: number;
  chart?: JathagamData;
}

export const SouthIndianChart: React.FC<Props> = ({ title, subtitle, entries, lagnaSignIndex, chart }) => {
  const [selectedSign, setSelectedSign] = useState<number | null>(null);
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);

  const selectedHouseInfo =
    selectedSign !== null && chart ? chart.houses.find((h) => h.signIndex === selectedSign) : null;
  const selectedPlanetInfo =
    selectedPlanet && chart ? chart.planets.find((p) => p.planet === selectedPlanet) : null;

  return (
    <div className="relative rounded-xl border border-[#D4AF37]/30 bg-[#0B1222]/90 p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="font-serif-luxury text-sm font-semibold tracking-wider text-[#D4AF37]">{title}</h3>
          {subtitle && <p className="text-xs text-[#C9C0AE]">{subtitle}</p>}
        </div>
        <span className="text-[11px] text-[#C9C0AE]/70">இராசி அல்லது கோளைத் தேர்ந்தெடுக்கவும்</span>
      </div>

      <div className="relative mx-auto grid aspect-square max-w-[360px] grid-cols-4 grid-rows-4 border border-[#D4AF37]/50 bg-[#070B16]">
        {GRID_SLOTS.map((slot, idx) => {
          if (slot.sign === null) {
            return <div key={idx} className="border border-transparent" />;
          }
          const signIdx = slot.sign;
          const isLagna = lagnaSignIndex === signIdx;
          const signItems = entries.filter((e) => e.signIndex === signIdx);

          return (
            <button
              key={signIdx}
              type="button"
              onClick={() => {
                setSelectedSign(signIdx);
                setSelectedPlanet(null);
              }}
              className={`group flex flex-col items-start justify-start border border-[#D4AF37]/25 p-1.5 text-left transition hover:bg-[#D4AF37]/10 ${
                isLagna ? 'bg-[#D4AF37]/15 ring-1 ring-inset ring-[#D4AF37]/60' : ''
              }`}
            >
              <span className="text-[10px] font-medium text-[#D4AF37]/80">
                {RASI_NAMES[signIdx].ta}
              </span>
              <div className="mt-1 flex flex-wrap gap-1">
                {signItems.map((item) => (
                  <span
                    key={item.planet}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlanet(item.planet);
                      setSelectedSign(signIdx);
                    }}
                    className={`rounded px-1 py-0.5 text-[10px] font-semibold transition ${
                      item.planet === 'Lagna'
                        ? 'bg-[#D4AF37] text-[#070B16]'
                        : 'bg-[#17233D] text-[#FBF8F1] hover:bg-[#D4AF37]/30'
                    }`}
                  >
                    {PLANET_SHORT[item.planet] || item.planet}
                  </span>
                ))}
              </div>
            </button>
          );
        })}

        {/* Center label overlay */}
        <div className="pointer-events-none absolute inset-[25%] flex flex-col items-center justify-center border border-[#D4AF37]/30 bg-[#0B1222]/95 p-2 text-center">
          <span className="font-serif-luxury text-xs font-bold tracking-wider text-[#D4AF37]">{title}</span>
          <span className="mt-1 text-[10px] text-[#C9C0AE]">வாக்கிய ஆஸ்ட்ரோ</span>
        </div>
      </div>

      {/* Interactive Interpretation Popover */}
      {(selectedHouseInfo || selectedPlanetInfo) && (
        <div className="mt-3 rounded-lg border border-[#D4AF37]/40 bg-[#121B31] p-3 text-xs text-[#FBF8F1]">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-semibold text-[#D4AF37]">
              {selectedPlanetInfo
                ? `${toTamilPlanet(selectedPlanetInfo.planet)} • ${RASI_NAMES[selectedPlanetInfo.signIndex]?.ta || selectedPlanetInfo.signName} (பாவம் ${selectedPlanetInfo.houseNumber})`
                : selectedHouseInfo
                ? `பாவம் ${selectedHouseInfo.houseNumber} • ${selectedHouseInfo.signTamil}`
                : RASI_NAMES[selectedSign!]?.ta}
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedSign(null);
                setSelectedPlanet(null);
              }}
              className="text-[#C9C0AE] hover:text-[#FBF8F1]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {selectedPlanetInfo ? (
            <div className="space-y-1 text-[#EAE2D0]">
              <p>
                பாகை: {selectedPlanetInfo.degreeFormatted} • நட்சத்திரம்: {toTamilNakshatra(selectedPlanetInfo.nakshatra)} (பாதம்{' '}
                {selectedPlanetInfo.pada})
              </p>
              <p>
                நிலை: <strong>{toTamilDignity(selectedPlanetInfo.dignity)}</strong> • ஷட்பலம்:{' '}
                {selectedPlanetInfo.shadbalaRupas} ரூபம் {selectedPlanetInfo.isRetrograde ? '• வக்ரம்' : ''}
                {selectedPlanetInfo.isCombust ? '• அஸ்தங்கம்' : ''}
              </p>
              <p>பார்வை வீடுகள்: {selectedPlanetInfo.aspectsHouses.map((h) => `பாவம் ${h}`).join(', ')}</p>
            </div>
          ) : (
            selectedHouseInfo && <p className="text-[#EAE2D0]">{selectedHouseInfo.analysis}</p>
          )}
        </div>
      )}
    </div>
  );
};
