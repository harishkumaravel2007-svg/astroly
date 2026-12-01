/**
 * Arcot Vakya Panchangam (ஆற்காடு வாக்கிய பஞ்சாங்கம்) Calculation Engine
 * Produces Panchangam limbs, Lagnam, Rasi & Navamsa charts, Paadhasaram,
 * Ashtavargam & Sarvashtavargam (337 parals), and full Vimshottari Dasa-Bukthi timeline.
 */

import {
  TAMIL_MONTHS,
  TamilCalendarMapping,
  computeAyanamsa,
  computeSunriseSunsetMinutes,
  getTamilYearBySolarYear,
  mapGregorianToTamilCalendar,
  normalizeDeg,
  toJulianDayUT,
} from "./tamilYears60";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface BirthInput {
  name: string;
  gender?: "male" | "female" | "other";
  year: number;
  month: number;
  day: number;
  hour: number;   // 0..23
  minute: number; // 0..59
  placeName: string;
  latitude: number;
  longitude: number;
  tzOffsetHours?: number; // default +5.5 IST
}

export interface PanchangamLimb {
  nameTamil: string;
  nameEnglish: string;
  number: number;
  pakshaTamil?: string;
  padham?: number;
  lordTamil?: string;
  remainingNazhigai: number;
  remainingVinadi: number;
  remainingFormatted: string;
}

export interface MuhurthaDetails {
  kalaHoraiTamil: string;
  kalaHoraiLordTamil: string;
  rahuKalam: string;
  yamagandam: string;
  kuligai: string;
  abhijitMuhurtham: string;
  brahmaMuhurtham: string;
  nallaNeram: string;
}

export type PlanetKey =
  | "lagnam"
  | "sun"
  | "moon"
  | "mars"
  | "mercury"
  | "jupiter"
  | "venus"
  | "saturn"
  | "rahu"
  | "ketu";

export interface PlanetPosition {
  key: PlanetKey;
  tamilName: string;
  shortTamil: string;
  englishName: string;
  longitudeDeg: number; // 0..360 sidereal
  rasiIndex: number;    // 0..11
  rasiTamil: string;
  degreeInRasi: number; // 0..30
  degFormatted: string; // e.g. "14° 22'"
  navamsaRasiIndex: number; // 0..11
  navamsaRasiTamil: string;
  nakshatraIndex: number; // 0..26
  nakshatraTamil: string;
  padham: number; // 1..4
  starLordTamil: string;
  isRetrograde: boolean;
}

export interface PaadhasaramRow {
  sno: number;
  nakshatraTamil: string;
  padham: number;
  planetTamil: string;
  planetKey: PlanetKey;
  parvaiTamil: string;  // கிரகப்பார்வை
  karakanTamil: string; // காரகன்
  pagaiKalai: string;   // பாகை / கலை
  saramTamil: string;   // சாரம் (star lord)
}

export interface AshtavargaPlanetRow {
  planetKey: PlanetKey;
  planetTamil: string;
  /** 12 Rasi paral counts (Mesham=0 .. Meenam=11) */
  rasiParals: number[];
  totalParals: number;
  trikonaParals: number[];
  trikonaTotal: number;
  ekadhipatyaParals: number[];
  ekadhipatyaTotal: number;
  khandaParals: {
    first: number;  // Mesham..Kadagam
    second: number; // Simmam..Viruchigam
    third: number;  // Dhanusu..Meenam
  };
  disaiParals: {
    east: number;
    south: number;
    west: number;
    north: number;
  };
}

export interface AshtavargamResult {
  planetRows: AshtavargaPlanetRow[];
  sarvashtavargamByRasi: number[]; // length 12
  sarvashtavargamTotal: number;    // always 337
}

export interface DurationParts {
  years: number;
  months: number;
  days: number;
  nazhigai: number;
  formattedTamil: string;
}

export interface BukthiEntry {
  bukthiLordKey: PlanetKey;
  bukthiLordTamil: string;
  duration: DurationParts;
  startAgeYears: number;
  endAgeYears: number;
  startDateIso: string;
  endDateIso: string;
  startTamilDate: string;
  endTamilDate: string;
}

export interface DasaEntry {
  dasaLordKey: PlanetKey;
  dasaLordTamil: string;
  totalYears: number;
  duration: DurationParts;
  startAgeYears: number;
  endAgeYears: number;
  startDateIso: string;
  endDateIso: string;
  startTamilDate: string;
  endTamilDate: string;
  bukthis: BukthiEntry[];
}

export interface DasaBalance {
  lordKey: PlanetKey;
  lordTamil: string;
  duration: DurationParts;
  formattedBanner: string;
}

export interface JathagamResult {
  input: BirthInput;
  calendar: TamilCalendarMapping;
  vaaramTamil: string;
  vaaramEnglish: string;
  thithi: PanchangamLimb;
  nakshatram: PanchangamLimb;
  namayogam: PanchangamLimb;
  karnam: PanchangamLimb;
  janmaLagnam: string;
  chandraLagnam: string;
  amsaLagnam: string;
  muhurtham: MuhurthaDetails;
  planets: PlanetPosition[];
  rasiChart: PlanetPosition[][];    // 12 arrays (0=Mesham..11=Meenam)
  navamsaChart: PlanetPosition[][]; // 12 arrays
  paadhasaram: PaadhasaramRow[];
  ashtavargam: AshtavargamResult;
  dasaBalance: DasaBalance;
  dasaTimeline: DasaEntry[];
}

export const RASIS_TAMIL = [
  "மேஷம்",
  "ரிஷபம்",
  "மிதுனம்",
  "கடகம்",
  "சிம்மம்",
  "கன்னி",
  "துலாம்",
  "விருச்சிகம்",
  "தனுசு",
  "மகரம்",
  "கும்பம்",
  "மீனம்",
] as const;

