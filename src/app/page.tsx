"use client";

import React, { useMemo, useState } from "react";
import { BirthInput, calculateVakyaJathagam } from "@/lib/vakyaEngine";
import type { GeminiInsightResponse } from "@/lib/geminiInsight";
import { JathagamReport } from "@/components/JathagamReport";
import { Printer, Calculator, MapPin } from "lucide-react";

interface CityPreset {
  label: string;
  placeName: string;
  lat: number;
  lon: number;
  tz: number;
}

const CITY_PRESETS: CityPreset[] = [
  { label: "ஆற்காடு (Arcot)", placeName: "ஆற்காடு (Arcot)", lat: 12.9056, lon: 79.319, tz: 5.5 },
  { label: "சென்னை (Chennai)", placeName: "சென்னை (Chennai)", lat: 13.0827, lon: 80.2707, tz: 5.5 },
  { label: "மதுரை (Madurai)", placeName: "மதுரை (Madurai)", lat: 9.9252, lon: 78.1198, tz: 5.5 },
  { label: "கோயம்புத்தூர் (Coimbatore)", placeName: "கோயம்புத்தூர் (Coimbatore)", lat: 11.0168, lon: 76.9558, tz: 5.5 },
  { label: "திருச்சிராப்பள்ளி (Trichy)", placeName: "திருச்சி (Trichy)", lat: 10.7905, lon: 78.7047, tz: 5.5 },
  { label: "தஞ்சாவூர் (Thanjavur)", placeName: "தஞ்சாவூர் (Thanjavur)", lat: 10.787, lon: 79.1378, tz: 5.5 },
  { label: "திருநெல்வேலி (Tirunelveli)", placeName: "திருநெல்வேலி (Tirunelveli)", lat: 8.7139, lon: 77.7567, tz: 5.5 },
  { label: "சேலம் (Salem)", placeName: "சேலம் (Salem)", lat: 11.6643, lon: 78.146, tz: 5.5 },
  { label: "காஞ்சிபுரம் (Kanchipuram)", placeName: "காஞ்சிபுரம் (Kanchipuram)", lat: 12.8342, lon: 79.7036, tz: 5.5 },
  { label: "யாழ்ப்பாணம் (Jaffna)", placeName: "யாழ்ப்பாணம் (Jaffna)", lat: 9.6615, lon: 80.0255, tz: 5.5 },
  { label: "சிங்கப்பூர் (Singapore)", placeName: "சிங்கப்பூர் (Singapore)", lat: 1.3521, lon: 103.8198, tz: 8.0 },
  { label: "கோலாலம்பூர் (Kuala Lumpur)", placeName: "கோலாலம்பூர் (Kuala Lumpur)", lat: 3.139, lon: 101.6869, tz: 8.0 },
];

