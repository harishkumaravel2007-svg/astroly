"use client";

import React, { useState } from "react";
import { JathagamResult, RASIS_TAMIL } from "@/lib/vakyaEngine";
import type { GeminiInsightResponse } from "@/lib/geminiInsight";
import { SouthIndianChart } from "./SouthIndianChart";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";

interface JathagamReportProps {
  data: JathagamResult;
  insight: GeminiInsightResponse | null;
  insightLoading: boolean;
  onRequestInsight: () => void;
}

export function JathagamReport({
  data,
  insight,
  insightLoading,
  onRequestInsight,
}: JathagamReportProps) {
  const [expandedDasas, setExpandedDasas] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (data.dasaTimeline[0]) {
      initial[data.dasaTimeline[0].dasaLordKey] = true;
    }
    return initial;
  });

  const [expandAllForPrint, setExpandAllForPrint] = useState(true);

  const toggleDasa = (key: string) => {
    setExpandedDasas((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const { calendar, input } = data;
  const formattedTime = `${String(input.hour % 12 || 12).padStart(2, "0")}:${String(
    input.minute
  ).padStart(2, "0")} ${input.hour >= 12 ? "PM" : "AM"}`;

  return (
    <div className="print-sheet mx-auto max-w-5xl bg-[#fffdf8] border-2 border-[#7c1d1d] shadow-xl rounded-sm p-4 sm:p-8 text-[#23140b]">
      {/* Traditional Header */}
      <header className="border-b-2 border-[#b45309] pb-4 mb-6 text-center relative">
        <div className="text-xs sm:text-sm font-semibold text-[#b45309] tracking-widest">
          ஸ்ரீ கணேசாய நமஹ • உ • ஸ்ரீ குருப்யோ நமஹ
        </div>
        <h1 className="font-serif-tamil text-2xl sm:text-3xl font-bold text-[#7c1d1d] mt-1">
          ஆற்காடு வாக்கிய பஞ்சாங்கம் — சுப ஜாதகம்
        </h1>
        <p className="text-xs sm:text-sm text-[#5c3d2e] mt-1">
          Arcot Vakya Panchangam • Traditional Tamil Horoscope
        </p>

        <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-6 gap-y-1 bg-[#fdf6e7] border border-[#d97706]/50 px-5 py-2 rounded">
          <span className="text-sm font-bold text-[#7c1d1d]">
            பெயர்: <span className="text-[#1f130c]">{input.name}</span>
          </span>
          <span className="text-sm">
            பிறந்த தேதி:{" "}
            <strong>
              {String(input.day).padStart(2, "0")}-{String(input.month).padStart(2, "0")}-
              {input.year}
            </strong>{" "}
            ({formattedTime})
          </span>
          <span className="text-sm">
            இடம்: <strong>{input.placeName}</strong> ({input.latitude.toFixed(2)}°N,{" "}
            {input.longitude.toFixed(2)}°E)
          </span>
        </div>
      </header>

      {/* Section 1: Panchangam & Eras Grid */}
      <section className="print-break-avoid mb-6">
        <h2 className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] border-l-4 border-[#7c1d1d] pl-2.5 mb-3">
          1. பஞ்சாங்கம் &amp; பாரம்பரிய சகாப்த விவரங்கள்
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          {/* Left table: Tamil Calendar & Eras */}
          <div className="border border-[#c9a87c] rounded-sm overflow-hidden">
            <table className="w-full border-collapse">
              <tbody>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/70">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e] w-44">
                    தமிழ் ஆண்டு (60 சுழற்சி)
                  </td>
                  <td className="px-3 py-1.5 font-bold text-[#7c1d1d]">
                    {calendar.tamilYear.tamil} ({calendar.tamilYear.english}) — [
                    {calendar.tamilYear.index}/60]
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3]">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">தமிழ் மாதம் &amp; தேதி</td>
                  <td className="px-3 py-1.5 font-bold">
                    {calendar.tamilMonth.tamil} {calendar.tamilDay} ({calendar.tamilMonth.rasiTamil})
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/40">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">அயனம் / ருது</td>
                  <td className="px-3 py-1.5">
                    {calendar.tamilMonth.ayanamTamil} / {calendar.tamilMonth.rithuTamil}
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3]">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">கிழமை (வாரம்)</td>
                  <td className="px-3 py-1.5 font-semibold">
                    {data.vaaramTamil} ({data.vaaramEnglish})
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/40">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">சாலிய வாகன சகாப்தம்</td>
                  <td className="px-3 py-1.5">{calendar.eras.salivahanaSaka}</td>
                </tr>
                <tr className="border-b border-[#e8d8c3]">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">கலியுகாதி</td>
                  <td className="px-3 py-1.5">{calendar.eras.kaliyugadi}</td>
                </tr>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/40">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">
                    கொல்லம் / பசலி / ஹிஜிரி
                  </td>
                  <td className="px-3 py-1.5">
                    கொல்லம் {calendar.eras.kollamAndu} • பசலி {calendar.eras.fasli} • ஹிஜிரி{" "}
                    {calendar.eras.hijri}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">
                    சூரிய உதயம் / அஸ்தமனம்
                  </td>
                  <td className="px-3 py-1.5">
                    {calendar.sunriseInfo.sunriseFormatted} / {calendar.sunriseInfo.sunsetFormatted}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Right table: Panchangam Limbs & Lagnams */}
          <div className="border border-[#c9a87c] rounded-sm overflow-hidden">
            <table className="w-full border-collapse">
              <tbody>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/70">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e] w-44">உதயாதி நாழிகை</td>
                  <td className="px-3 py-1.5 font-bold text-[#7c1d1d]">
                    {calendar.sunriseInfo.udhayathiFormatted}
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3]">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">திதி (பக்ஷம்)</td>
                  <td className="px-3 py-1.5">
                    <strong>{data.thithi.nameTamil}</strong> ({data.thithi.pakshaTamil}) — இருப்பு:{" "}
                    {data.thithi.remainingFormatted}
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/40">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">நட்சத்திரம் &amp; பாதம்</td>
                  <td className="px-3 py-1.5 font-bold text-[#7c1d1d]">
                    {data.nakshatram.nameTamil} — {data.nakshatram.padham}-ம் பாதம் (இருப்பு:{" "}
                    {data.nakshatram.remainingFormatted})
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3]">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">நாமயோகம் / கரணம்</td>
                  <td className="px-3 py-1.5">
                    {data.namayogam.nameTamil} ({data.namayogam.remainingNazhigai} நாழி) /{" "}
                    {data.karnam.nameTamil} ({data.karnam.remainingNazhigai} நாழி)
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/40">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">
                    ஜென்ம / சந்திர / அம்ச லக்னம்
                  </td>
                  <td className="px-3 py-1.5 font-bold">
                    {data.janmaLagnam} / {data.chandraLagnam} / {data.amsaLagnam}
                  </td>
                </tr>
                <tr className="border-b border-[#e8d8c3]">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">கால ஹோரை</td>
                  <td className="px-3 py-1.5">{data.muhurtham.kalaHoraiTamil}</td>
                </tr>
                <tr className="border-b border-[#e8d8c3] bg-[#fdf6e7]/40">
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">
                    ராகு / எமகண்டம் / குளிகை
                  </td>
                  <td className="px-3 py-1.5 text-[11px] sm:text-xs">
                    ரா: {data.muhurtham.rahuKalam} | எ: {data.muhurtham.yamagandam} | கு:{" "}
                    {data.muhurtham.kuligai}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 font-semibold text-[#5c3d2e]">
                    அபிஜித் / பிரம்ம முகூர்த்தம்
                  </td>
                  <td className="px-3 py-1.5 text-[11px] sm:text-xs">
                    {data.muhurtham.abhijitMuhurtham} | {data.muhurtham.brahmaMuhurtham}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2: South Indian Rasi & Navamsa Kattam */}
      <section className="print-break-avoid mb-6">
        <h2 className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] border-l-4 border-[#7c1d1d] pl-2.5 mb-3">
          2. ஜென்ம ராசி &amp; நவாம்ச கட்டங்கள்
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SouthIndianChart
            titleTamil="ராசி சக்கரம்"
            subtitleTamil={`லக்னம்: ${data.janmaLagnam} | ராசி: ${data.chandraLagnam}`}
            chart={data.rasiChart}
          />
          <SouthIndianChart
            titleTamil="நவாம்ச சக்கரம்"
            subtitleTamil={`அம்ச லக்னம்: ${data.amsaLagnam}`}
            chart={data.navamsaChart}
          />
        </div>
      </section>

      {/* Section 3: Paadhasaram Table */}
      <section className="print-break-avoid mb-6">
        <h2 className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] border-l-4 border-[#7c1d1d] pl-2.5 mb-3">
          3. கிரக பாதசாரம் (Paadhasaram)
        </h2>
        <div className="overflow-x-auto border border-[#c9a87c] rounded-sm">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-[#7c1d1d] text-[#fffdf8]">
                <th className="px-2 py-2 text-center">எண்</th>
                <th className="px-2.5 py-2 text-left">கிரகம்</th>
                <th className="px-2.5 py-2 text-left">நட்சத்திரம்</th>
                <th className="px-2 py-2 text-center">பாதம்</th>
                <th className="px-2.5 py-2 text-left">பாகை / கலை</th>
                <th className="px-2.5 py-2 text-left">சாரம்</th>
                <th className="px-2.5 py-2 text-left">காரகன்</th>
                <th className="px-2.5 py-2 text-left">கிரகப்பார்வை</th>
              </tr>
            </thead>
            <tbody>
              {data.paadhasaram.map((row, i) => (
                <tr
                  key={row.planetKey}
                  className={`border-b border-[#e8d8c3] ${
                    i % 2 === 0 ? "bg-[#fffdf8]" : "bg-[#fdf6e7]/60"
                  }`}
                >
                  <td className="px-2 py-1.5 text-center font-medium">{row.sno}</td>
                  <td className="px-2.5 py-1.5 font-bold text-[#7c1d1d]">{row.planetTamil}</td>
                  <td className="px-2.5 py-1.5">{row.nakshatraTamil}</td>
                  <td className="px-2 py-1.5 text-center">{row.padham}</td>
                  <td className="px-2.5 py-1.5 font-mono text-xs">{row.pagaiKalai}</td>
                  <td className="px-2.5 py-1.5">{row.saramTamil}</td>
                  <td className="px-2.5 py-1.5">{row.karakanTamil}</td>
                  <td className="px-2.5 py-1.5 text-xs">{row.parvaiTamil}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Ashtavargam & Sarvashtavargam (337 Parals) */}
      <section className="print-break-avoid mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] border-l-4 border-[#7c1d1d] pl-2.5">
            4. அஷ்டவர்க்கம் &amp; சர்வாஷ்டவர்க்கம் (மொத்தப் பரல்கள்: {data.ashtavargam.sarvashtavargamTotal})
          </h2>
        </div>

        <div className="overflow-x-auto border border-[#c9a87c] rounded-sm mb-4">
          <table className="w-full text-[11px] sm:text-xs border-collapse text-center">
            <thead>
              <tr className="bg-[#7c1d1d] text-[#fffdf8]">
                <th className="px-2 py-2 text-left">கிரகம்</th>
                {RASIS_TAMIL.map((r) => (
                  <th key={r} className="px-1.5 py-2">
                    {r.slice(0, 4)}
                  </th>
                ))}
                <th className="px-2 py-2 bg-[#5c1414]">மொத்தம்</th>
                <th className="px-2 py-2">திரிகோணம்</th>
                <th className="px-2 py-2">ஏகாதிபத்தியம்</th>
              </tr>
            </thead>
            <tbody>
              {data.ashtavargam.planetRows.map((row, idx) => (
                <tr
                  key={row.planetKey}
                  className={`border-b border-[#e8d8c3] ${
                    idx % 2 === 0 ? "bg-[#fffdf8]" : "bg-[#fdf6e7]/50"
                  }`}
                >
                  <td className="px-2 py-1.5 text-left font-bold text-[#7c1d1d]">
                    {row.planetTamil}
                  </td>
                  {row.rasiParals.map((val, rIdx) => (
                    <td
                      key={rIdx}
                      className={`px-1.5 py-1.5 ${
                        val >= 5 ? "font-bold text-[#166534]" : val <= 2 ? "text-[#991b1b]" : ""
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  <td className="px-2 py-1.5 font-bold bg-[#fdf6e7]">{row.totalParals}</td>
                  <td className="px-2 py-1.5">{row.trikonaTotal}</td>
                  <td className="px-2 py-1.5">{row.ekadhipatyaTotal}</td>
                </tr>
              ))}
              <tr className="bg-[#fef3c7] font-bold text-[#7c1d1d] border-t-2 border-[#7c1d1d]">
                <td className="px-2 py-2 text-left">சர்வாஷ்டவர்க்கம்</td>
                {data.ashtavargam.sarvashtavargamByRasi.map((val, idx) => (
                  <td key={idx} className="px-1.5 py-2">
                    {val}
                  </td>
                ))}
                <td className="px-2 py-2 bg-[#7c1d1d] text-white">
                  {data.ashtavargam.sarvashtavargamTotal}
                </td>
                <td colSpan={2} className="px-2 py-2 text-[11px] font-normal text-[#5c3d2e]">
                  (அஷ்டவர்க்க சுத்த பரல்கள்)
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Khanda & Disai Parals */}
        <div className="overflow-x-auto border border-[#c9a87c] rounded-sm">
          <table className="w-full text-[11px] sm:text-xs border-collapse text-center">
            <thead>
              <tr className="bg-[#5c3d2e] text-[#fffdf8]">
                <th className="px-2 py-1.5 text-left">கிரகம்</th>
                <th className="px-2 py-1.5">1-ம் காண்டம் (மேஷ-கட)</th>
                <th className="px-2 py-1.5">2-ம் காண்டம் (சிம்-விரு)</th>
                <th className="px-2 py-1.5">3-ம் காண்டம் (தனு-மீன)</th>
                <th className="px-2 py-1.5">கிழக்கு</th>
                <th className="px-2 py-1.5">தெற்கு</th>
                <th className="px-2 py-1.5">மேற்கு</th>
                <th className="px-2 py-1.5">வடக்கு</th>
              </tr>
            </thead>
            <tbody>
              {data.ashtavargam.planetRows.map((row, idx) => (
                <tr
                  key={row.planetKey}
                  className={`border-b border-[#e8d8c3] ${
                    idx % 2 === 0 ? "bg-[#fffdf8]" : "bg-[#fdf6e7]/50"
                  }`}
                >
                  <td className="px-2 py-1 text-left font-semibold">{row.planetTamil}</td>
                  <td className="px-2 py-1">{row.khandaParals.first}</td>
                  <td className="px-2 py-1">{row.khandaParals.second}</td>
                  <td className="px-2 py-1">{row.khandaParals.third}</td>
                  <td className="px-2 py-1">{row.disaiParals.east}</td>
                  <td className="px-2 py-1">{row.disaiParals.south}</td>
                  <td className="px-2 py-1">{row.disaiParals.west}</td>
                  <td className="px-2 py-1">{row.disaiParals.north}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Vimshottari Dasa & Bukthi Timeline */}
      <section className="print-break-before mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] border-l-4 border-[#7c1d1d] pl-2.5">
            5. விம்சோத்தரி தசா - புக்தி அட்டவணை (60 தமிழ் ஆண்டு சுழற்சி)
          </h2>
          <label className="no-print inline-flex items-center gap-1.5 text-xs text-[#5c3d2e] cursor-pointer">
            <input
              type="checkbox"
              checked={expandAllForPrint}
              onChange={(e) => setExpandAllForPrint(e.target.checked)}
              className="accent-[#7c1d1d]"
            />
            அனைத்து புக்திகளையும் விரித்து காட்டுக (PDF அச்சிட)
          </label>
        </div>

        <div className="bg-[#fef3c7] border border-[#b45309] rounded-sm px-4 py-2.5 mb-4 text-sm font-bold text-[#7c1d1d] text-center">
          {data.dasaBalance.formattedBanner}
        </div>

        <div className="space-y-3">
          {data.dasaTimeline.map((dasa) => {
            const isOpen = expandAllForPrint || !!expandedDasas[dasa.dasaLordKey];
            return (
              <div
                key={dasa.dasaLordKey}
                className="print-break-avoid border border-[#c9a87c] rounded-sm overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleDasa(dasa.dasaLordKey)}
                  className="w-full flex flex-wrap items-center justify-between gap-2 bg-[#fdf6e7] hover:bg-[#faeccf] px-3 py-2 text-left text-xs sm:text-sm border-b border-[#e8d8c3]"
                >
                  <div className="flex items-center gap-2 font-bold text-[#7c1d1d]">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 no-print" />
                    ) : (
                      <ChevronRight className="w-4 h-4 no-print" />
                    )}
                    <span>{dasa.dasaLordTamil} மஹா தசை</span>
                    <span className="text-xs font-normal text-[#5c3d2e]">
                      ({dasa.duration.formattedTamil})
                    </span>
                  </div>
                  <div className="text-xs text-[#3b2316]">
                    வயது: {dasa.startAgeYears} – {dasa.endAgeYears} |{" "}
                    <span className="font-medium">
                      {dasa.startTamilDate} ({dasa.startDateIso}) → {dasa.endTamilDate} (
                      {dasa.endDateIso})
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] sm:text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#f3e5ce] text-[#4a2e1f]">
                          <th className="px-2.5 py-1.5 text-left">புக்தி</th>
                          <th className="px-2.5 py-1.5 text-left">கால அளவு (வ-மா-நா-நாழி)</th>
                          <th className="px-2.5 py-1.5 text-center">வயது</th>
                          <th className="px-2.5 py-1.5 text-left">ஆரம்ப தமிழ் தேதி (ஆங்கிலம்)</th>
                          <th className="px-2.5 py-1.5 text-left">முடிவு தமிழ் தேதி (ஆங்கிலம்)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dasa.bukthis.map((b, bIdx) => (
                          <tr
                            key={b.bukthiLordKey}
                            className={`border-t border-[#efe2cf] ${
                              bIdx % 2 === 0 ? "bg-[#fffdf8]" : "bg-[#fdf9f0]"
                            }`}
                          >
                            <td className="px-2.5 py-1 font-semibold text-[#7c1d1d]">
                              {b.bukthiLordTamil} புக்தி
                            </td>
                            <td className="px-2.5 py-1">{b.duration.formattedTamil}</td>
                            <td className="px-2.5 py-1 text-center">
                              {b.startAgeYears} – {b.endAgeYears}
                            </td>
                            <td className="px-2.5 py-1">
                              {b.startTamilDate}{" "}
                              <span className="text-[#6e503c]">({b.startDateIso})</span>
                            </td>
                            <td className="px-2.5 py-1">
                              {b.endTamilDate}{" "}
                              <span className="text-[#6e503c]">({b.endDateIso})</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 6: Optional Gemini Tamil Palan & Pariharam */}
      <section className="print-break-avoid border-t-2 border-[#b45309] pt-4 mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] border-l-4 border-[#7c1d1d] pl-2.5">
            6. பொது பலன்கள் &amp; ஆன்மீக பரிகாரம் (விருப்பத்தேர்வு — Gemini AI)
          </h2>
          <button
            type="button"
            onClick={onRequestInsight}
            disabled={insightLoading}
            className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#b45309] hover:bg-[#92400e] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {insightLoading ? "பலன்கள் கணிக்கப்படுகிறது..." : "AI பொது பலன் பெறுக"}
          </button>
        </div>

        {insight === null && (
          <p className="no-print text-xs text-[#6e503c]">
            ஆற்காடு வாக்கிய பஞ்சாங்கக் கணிப்புகள் முழுமையாக ஆஃப்லைனில் கணிக்கப்பட்டுள்ளன.
            விரும்பினால் &quot;AI பொது பலன் பெறுக&quot; பொத்தானை அழுத்தி (GEMINI_API_KEY
            இருந்தால்) தமிழ் பொதுப் பலன்களைச் சேர்க்கலாம்.
          </p>
        )}

        {insight && !insight.available && (
          <p className="no-print text-xs text-[#92400e] bg-[#fef3c7] border border-[#f59e0b]/40 rounded px-3 py-2">
            GEMINI_API_KEY கட்டமைக்கப்படவில்லை. ஆஃப்லைன் வாக்கிய பஞ்சாங்க ஜாதகம் மட்டுமே
            காட்டப்படுகிறது.
          </p>
        )}

        {insight?.error && (
          <p className="no-print text-xs text-[#991b1b] bg-[#fee2e2] rounded px-3 py-2">
            AI குறிப்பு: {insight.error}
          </p>
        )}

        {insight?.palanTamil && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm mt-2">
            <div className="bg-[#fdf6e7] border border-[#c9a87c] rounded-sm p-3">
              <h3 className="font-bold text-[#7c1d1d] mb-1">பொதுப் பலன்கள்</h3>
              <p className="leading-relaxed whitespace-pre-line">{insight.palanTamil}</p>
            </div>
            {insight.pariharamTamil && (
              <div className="bg-[#fdf6e7] border border-[#c9a87c] rounded-sm p-3">
                <h3 className="font-bold text-[#7c1d1d] mb-1">எளிய பரிகாரங்கள்</h3>
                <p className="leading-relaxed whitespace-pre-line">{insight.pariharamTamil}</p>
              </div>
            )}
          </div>
        )}
      </section>

      <footer className="mt-6 pt-3 border-t border-[#e8d8c3] text-center text-[11px] text-[#7c5c46]">
        சுபம் • ஆற்காடு வாக்கிய பஞ்சாங்க முறைப்படி கணிக்கப்பட்டது • Arcot Vakya Panchangam Engine
      </footer>
    </div>
  );
}