const VAARAM_LIST = [
  { tamil: "ஞாயிறு", english: "Sunday", lord: "சூரியன்" },
  { tamil: "திங்கள்", english: "Monday", lord: "சந்திரன்" },
  { tamil: "செவ்வாய்", english: "Tuesday", lord: "செவ்வாய்" },
  { tamil: "புதன்", english: "Wednesday", lord: "புதன்" },
  { tamil: "வியாழன்", english: "Thursday", lord: "வியாழன்" },
  { tamil: "வெள்ளி", english: "Friday", lord: "சுக்கிரன்" },
  { tamil: "சனி", english: "Saturday", lord: "சனி" },
] as const;

const NAKSHATRAMS = [
  { tamil: "அசுவினி", english: "Ashwini", lordKey: "ketu" as PlanetKey, lordTamil: "கேது" },
  { tamil: "பரணி", english: "Bharani", lordKey: "venus" as PlanetKey, lordTamil: "சுக்கிரன்" },
  { tamil: "கார்த்திகை", english: "Krittika", lordKey: "sun" as PlanetKey, lordTamil: "சூரியன்" },
  { tamil: "ரோகிணி", english: "Rohini", lordKey: "moon" as PlanetKey, lordTamil: "சந்திரன்" },
  { tamil: "மிருகசீரிடம்", english: "Mrigashira", lordKey: "mars" as PlanetKey, lordTamil: "செவ்வாய்" },
  { tamil: "திருவாதிரை", english: "Ardra", lordKey: "rahu" as PlanetKey, lordTamil: "ராகு" },
  { tamil: "புனர்பூசம்", english: "Punarvasu", lordKey: "jupiter" as PlanetKey, lordTamil: "வியாழன்" },
  { tamil: "பூசம்", english: "Pushya", lordKey: "saturn" as PlanetKey, lordTamil: "சனி" },
  { tamil: "ஆயில்யம்", english: "Ashlesha", lordKey: "mercury" as PlanetKey, lordTamil: "புதன்" },
  { tamil: "மகம்", english: "Magha", lordKey: "ketu" as PlanetKey, lordTamil: "கேது" },
  { tamil: "பூரம்", english: "Purva Phalguni", lordKey: "venus" as PlanetKey, lordTamil: "சுக்கிரன்" },
  { tamil: "உத்திரம்", english: "Uttara Phalguni", lordKey: "sun" as PlanetKey, lordTamil: "சூரியன்" },
  { tamil: "அஸ்தம்", english: "Hasta", lordKey: "moon" as PlanetKey, lordTamil: "சந்திரன்" },
  { tamil: "சித்திரை", english: "Chitra", lordKey: "mars" as PlanetKey, lordTamil: "செவ்வாய்" },
  { tamil: "சுவாதி", english: "Swati", lordKey: "rahu" as PlanetKey, lordTamil: "ராகு" },
  { tamil: "விசாகம்", english: "Vishakha", lordKey: "jupiter" as PlanetKey, lordTamil: "வியாழன்" },
  { tamil: "அனுஷம்", english: "Anuradha", lordKey: "saturn" as PlanetKey, lordTamil: "சனி" },
  { tamil: "கேட்டை", english: "Jyeshtha", lordKey: "mercury" as PlanetKey, lordTamil: "புதன்" },
  { tamil: "மூலம்", english: "Mula", lordKey: "ketu" as PlanetKey, lordTamil: "கேது" },
  { tamil: "பூராடம்", english: "Purva Ashadha", lordKey: "venus" as PlanetKey, lordTamil: "சுக்கிரன்" },
  { tamil: "உத்திராடம்", english: "Uttara Ashadha", lordKey: "sun" as PlanetKey, lordTamil: "சூரியன்" },
  { tamil: "திருவோணம்", english: "Shravana", lordKey: "moon" as PlanetKey, lordTamil: "சந்திரன்" },
  { tamil: "அவிட்டம்", english: "Dhanishta", lordKey: "mars" as PlanetKey, lordTamil: "செவ்வாய்" },
  { tamil: "சதயம்", english: "Shatabhisha", lordKey: "rahu" as PlanetKey, lordTamil: "ராகு" },
  { tamil: "பூரட்டாதி", english: "Purva Bhadrapada", lordKey: "jupiter" as PlanetKey, lordTamil: "வியாழன்" },
  { tamil: "உத்திரட்டாதி", english: "Uttara Bhadrapada", lordKey: "saturn" as PlanetKey, lordTamil: "சனி" },
  { tamil: "ரேவதி", english: "Revati", lordKey: "mercury" as PlanetKey, lordTamil: "புதன்" },
] as const;

const THITHI_NAMES_TAMIL = [
  "பிரதமை", "துவிதியை", "திருதியை", "சதுர்த்தி", "பஞ்சமி",
  "சஷ்டி", "சப்தமி", "அஷ்டமி", "நவமி", "தசமி",
  "ஏகாதசி", "துவாதசி", "திரயோதசி", "சதுர்த்தசி",
] as const;

const NAMAYOGAMS_TAMIL = [
  "விஷ்கம்பம்", "பிரீதி", "ஆயுஷ்மான்", "சௌபாக்கியம்", "சோபனம்",
  "அதிகண்டம்", "சுகர்மம்", "திருதி", "சூலம்", "கண்டம்",
  "விருத்தி", "துருவம்", "வியாகாதம்", "ஹர்ஷணம்", "வஜ்ரம்",
  "சித்தி", "வியதீபாதம்", "வாரியான்", "பரிகம்", "சிவம்",
  "சித்தம்", "சாத்தியம்", "சுபம்", "சுப்ரம்", "பிராம்மியம்",
  "ஐந்திரம்", "வைதிருதி",
] as const;

const KARNAMS_MOVABLE = [
  "பவம்", "பாலவம்", "கௌலவம்", "தைதுலம்", "கரசை", "வணிசை", "பத்திரை",
] as const;

const PLANET_META: Record<
  PlanetKey,
  { tamil: string; shortTamil: string; english: string; karakan: string }
