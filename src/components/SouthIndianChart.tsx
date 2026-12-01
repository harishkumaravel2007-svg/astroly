"use client";

import React from "react";
import { PlanetPosition, RASIS_TAMIL } from "@/lib/vakyaEngine";

interface SouthIndianChartProps {
  titleTamil: string;
  subtitleTamil: string;
  chart: PlanetPosition[][]; // 12 arrays indexed 0=Mesham..11=Meenam
}

// 4x4 grid positions mapped to Rasi index (0..11), null = center merged 2x2 box
const GRID_LAYOUT: (number | null)[][] = [
  [11, 0, 1, 2],
  [10, null, null, 3],
  [9, null, null, 4],
  [8, 7, 6, 5],
];

export function SouthIndianChart({
  titleTamil,
  subtitleTamil,
  chart,
}: SouthIndianChartProps) {
  const renderCell = (rasiIdx: number) => {
    const items = chart[rasiIdx] ?? [];
    const hasLagnam = items.some((p) => p.key === "lagnam");

    return (
      <div
        key={rasiIdx}
        className={`relative border border-[#7c1d1d] p-1.5 min-h-[78px] sm:min-h-[86px] flex flex-col justify-between ${
          hasLagnam ? "bg-[#fef3c7]/60" : "bg-[#fffdf8]"
        }`}
      >
        <div className="text-[10px] font-medium text-[#8c5a3c] leading-tight">
          {RASIS_TAMIL[rasiIdx]}
        </div>
        <div className="flex flex-wrap gap-x-1.5 gap-y-0.5 items-center justify-center my-auto py-1">
          {items.length === 0 ? (
            <span className="text-[10px] text-[#d6c5b3]">—</span>
          ) : (
            items.map((p) => (
              <span
                key={p.key}
                title={`${p.tamilName} (${p.degFormatted})`}
                className={`text-xs sm:text-[13px] font-semibold leading-tight ${
                  p.key === "lagnam"
                    ? "text-[#7c1d1d] underline decoration-2 underline-offset-2"
                    : "text-[#1f130c]"
                }`}
              >
                {p.shortTamil}
                {p.isRetrograde && p.key !== "rahu" && p.key !== "ketu" ? (
                  <sup className="text-[9px] text-[#b45309] ml-0.5">வ</sup>
                ) : null}
              </span>
            ))
          )}
        </div>
        {hasLagnam && (
          <div className="text-[9px] font-bold text-[#7c1d1d] text-right leading-none">
            லக்னம்
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full">
      <div className="grid grid-cols-4 border-2 border-[#7c1d1d] bg-[#7c1d1d] gap-[1px]">
        {/* Row 0 */}
        {GRID_LAYOUT[0].map((idx) => renderCell(idx!))}

        {/* Row 1 Left */}
        {renderCell(10)}

        {/* Center 2x2 Box */}
        <div className="col-span-2 row-span-2 bg-[#fdf6e7] border border-[#7c1d1d] flex flex-col items-center justify-center p-2 text-center">
          <div className="text-xs text-[#b45309] font-semibold tracking-wide">
            ஸ்ரீ ராம ஜெயம்
          </div>
          <div className="font-serif-tamil text-base sm:text-lg font-bold text-[#7c1d1d] mt-1">
            {titleTamil}
          </div>
          <div className="text-[11px] text-[#5c3d2e] mt-0.5">{subtitleTamil}</div>
        </div>

        {/* Row 1 Right */}
        {renderCell(3)}

        {/* Row 2 Left */}
        {renderCell(9)}

        {/* Row 2 Right */}
        {renderCell(4)}

        {/* Row 3 */}
        {GRID_LAYOUT[3].map((idx) => renderCell(idx!))}
      </div>
    </div>
  );
}