export default function HomePage() {
  const [name, setName] = useState("அருண் குமார் (Arun Kumar)");
  const [dateStr, setDateStr] = useState("1995-05-14");
  const [timeStr, setTimeStr] = useState("08:30");
  const [placeName, setPlaceName] = useState("ஆற்காடு (Arcot)");
  const [latitude, setLatitude] = useState(12.9056);
  const [longitude, setLongitude] = useState(79.319);
  const [tzOffset, setTzOffset] = useState(5.5);

  const [submittedInput, setSubmittedInput] = useState<BirthInput>(() => ({
    name: "அருண் குமார் (Arun Kumar)",
    year: 1995,
    month: 5,
    day: 14,
    hour: 8,
    minute: 30,
    placeName: "ஆற்காடு (Arcot)",
    latitude: 12.9056,
    longitude: 79.319,
    tzOffsetHours: 5.5,
  }));

  const [insight, setInsight] = useState<GeminiInsightResponse | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const jathagam = useMemo(() => {
    return calculateVakyaJathagam(submittedInput);
  }, [submittedInput]);

  const handleCitySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const city = CITY_PRESETS.find((c) => c.label === e.target.value);
    if (!city) return;
    setPlaceName(city.placeName);
    setLatitude(city.lat);
    setLongitude(city.lon);
    setTzOffset(city.tz);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const [y, m, d] = dateStr.split("-").map(Number);
    const [hh, mm] = timeStr.split(":").map(Number);
    if (!y || !m || !d) return;

    const nextInput: BirthInput = {
      name: name.trim() || "பெயர் இல்லை",
      year: y,
      month: m,
      day: d,
      hour: Number.isFinite(hh) ? hh : 6,
      minute: Number.isFinite(mm) ? mm : 0,
      placeName: placeName.trim() || "ஆற்காடு",
      latitude: Number(latitude) || 12.9056,
      longitude: Number(longitude) || 79.319,
      tzOffsetHours: Number(tzOffset) || 5.5,
    };

    setInsight(null);
    setSaveNotice(null);
    setSubmittedInput(nextInput);

    try {
      const res = await fetch("/api/jathagam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: nextInput, save: true }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          ok: boolean;
          id?: string;
          persistence?: {
            database: string;
            storage?: { stored: boolean };
          };
        };
        if (json.ok && json.id) {
          const dbMode =
            json.persistence?.database === "postgres" ? "PostgreSQL" : "Local Session";
          const stMode = json.persistence?.storage?.stored ? " + S3 Storage" : "";
          setSaveNotice(
            `ஜாதகம் கணிக்கப்பட்டு சேமிக்கப்பட்டது (${dbMode}${stMode} • ID: ${json.id.slice(0, 8)})`
          );
        }
      }
    } catch {
      // Offline / stateless fallback — deterministic calculation already succeeded
    }
  };

  const handleRequestInsight = async () => {
    setInsightLoading(true);
    try {
      const res = await fetch("/api/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jathagam }),
      });
      const data = (await res.json()) as GeminiInsightResponse;
      setInsight(data);
    } catch {
      setInsight({
        available: false,
        palanTamil: null,
        pariharamTamil: null,
        error: "Unable to reach insight endpoint",
      });
    } finally {
      setInsightLoading(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <main className="min-h-screen py-6 px-3 sm:px-6">
      {/* Control Panel (hidden when printing) */}
      <section className="no-print mx-auto max-w-5xl mb-6 bg-[#fffdf8] border-2 border-[#7c1d1d]/80 rounded-md shadow-md p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8d8c3] pb-3 mb-4">
          <div>
            <h1 className="font-serif-tamil text-xl sm:text-2xl font-bold text-[#7c1d1d]">
              ஆற்காடு வாக்கிய பஞ்சாங்க ஜாதக கணிப்பான்
            </h1>
            <p className="text-xs sm:text-sm text-[#5c3d2e]">
              60 தமிழ் ஆண்டு சுழற்சி • ராசி / நவாம்சம் • பாதசாரம் • 337 பரல் அஷ்டவர்க்கம் • தசா புக்தி PDF
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 bg-[#7c1d1d] hover:bg-[#5c1414] text-white px-4 py-2 rounded font-semibold text-sm shadow transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            PDF பதிவிறக்கம் / அச்சிடு
          </button>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              பெயர் (Name)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              பிறந்த தேதி (Date of Birth)
            </label>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              required
              className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              பிறந்த நேரம் (Birth Time)
            </label>
            <input
              type="time"
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value)}
              required
              className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              ஊர் தேர்வு (City Preset)
            </label>
            <div className="relative">
              <select
                onChange={handleCitySelect}
                defaultValue={CITY_PRESETS[0].label}
                className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
              >
                {CITY_PRESETS.map((c) => (
                  <option key={c.label} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              பிறந்த இடம் (Place Name)
            </label>
            <div className="relative">
              <input
                type="text"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              அட்சரேகை (Latitude °N)
            </label>
            <input
              type="number"
              step="0.0001"
              value={latitude}
              onChange={(e) => setLatitude(parseFloat(e.target.value))}
              className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
              தீர்க்கரேகை (Longitude °E)
            </label>
            <input
              type="number"
              step="0.0001"
              value={longitude}
              onChange={(e) => setLongitude(parseFloat(e.target.value))}
              className="w-full border border-[#c9a87c] rounded px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="w-24">
              <label className="block text-xs font-semibold text-[#5c3d2e] mb-1">
                TZ (Hrs)
              </label>
              <input
                type="number"
                step="0.5"
                value={tzOffset}
                onChange={(e) => setTzOffset(parseFloat(e.target.value))}
                className="w-full border border-[#c9a87c] rounded px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#7c1d1d]/40"
              />
            </div>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#b45309] hover:bg-[#92400e] text-white px-4 py-2 rounded font-semibold shadow transition-colors cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              கணிக்கவும்
            </button>
          </div>
        </form>

        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#6e503c]">
          <MapPin className="w-3.5 h-3.5 text-[#b45309]" />
          <span>
            அனைத்து கணிப்புகளும் உங்கள் உலாவியில் ஆஃப்லைனில் (Arcot Vakya Panchangam) உடனடியாகக்
            கணிக்கப்படுகின்றன.
          </span>
        </div>
      </section>

      {saveNotice && (
        <div className="no-print mx-auto max-w-5xl mb-4 px-4 py-2 rounded bg-[#ecfdf5] border border-[#10b981]/50 text-[#065f46] text-xs font-medium">
          {saveNotice}
        </div>
      )}

      {/* Printable Traditional Jathagam Report */}
      <JathagamReport
        data={jathagam}
        insight={insight}
        insightLoading={insightLoading}
        onRequestInsight={handleRequestInsight}
      />
    </main>
  );
}