> = {
  lagnam: { tamil: "லக்னம்", shortTamil: "ல", english: "Lagnam", karakan: "தனு காரகன்" },
  sun: { tamil: "சூரியன்", shortTamil: "சூ", english: "Sun", karakan: "பிதுர் காரகன்" },
  moon: { tamil: "சந்திரன்", shortTamil: "சந்", english: "Moon", karakan: "மாதுர் காரகன்" },
  mars: { tamil: "செவ்வாய்", shortTamil: "செ", english: "Mars", karakan: "சகோதர காரகன்" },
  mercury: { tamil: "புதன்", shortTamil: "பு", english: "Mercury", karakan: "வித்யா காரகன்" },
  jupiter: { tamil: "வியாழன்", shortTamil: "குரு", english: "Jupiter", karakan: "புத்திர காரகன்" },
  venus: { tamil: "சுக்கிரன்", shortTamil: "சு", english: "Venus", karakan: "களத்திர காரகன்" },
  saturn: { tamil: "சனி", shortTamil: "சனி", english: "Saturn", karakan: "ஆயுள் காரகன்" },
  rahu: { tamil: "ராகு", shortTamil: "ரா", english: "Rahu", karakan: "பிதாமஹ காரகன்" },
  ketu: { tamil: "கேது", shortTamil: "கே", english: "Ketu", karakan: "மாதாமஹ காரகன்" },
};

const VIMSHOTTARI_ORDER: { key: PlanetKey; tamil: string; years: number }[] = [
  { key: "ketu", tamil: "கேது", years: 7 },
  { key: "venus", tamil: "சுக்கிரன்", years: 20 },
  { key: "sun", tamil: "சூரியன்", years: 6 },
  { key: "moon", tamil: "சந்திரன்", years: 10 },
  { key: "mars", tamil: "செவ்வாய்", years: 7 },
  { key: "rahu", tamil: "ராகு", years: 18 },
  { key: "jupiter", tamil: "வியாழன்", years: 16 },
  { key: "saturn", tamil: "சனி", years: 19 },
  { key: "mercury", tamil: "புதன்", years: 17 },
];

/**
 * Compute sidereal planetary longitudes (0..360) and retrograde flags at Julian Day (UT).
 */
function computePlanetaryLongitudes(jd: number): Record<
  Exclude<PlanetKey, "lagnam">,
  { lon: number; retro: boolean }
> {
  const d = jd - 2451545.0;
  const T = d / 36525.0;
  const ayanamsa = computeAyanamsa(jd);

  // Sun (Earth heliocentric + 180)
  const M_sun = normalizeDeg(357.52911 + 0.9856002817 * d);
  const L_sun_mean = normalizeDeg(280.46646 + 0.98564736 * d);
  const sunTrop = normalizeDeg(
    L_sun_mean +
      1.914602 * Math.sin(M_sun * DEG2RAD) +
      0.019993 * Math.sin(2 * M_sun * DEG2RAD)
  );

  // Moon (geocentric with major perturbations)
  const L_moon = normalizeDeg(218.3164477 + 13.17639648 * d);
  const M_moon = normalizeDeg(134.9633964 + 13.06499295 * d);
  const D_moon = normalizeDeg(297.8501921 + 12.19074912 * d);
  const F_moon = normalizeDeg(93.272095 + 13.22935024 * d);
  const moonTrop = normalizeDeg(
    L_moon +
      6.288774 * Math.sin(M_moon * DEG2RAD) +
      1.274027 * Math.sin((2 * D_moon - M_moon) * DEG2RAD) +
      0.658314 * Math.sin(2 * D_moon * DEG2RAD) +
      0.213618 * Math.sin(2 * M_moon * DEG2RAD) -
      0.185116 * Math.sin(M_sun * DEG2RAD) -
      0.114332 * Math.sin(2 * F_moon * DEG2RAD)
  );

  // Heliocentric solver for inner/outer planets
  function solveKepler(Mdeg: number, e: number): number {
    const M = Mdeg * DEG2RAD;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 5; i++) {
      E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    }
    return E;
  }

  function helioXY(
    a: number,
    e: number,
    iDeg: number,
    Odeg: number,
    wDeg: number,
    Mdeg: number
  ): { x: number; y: number } {
    const E = solveKepler(Mdeg, e);
    const xv = a * (Math.cos(E) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const v = Math.atan2(yv, xv);
    const r = Math.hypot(xv, yv);
    const O = Odeg * DEG2RAD;
    const w = wDeg * DEG2RAD;
    const i = iDeg * DEG2RAD;
    const x =
      r * (Math.cos(O) * Math.cos(v + w) - Math.sin(O) * Math.sin(v + w) * Math.cos(i));
    const y =
      r * (Math.sin(O) * Math.cos(v + w) + Math.cos(O) * Math.sin(v + w) * Math.cos(i));
    return { x, y };
  }

  const earth = helioXY(
    1.000001,
    0.0167086 - 0.000042037 * T,
    0,
    0,
    102.9373 + 0.32256 * T,
    M_sun
  );

  function geocentricTrop(
    a: number,
    e: number,
    iDeg: number,
    Odeg: number,
    wDeg: number,
    M0: number,
    nDegPerDay: number
  ): number {
    const M = normalizeDeg(M0 + nDegPerDay * d);
    const p = helioXY(a, e, iDeg, Odeg, wDeg, M);
    return normalizeDeg(Math.atan2(p.y - earth.y, p.x - earth.x) * RAD2DEG);
  }

  const mercuryNow = geocentricTrop(0.387098, 0.205635, 7.0049, 48.331, 29.124, 174.7948, 4.09233445);
  const venusNow = geocentricTrop(0.72333, 0.006773, 3.3947, 76.68, 54.884, 50.4161, 1.60213034);
  const marsNow = geocentricTrop(1.523679, 0.093405, 1.8497, 49.558, 286.502, 19.373, 0.52402068);
  const jupiterNow = geocentricTrop(5.2026, 0.048498, 1.3033, 100.464, 273.867, 20.0202, 0.08308529);
  const saturnNow = geocentricTrop(9.5549, 0.055546, 2.4889, 113.665, 339.392, 317.0207, 0.03344414);

  // Retrograde check via 1-day delta
  const d1 = d + 1;
  const earth1 = helioXY(
    1.000001,
    0.0167086,
    0,
    0,
    102.9373,
    normalizeDeg(357.52911 + 0.9856002817 * d1)
  );
  function isRetro(
    nowLon: number,
    a: number,
    e: number,
    iDeg: number,
    Odeg: number,
    wDeg: number,
    M0: number,
    nDegPerDay: number
  ): boolean {
    const M = normalizeDeg(M0 + nDegPerDay * d1);
    const p = helioXY(a, e, iDeg, Odeg, wDeg, M);
    const nextLon = normalizeDeg(Math.atan2(p.y - earth1.y, p.x - earth1.x) * RAD2DEG);
    let diff = nextLon - nowLon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff < 0;
  }

  // Mean Lunar Node (Rahu) — always retrograde
  const rahuTrop = normalizeDeg(125.04452 - 0.0529537648 * d);
  const ketuTrop = normalizeDeg(rahuTrop + 180);

  return {
    sun: { lon: normalizeDeg(sunTrop - ayanamsa), retro: false },
    moon: { lon: normalizeDeg(moonTrop - ayanamsa), retro: false },
    mars: {
      lon: normalizeDeg(marsNow - ayanamsa),
      retro: isRetro(marsNow, 1.523679, 0.093405, 1.8497, 49.558, 286.502, 19.373, 0.52402068),
    },
    mercury: {
      lon: normalizeDeg(mercuryNow - ayanamsa),
      retro: isRetro(mercuryNow, 0.387098, 0.205635, 7.0049, 48.331, 29.124, 174.7948, 4.09233445),
    },
    jupiter: {
      lon: normalizeDeg(jupiterNow - ayanamsa),
      retro: isRetro(jupiterNow, 5.2026, 0.048498, 1.3033, 100.464, 273.867, 20.0202, 0.08308529),
    },
    venus: {
      lon: normalizeDeg(venusNow - ayanamsa),
      retro: isRetro(venusNow, 0.72333, 0.006773, 3.3947, 76.68, 54.884, 50.4161, 1.60213034),
    },
    saturn: {
      lon: normalizeDeg(saturnNow - ayanamsa),
      retro: isRetro(saturnNow, 9.5549, 0.055546, 2.4889, 113.665, 339.392, 317.0207, 0.03344414),
    },
    rahu: { lon: normalizeDeg(rahuTrop - ayanamsa), retro: true },
    ketu: { lon: normalizeDeg(ketuTrop - ayanamsa), retro: true },
  };
}

/**
 * Compute Sidereal Ascendant (Janma Lagnam) longitude (0..360).
 */
function computeLagnamLongitude(jd: number, latitude: number, longitude: number): number {
  const T = (jd - 2451545.0) / 36525.0;
  const gmst = normalizeDeg(
    280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T
  );
  const lst = normalizeDeg(gmst + longitude) * DEG2RAD;
  const eps = (23.439291 - 0.0130042 * T) * DEG2RAD;
  const lat = latitude * DEG2RAD;

  const y = -Math.cos(lst);
  const x = Math.sin(lst) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps);
  const tropAsc = normalizeDeg(Math.atan2(y, x) * RAD2DEG);
  const ayanamsa = computeAyanamsa(jd);
  return normalizeDeg(tropAsc - ayanamsa);
}

/**
 * Navamsa Rasi index (0..11) from sidereal longitude (0..360).
 */
function getNavamsaRasiIndex(lonDeg: number): number {
  const rasi = Math.floor(lonDeg / 30) % 12;
  const padaInRasi = Math.floor((lonDeg % 30) / (30 / 9)); // 0..8
  // Movable (0,3,6,9) start from same Rasi; Fixed (1,4,7,10) start 9th; Dual (2,5,8,11) start 5th
  const startOffsets = [0, 8, 4];
  const start = (rasi + startOffsets[rasi % 3]) % 12;
  return (start + padaInRasi) % 12;
}

function formatDegMin(degInRasi: number): string {
  const d = Math.floor(degInRasi);
  const m = Math.floor((degInRasi - d) * 60);
  return `${String(d).padStart(2, "0")}° ${String(m).padStart(2, "0")}'`;
}

function toNazhigaiVinadi(fractionRemaining: number, avgSpanMinutes: number): {
  nazhigai: number;
  vinadi: number;
  formatted: string;
} {
  const remMin = Math.max(0, fractionRemaining * avgSpanMinutes);
  const totalVinadi = Math.round(remMin * 2.5);
  const nazhigai = Math.floor(totalVinadi / 60);
  const vinadi = totalVinadi % 60;
  return {
    nazhigai,
    vinadi,
    formatted: `${nazhigai} நாழிகை ${vinadi} விநாடி`,
  };
}

/**
 * Standard Parashara / Vakya Ashtavarga Bindu rules.
 * Each array lists the 1-based house offsets from that contributor where a bindu (1) is placed.
 * Total across all 7 planets = 48+49+39+54+56+52+39 = 337 parals.
 */
const ASHTAVARGA_RULES: Record<
  "sun" | "moon" | "mars" | "mercury" | "jupiter" | "venus" | "saturn",
  Record<"sun" | "moon" | "mars" | "mercury" | "jupiter" | "venus" | "saturn" | "lagnam", number[]>
> = {
  sun: {
    sun: [1, 2, 4, 7, 8, 9, 10, 11],
    moon: [3, 6, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [3, 5, 6, 9, 10, 11, 12],
    jupiter: [5, 6, 9, 11],
    venus: [6, 7, 12],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagnam: [3, 4, 6, 10, 11, 12],
  },
  moon: {
    sun: [3, 6, 7, 8, 10, 11],
    moon: [1, 3, 6, 7, 10, 11],
    mars: [2, 3, 5, 6, 9, 10, 11],
    mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    jupiter: [1, 4, 7, 8, 10, 11, 12],
    venus: [3, 4, 5, 7, 9, 10, 11],
    saturn: [3, 5, 6, 11],
    lagnam: [3, 6, 10, 11],
  },
  mars: {
    sun: [3, 5, 6, 10, 11],
    moon: [3, 6, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [3, 5, 6, 11],
    jupiter: [6, 10, 11, 12],
    venus: [6, 8, 11, 12],
    saturn: [1, 4, 7, 8, 9, 10, 11],
    lagnam: [1, 3, 6, 10, 11],
  },
  mercury: {
    sun: [5, 6, 9, 11, 12],
    moon: [2, 4, 6, 8, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    jupiter: [6, 8, 11, 12],
    venus: [1, 2, 3, 4, 5, 8, 9, 11],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagnam: [1, 2, 4, 6, 8, 10, 11],
  },
  jupiter: {
    sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    moon: [2, 5, 7, 9, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    venus: [2, 5, 6, 9, 10, 11],
    saturn: [3, 5, 6, 12],
    lagnam: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  venus: {
    sun: [8, 11, 12],
    moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    mars: [3, 5, 6, 9, 11, 12],
    mercury: [3, 5, 6, 9, 11],
    jupiter: [5, 8, 9, 10, 11],
    venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    saturn: [3, 4, 5, 8, 9, 10, 11],
    lagnam: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  saturn: {
    sun: [1, 2, 4, 7, 8, 10, 11],
    moon: [3, 6, 11],
    mars: [3, 5, 6, 10, 11, 12],
    mercury: [6, 8, 9, 10, 11, 12],
    jupiter: [5, 6, 11, 12],
    venus: [6, 11, 12],
    saturn: [3, 5, 6, 11],
    lagnam: [1, 3, 4, 6, 10, 11],
  },
};

function applyTrikonaShodhana(parals: number[]): number[] {
  const res = [...parals];
  // 4 trine groups: (0,4,8), (1,5,9), (2,6,10), (3,7,11)
  for (let g = 0; g < 4; g++) {
    const idxs = [g, g + 4, g + 8];
    const minVal = Math.min(...idxs.map((i) => res[i]));
    for (const i of idxs) {
      res[i] -= minVal;
    }
  }
  return res;
}

function applyEkadhipatyaShodhana(trikona: number[], occupiedByPlanet: boolean[]): number[] {
  const res = [...trikona];
  // Dual-lord Rasi pairs: Mars(0,7), Venus(1,6), Mercury(2,5), Jupiter(8,11), Saturn(9,10)
  const pairs: [number, number][] = [
    [0, 7],
    [1, 6],
    [2, 5],
    [8, 11],
    [9, 10],
  ];
  for (const [a, b] of pairs) {
    const occA = occupiedByPlanet[a];
    const occB = occupiedByPlanet[b];
    if (occA && occB) continue;
    if (!occA && !occB) {
      if (res[a] === res[b]) {
        res[a] = 0;
        res[b] = 0;
      } else {
        const m = Math.min(res[a], res[b]);
        res[a] = m;
        res[b] = m;
      }
    } else if (occA && !occB) {
      if (res[b] <= res[a]) res[b] = 0;
    } else if (!occA && occB) {
      if (res[a] <= res[b]) res[a] = 0;
    }
  }
  return res;
}

function computeAshtavargam(planets: PlanetPosition[]): AshtavargamResult {
  const rasiOf = new Map<PlanetKey, number>();
  const occupied = new Array<boolean>(12).fill(false);
  for (const p of planets) {
    rasiOf.set(p.key, p.rasiIndex);
    if (p.key !== "lagnam" && p.key !== "rahu" && p.key !== "ketu") {
      occupied[p.rasiIndex] = true;
    }
  }

  const targetKeys: ("sun" | "moon" | "mars" | "mercury" | "jupiter" | "venus" | "saturn")[] = [
    "sun",
    "moon",
    "mars",
    "mercury",
    "jupiter",
    "venus",
    "saturn",
  ];
  const contributors: ("sun" | "moon" | "mars" | "mercury" | "jupiter" | "venus" | "saturn" | "lagnam")[] = [
    "sun",
    "moon",
    "mars",
    "mercury",
    "jupiter",
    "venus",
    "saturn",
    "lagnam",
  ];

  const sarvashtavargamByRasi = new Array<number>(12).fill(0);
  const planetRows: AshtavargaPlanetRow[] = [];

  for (const target of targetKeys) {
    const rasiParals = new Array<number>(12).fill(0);
    const rules = ASHTAVARGA_RULES[target];
    for (const contrib of contributors) {
      const baseRasi = rasiOf.get(contrib) ?? 0;
      for (const houseOffset of rules[contrib]) {
        const targetRasi = (baseRasi + houseOffset - 1) % 12;
        rasiParals[targetRasi] += 1;
        sarvashtavargamByRasi[targetRasi] += 1;
      }
    }

    const trikonaParals = applyTrikonaShodhana(rasiParals);
    const ekadhipatyaParals = applyEkadhipatyaShodhana(trikonaParals, occupied);

    planetRows.push({
      planetKey: target,
      planetTamil: PLANET_META[target].tamil,
      rasiParals,
      totalParals: rasiParals.reduce((a, b) => a + b, 0),
      trikonaParals,
      trikonaTotal: trikonaParals.reduce((a, b) => a + b, 0),
      ekadhipatyaParals,
      ekadhipatyaTotal: ekadhipatyaParals.reduce((a, b) => a + b, 0),
      khandaParals: {
        first: rasiParals[0] + rasiParals[1] + rasiParals[2] + rasiParals[3],
        second: rasiParals[4] + rasiParals[5] + rasiParals[6] + rasiParals[7],
        third: rasiParals[8] + rasiParals[9] + rasiParals[10] + rasiParals[11],
      },
      disaiParals: {
        east: rasiParals[0] + rasiParals[4] + rasiParals[8],
        south: rasiParals[1] + rasiParals[5] + rasiParals[9],
        west: rasiParals[2] + rasiParals[6] + rasiParals[10],
        north: rasiParals[3] + rasiParals[7] + rasiParals[11],
      },
    });
  }

  return {
    planetRows,
    sarvashtavargamByRasi,
    sarvashtavargamTotal: sarvashtavargamByRasi.reduce((a, b) => a + b, 0),
  };
}

function yearsToDurationParts(totalYears: number): DurationParts {
  const safe = Math.max(0, totalYears);
  const years = Math.floor(safe);
  const remMonths = (safe - years) * 12;
  const months = Math.floor(remMonths);
  const remDays = (remMonths - months) * 30;
  const days = Math.floor(remDays);
  const nazhigai = Math.round((remDays - days) * 60);
  return {
    years,
    months,
    days,
    nazhigai: nazhigai >= 60 ? 59 : nazhigai,
    formattedTamil: `${years} வ ${months} மா ${days} நா ${nazhigai >= 60 ? 59 : nazhigai} நாழி`,
  };
}

function formatTamilDateShort(date: Date, lat: number, lon: number, tz: number): string {
  const mapped = mapGregorianToTamilCalendar(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate(),
    12,
    0,
    lat,
    lon,
    tz
  );
  return `${mapped.tamilYear.tamil} ${mapped.tamilMonth.tamil} ${mapped.tamilDay}`;
}

function computeVimshottariDasa(
  birthDateUTC: Date,
  moonLonDeg: number,
  lat: number,
  lon: number,
  tz: number
): { balance: DasaBalance; timeline: DasaEntry[] } {
  const nakSpan = 360 / 27; // 13.3333°
  const nakIndex = Math.floor(moonLonDeg / nakSpan) % 27;
  const elapsedInNak = (moonLonDeg % nakSpan) / nakSpan;
  const remainingFrac = 1 - elapsedInNak;

  const startLordKey = NAKSHATRAMS[nakIndex].lordKey;
  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.key === startLordKey);
  const firstDasa = VIMSHOTTARI_ORDER[startOrderIdx];
  const balanceYears = firstDasa.years * remainingFrac;
  const balanceDuration = yearsToDurationParts(balanceYears);

  const balance: DasaBalance = {
    lordKey: firstDasa.key,
    lordTamil: firstDasa.tamil,
    duration: balanceDuration,
    formattedBanner: `${firstDasa.tamil} திசை இருப்பு: ${balanceDuration.years} வருடம் ${balanceDuration.months} மாதம் ${balanceDuration.days} நாள் ${balanceDuration.nazhigai} நாழிகை`,
  };

  const MS_PER_YEAR = 365.2425 * 86400 * 1000;
  const timeline: DasaEntry[] = [];
  let cursorAge = 0;

  for (let i = 0; i < 9; i++) {
    const dasaMeta = VIMSHOTTARI_ORDER[(startOrderIdx + i) % 9];
    const actualDasaYears = i === 0 ? balanceYears : dasaMeta.years;
    const dasaStartAge = cursorAge;
    const dasaEndAge = dasaStartAge + actualDasaYears;

    const dasaStartDate = new Date(birthDateUTC.getTime() + dasaStartAge * MS_PER_YEAR);
    const dasaEndDate = new Date(birthDateUTC.getTime() + dasaEndAge * MS_PER_YEAR);

    // Compute Bukthis
    const bukthis: BukthiEntry[] = [];
    const fullStartAge = i === 0 ? -(dasaMeta.years - balanceYears) : dasaStartAge;
    let bCursor = fullStartAge;
    const dasaStartOrderIdx = VIMSHOTTARI_ORDER.findIndex((x) => x.key === dasaMeta.key);

    for (let j = 0; j < 9; j++) {
      const bMeta = VIMSHOTTARI_ORDER[(dasaStartOrderIdx + j) % 9];
      const fullBukthiYears = (dasaMeta.years * bMeta.years) / 120;
      const bStart = bCursor;
      const bEnd = bCursor + fullBukthiYears;
      bCursor = bEnd;

      if (bEnd <= 0.0001) continue; // Already elapsed before birth
      const clippedStart = Math.max(0, bStart);
      const clippedDur = bEnd - clippedStart;

      const bStartDate = new Date(birthDateUTC.getTime() + clippedStart * MS_PER_YEAR);
      const bEndDate = new Date(birthDateUTC.getTime() + bEnd * MS_PER_YEAR);

      bukthis.push({
        bukthiLordKey: bMeta.key,
        bukthiLordTamil: bMeta.tamil,
        duration: yearsToDurationParts(clippedDur),
        startAgeYears: Number(clippedStart.toFixed(2)),
        endAgeYears: Number(bEnd.toFixed(2)),
        startDateIso: bStartDate.toISOString().slice(0, 10),
        endDateIso: bEndDate.toISOString().slice(0, 10),
        startTamilDate: formatTamilDateShort(bStartDate, lat, lon, tz),
        endTamilDate: formatTamilDateShort(bEndDate, lat, lon, tz),
      });
    }

    timeline.push({
      dasaLordKey: dasaMeta.key,
      dasaLordTamil: dasaMeta.tamil,
      totalYears: dasaMeta.years,
      duration: yearsToDurationParts(actualDasaYears),
      startAgeYears: Number(dasaStartAge.toFixed(2)),
      endAgeYears: Number(dasaEndAge.toFixed(2)),
      startDateIso: dasaStartDate.toISOString().slice(0, 10),
      endDateIso: dasaEndDate.toISOString().slice(0, 10),
      startTamilDate: formatTamilDateShort(dasaStartDate, lat, lon, tz),
      endTamilDate: formatTamilDateShort(dasaEndDate, lat, lon, tz),
      bukthis,
    });

    cursorAge = dasaEndAge;
  }

  return { balance, timeline };
}

function getPlanetaryAspectString(p: PlanetPosition): string {
  const aspects = [7];
  if (p.key === "mars") aspects.push(4, 8);
  if (p.key === "jupiter") aspects.push(5, 9);
  if (p.key === "saturn") aspects.push(3, 10);
  if (p.key === "lagnam") return "7-ம் பார்வை";
  const rasiTargets = aspects
    .sort((a, b) => a - b)
    .map((h) => `${h} (${RASIS_TAMIL[(p.rasiIndex + h - 1) % 12]})`);
  return rasiTargets.join(", ");
}

function computeMuhurtham(
  weekdayIdx: number,
  sunriseMin: number,
  sunsetMin: number,
  birthMin: number
): MuhurthaDetails {
  const dayDuration = Math.max(600, sunsetMin - sunriseMin);
  const eighth = dayDuration / 8;

  const fmtRange = (startMin: number, endMin: number) => {
    const f = (m: number) => {
      const norm = ((Math.round(m) % 1440) + 1440) % 1440;
      const h = Math.floor(norm / 60);
      const min = norm % 60;
      const ap = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${String(h12).padStart(2, "0")}:${String(min).padStart(2, "0")} ${ap}`;
    };
    return `${f(startMin)} - ${f(endMin)}`;
  };

  // Standard 8-part daytime indices (0=sunrise..1st part, 7=last part)
  const rahuParts = [7, 1, 6, 4, 5, 3, 2];
  const yamaParts = [4, 3, 2, 1, 0, 6, 5];
  const kuliParts = [6, 5, 4, 3, 2, 1, 0];

  const rPart = rahuParts[weekdayIdx];
  const yPart = yamaParts[weekdayIdx];
  const kPart = kuliParts[weekdayIdx];

  // Kala Horai: Sun, Venus, Mercury, Moon, Saturn, Jupiter, Mars
  const horaiOrder = ["சூரியன்", "சுக்கிரன்", "புதன்", "சந்திரன்", "சனி", "வியாழன்", "செவ்வாய்"];
  const dayLordStartIdx = [0, 3, 6, 2, 5, 1, 4][weekdayIdx];
  const elapsedFromSunrise = birthMin >= sunriseMin ? birthMin - sunriseMin : birthMin + 1440 - sunriseMin;
  const horaiHourIdx = Math.floor(elapsedFromSunrise / 60);
  const horaiLord = horaiOrder[(dayLordStartIdx + horaiHourIdx) % 7];

  const noonMin = (sunriseMin + sunsetMin) / 2;
  const abhijit = fmtRange(noonMin - 24, noonMin + 24);
  const brahma = fmtRange(sunriseMin - 96, sunriseMin - 48);

  const nallaNeramByDay = [
    "07:30 AM - 08:30 AM",
    "06:15 AM - 07:15 AM",
    "07:45 AM - 08:45 AM",
    "09:15 AM - 10:15 AM",
    "10:30 AM - 11:30 AM",
    "09:15 AM - 10:15 AM",
    "07:30 AM - 08:30 AM",
  ];

  return {
    kalaHoraiTamil: `${horaiLord} ஓரை`,
    kalaHoraiLordTamil: horaiLord,
    rahuKalam: fmtRange(sunriseMin + rPart * eighth, sunriseMin + (rPart + 1) * eighth),
    yamagandam: fmtRange(sunriseMin + yPart * eighth, sunriseMin + (yPart + 1) * eighth),
    kuligai: fmtRange(sunriseMin + kPart * eighth, sunriseMin + (kPart + 1) * eighth),
    abhijitMuhurtham: abhijit,
    brahmaMuhurtham: brahma,
    nallaNeram: nallaNeramByDay[weekdayIdx],
  };
}

/**
 * Main Arcot Vakya Panchangam Jathagam Calculation Entry Point.
 */
export function calculateVakyaJathagam(input: BirthInput): JathagamResult {
  const tz = input.tzOffsetHours ?? 5.5;
  const calendar = mapGregorianToTamilCalendar(
    input.year,
    input.month,
    input.day,
    input.hour,
    input.minute,
    input.latitude,
    input.longitude,
    tz
  );

  const jd = calendar.julianDayUT;
  const weekdayIdx = calendar.sunriseInfo.effectiveTamilCivilDate.getUTCDay();
  const vaaram = VAARAM_LIST[weekdayIdx];

  const rawPlanets = computePlanetaryLongitudes(jd);
  const lagnamLon = computeLagnamLongitude(jd, input.latitude, input.longitude);

  const sunLon = rawPlanets.sun.lon;
  const moonLon = rawPlanets.moon.lon;

  // 1. Thithi
  const diffMoonSun = normalizeDeg(moonLon - sunLon);
  const thithiIdx = Math.floor(diffMoonSun / 12); // 0..29
  const thithiRem = 1 - (diffMoonSun % 12) / 12;
  const thithiRemNV = toNazhigaiVinadi(thithiRem, 1417);
  const isSukla = thithiIdx < 15;
  const thithiInPaksha = thithiIdx % 15;
  const thithiName =
    thithiIdx === 14
      ? "பௌர்ணமி"
      : thithiIdx === 29
      ? "அமாவாசை"
      : THITHI_NAMES_TAMIL[thithiInPaksha];

  const thithi: PanchangamLimb = {
    nameTamil: thithiName,
    nameEnglish: `Thithi ${thithiIdx + 1}`,
    number: thithiIdx + 1,
    pakshaTamil: isSukla ? "சுக்ல பக்ஷம் (வளர்பிறை)" : "கிருஷ்ண பக்ஷம் (தேய்பிறை)",
    remainingNazhigai: thithiRemNV.nazhigai,
    remainingVinadi: thithiRemNV.vinadi,
    remainingFormatted: thithiRemNV.formatted,
  };

  // 2. Nakshatram & Padham
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(moonLon / nakSpan) % 27;
  const nakFrac = (moonLon % nakSpan) / nakSpan;
  const padham = Math.floor(nakFrac * 4) + 1;
  const nakRemNV = toNazhigaiVinadi(1 - nakFrac, 1440);
  const nakMeta = NAKSHATRAMS[nakIdx];

  const nakshatram: PanchangamLimb = {
    nameTamil: nakMeta.tamil,
    nameEnglish: nakMeta.english,
    number: nakIdx + 1,
    padham,
    lordTamil: nakMeta.lordTamil,
    remainingNazhigai: nakRemNV.nazhigai,
    remainingVinadi: nakRemNV.vinadi,
    remainingFormatted: nakRemNV.formatted,
  };

  // 3. Namayogam
  const yogaSum = normalizeDeg(sunLon + moonLon);
  const yogaIdx = Math.floor(yogaSum / nakSpan) % 27;
  const yogaRemNV = toNazhigaiVinadi(1 - (yogaSum % nakSpan) / nakSpan, 1340);

  const namayogam: PanchangamLimb = {
    nameTamil: NAMAYOGAMS_TAMIL[yogaIdx],
    nameEnglish: `Yogam ${yogaIdx + 1}`,
    number: yogaIdx + 1,
    remainingNazhigai: yogaRemNV.nazhigai,
    remainingVinadi: yogaRemNV.vinadi,
    remainingFormatted: yogaRemNV.formatted,
  };

  // 4. Karnam
  const karanaIdx = Math.floor(diffMoonSun / 6); // 0..59
  let karanaName: string;
  if (karanaIdx === 0) karanaName = "கிம்ஸ்துக்னம்";
  else if (karanaIdx >= 57) {
    karanaName = ["சகுனி", "சதுஷ்பாதம்", "நாகவம்"][karanaIdx - 57];
  } else {
    karanaName = KARNAMS_MOVABLE[(karanaIdx - 1) % 7];
  }
  const karanaRemNV = toNazhigaiVinadi(1 - (diffMoonSun % 6) / 6, 708);

  const karnam: PanchangamLimb = {
    nameTamil: karanaName,
    nameEnglish: `Karnam ${karanaIdx + 1}`,
    number: karanaIdx + 1,
    remainingNazhigai: karanaRemNV.nazhigai,
    remainingVinadi: karanaRemNV.vinadi,
    remainingFormatted: karanaRemNV.formatted,
  };

  // Build PlanetPositions
  const orderedKeys: PlanetKey[] = [
    "lagnam",
    "sun",
    "moon",
    "mars",
    "mercury",
    "jupiter",
    "venus",
    "saturn",
    "rahu",
    "ketu",
  ];

  const planets: PlanetPosition[] = orderedKeys.map((key) => {
    const lon = key === "lagnam" ? lagnamLon : rawPlanets[key].lon;
    const retro = key === "lagnam" ? false : rawPlanets[key].retro;
    const rasiIdx = Math.floor(lon / 30) % 12;
    const degInRasi = lon % 30;
    const navIdx = getNavamsaRasiIndex(lon);
    const pNakIdx = Math.floor(lon / nakSpan) % 27;
    const pPadham = Math.floor(((lon % nakSpan) / nakSpan) * 4) + 1;

    return {
      key,
      tamilName: PLANET_META[key].tamil,
      shortTamil: PLANET_META[key].shortTamil,
      englishName: PLANET_META[key].english,
      longitudeDeg: lon,
      rasiIndex: rasiIdx,
      rasiTamil: RASIS_TAMIL[rasiIdx],
      degreeInRasi: degInRasi,
      degFormatted: formatDegMin(degInRasi),
      navamsaRasiIndex: navIdx,
      navamsaRasiTamil: RASIS_TAMIL[navIdx],
      nakshatraIndex: pNakIdx,
      nakshatraTamil: NAKSHATRAMS[pNakIdx].tamil,
      padham: pPadham,
      starLordTamil: NAKSHATRAMS[pNakIdx].lordTamil,
      isRetrograde: retro,
    };
  });

  const rasiChart: PlanetPosition[][] = Array.from({ length: 12 }, () => []);
  const navamsaChart: PlanetPosition[][] = Array.from({ length: 12 }, () => []);
  for (const p of planets) {
    rasiChart[p.rasiIndex].push(p);
    navamsaChart[p.navamsaRasiIndex].push(p);
  }

  const paadhasaram: PaadhasaramRow[] = planets.map((p, idx) => ({
    sno: idx + 1,
    nakshatraTamil: p.nakshatraTamil,
    padham: p.padham,
    planetTamil: p.tamilName + (p.isRetrograde && p.key !== "rahu" && p.key !== "ketu" ? " (வ)" : ""),
    planetKey: p.key,
    parvaiTamil: getPlanetaryAspectString(p),
    karakanTamil: PLANET_META[p.key].karakan,
    pagaiKalai: p.degFormatted,
    saramTamil: p.starLordTamil,
  }));

  const ashtavargam = computeAshtavargam(planets);

  const birthDateUTC = new Date(
    Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute) -
      tz * 3600_000
  );
  const { balance: dasaBalance, timeline: dasaTimeline } = computeVimshottariDasa(
    birthDateUTC,
    moonLon,
    input.latitude,
    input.longitude,
    tz
  );

  const { sunriseMin, sunsetMin } = computeSunriseSunsetMinutes(
    input.year,
    input.month,
    input.day,
    input.latitude,
    input.longitude,
    tz
  );
  const muhurtham = computeMuhurtham(
    weekdayIdx,
    sunriseMin,
    sunsetMin,
    input.hour * 60 + input.minute
  );

  const lagnaObj = planets[0];
  const moonObj = planets[2];

  return {
    input,
    calendar,
    vaaramTamil: vaaram.tamil,
    vaaramEnglish: vaaram.english,
    thithi,
    nakshatram,
    namayogam,
    karnam,
    janmaLagnam: lagnaObj.rasiTamil,
    chandraLagnam: moonObj.rasiTamil,
    amsaLagnam: lagnaObj.navamsaRasiTamil,
    muhurtham,
    planets,
    rasiChart,
    navamsaChart,
    paadhasaram,
    ashtavargam,
    dasaBalance,
    dasaTimeline,
  };
}

export { getTamilYearBySolarYear, TAMIL_MONTHS };
