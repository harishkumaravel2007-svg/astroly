/**
 * Arcot Vakya Panchangam — 60 Tamil Years Cycle, Months, Ayanam, Rithu,
 * Traditional Eras, and Solar / Sunrise / Udhayathi Nazhigai Helpers.
 */

export interface TamilYearInfo {
  index: number; // 1 to 60
  tamil: string;
  english: string;
}

export interface TamilMonthInfo {
  index: number; // 1 to 12 (Chithirai = 1 .. Panguni = 12)
  tamil: string;
  english: string;
  rasiTamil: string;
  rasiEnglish: string;
  ayanamTamil: "உத்தராயணம்" | "தக்ஷிணாயணம்";
  ayanamEnglish: "Uttarayanam" | "Dakshinayanam";
  rithuTamil: string;
  rithuEnglish: string;
}

export interface TraditionalEras {
  salivahanaSaka: number; // சாலிய வாகன சகாப்தம்
  kaliyugadi: number;     // கலியுகாதி
  kollamAndu: number;     // கொல்லம் ஆண்டு
  fasli: number;          // பசலி
  hijri: number;          // ஹிஜிரி
}

export interface SunriseUdhayathiInfo {
  sunriseDate: Date;
  sunsetDate: Date;
  sunriseFormatted: string; // e.g. "06:08 AM"
  sunsetFormatted: string;
  isBeforeSunrise: boolean;
  /** Elapsed time from effective Tamil sunrise in minutes */
  udhayathiMinutes: number;
  /** Udhayathi Nazhigai (0..59) */
  nazhigai: number;
  /** Udhayathi Vinadi (0..59) */
  vinadi: number;
  /** Formatted string e.g. "12 நாழிகை 24 விநாடி" */
  udhayathiFormatted: string;
  /** Effective Tamil civil date (previous Gregorian day if before sunrise) */
  effectiveTamilCivilDate: Date;
}

export interface TamilCalendarMapping {
  tamilYear: TamilYearInfo;
  solarYear: number;
  tamilMonth: TamilMonthInfo;
  tamilDay: number;
  eras: TraditionalEras;
  sunriseInfo: SunriseUdhayathiInfo;
  julianDayUT: number;
  siderealSunLongitudeDeg: number;
}

export const TAMIL_YEARS_60: readonly TamilYearInfo[] = [
  { index: 1, tamil: "பிரபவ", english: "Prabhava" },
  { index: 2, tamil: "விபவ", english: "Vibhava" },
  { index: 3, tamil: "சுக்ல", english: "Sukla" },
  { index: 4, tamil: "பிரமோதூத", english: "Pramodhoota" },
  { index: 5, tamil: "பிரஜோற்பத்தி", english: "Prajothpatti" },
  { index: 6, tamil: "ஆங்கீரச", english: "Aangirasa" },
  { index: 7, tamil: "ஸ்ரீமுக", english: "Srimukha" },
  { index: 8, tamil: "பவ", english: "Bhava" },
  { index: 9, tamil: "யுவ", english: "Yuva" },
  { index: 10, tamil: "தாது", english: "Dhatu" },
  { index: 11, tamil: "ஈஸ்வர", english: "Eeswara" },
  { index: 12, tamil: "வெகுதான்ய", english: "Vehudhanya" },
  { index: 13, tamil: "பிரமாதி", english: "Pramathi" },
  { index: 14, tamil: "விக்ரம", english: "Vikrama" },
  { index: 15, tamil: "விஷு", english: "Vishu" },
  { index: 16, tamil: "சித்திரபானு", english: "Chitrabhanu" },
  { index: 17, tamil: "சுபானு", english: "Subhanu" },
  { index: 18, tamil: "தாரண", english: "Tharana" },
  { index: 19, tamil: "பார்த்திப", english: "Parthiba" },
  { index: 20, tamil: "விய", english: "Viya" },
  { index: 21, tamil: "சர்வஜித்", english: "Sarvajith" },
  { index: 22, tamil: "சர்வதாரி", english: "Sarvadhari" },
  { index: 23, tamil: "விரோதி", english: "Virodhi" },
  { index: 24, tamil: "விக்ருதி", english: "Vikruthi" },
  { index: 25, tamil: "கர", english: "Kara" },
  { index: 26, tamil: "நந்தன", english: "Nandana" },
  { index: 27, tamil: "விஜய", english: "Vijaya" },
  { index: 28, tamil: "ஜய", english: "Jaya" },
  { index: 29, tamil: "மன்மத", english: "Manmatha" },
  { index: 30, tamil: "துர்முகி", english: "Durmukhi" },
  { index: 31, tamil: "ஹேவிளம்பி", english: "Hevilambi" },
  { index: 32, tamil: "விளம்பி", english: "Vilambi" },
  { index: 33, tamil: "விகாரி", english: "Vikari" },
  { index: 34, tamil: "சார்வரி", english: "Sarvari" },
  { index: 35, tamil: "பிலவ", english: "Plava" },
  { index: 36, tamil: "சுபகிருது", english: "Subhakrithu" },
  { index: 37, tamil: "சோபகிருது", english: "Sobhakrithu" },
  { index: 38, tamil: "குரோதி", english: "Krodhi" },
  { index: 39, tamil: "விசுவாவசு", english: "Viswavasu" },
  { index: 40, tamil: "பராபவ", english: "Parabhava" },
  { index: 41, tamil: "பிலவங்க", english: "Plavanga" },
  { index: 42, tamil: "கீலக", english: "Keelaka" },
  { index: 43, tamil: "சௌமிய", english: "Saumya" },
  { index: 44, tamil: "சாதாரண", english: "Sadharana" },
  { index: 45, tamil: "விரோதிகிருது", english: "Virodhikrithu" },
  { index: 46, tamil: "பரிதாபி", english: "Paridhapi" },
  { index: 47, tamil: "பிரமாதீச", english: "Pramadheecha" },
  { index: 48, tamil: "ஆனந்த", english: "Ananda" },
  { index: 49, tamil: "ராக்ஷச", english: "Rakshasa" },
  { index: 50, tamil: "நள", english: "Nala" },
  { index: 51, tamil: "பிங்கள", english: "Pingala" },
  { index: 52, tamil: "காளயுக்தி", english: "Kalayukthi" },
  { index: 53, tamil: "சித்தார்த்தி", english: "Siddharthi" },
  { index: 54, tamil: "ரௌத்திரி", english: "Raudhri" },
  { index: 55, tamil: "துன்மதி", english: "Dunmathi" },
  { index: 56, tamil: "துந்துபி", english: "Dundubhi" },
  { index: 57, tamil: "ருத்ரோத்காரி", english: "Rudhrodhgari" },
  { index: 58, tamil: "ரக்தாக்ஷி", english: "Raktakshi" },
  { index: 59, tamil: "குரோதன", english: "Krodhana" },
  { index: 60, tamil: "அட்சய", english: "Akshaya" },
] as const;

export const TAMIL_MONTHS: readonly TamilMonthInfo[] = [
  {
    index: 1,
    tamil: "சித்திரை",
    english: "Chithirai",
    rasiTamil: "மேஷம்",
    rasiEnglish: "Mesham",
    ayanamTamil: "உத்தராயணம்",
    ayanamEnglish: "Uttarayanam",
    rithuTamil: "வசந்த ருது",
    rithuEnglish: "Vasantha Rithu",
  },
  {
    index: 2,
    tamil: "வைகாசி",
    english: "Vaikasi",
    rasiTamil: "ரிஷபம்",
    rasiEnglish: "Rishabam",
    ayanamTamil: "உத்தராயணம்",
    ayanamEnglish: "Uttarayanam",
    rithuTamil: "வசந்த ருது",
    rithuEnglish: "Vasantha Rithu",
  },
  {
    index: 3,
    tamil: "ஆனி",
    english: "Aani",
    rasiTamil: "மிதுனம்",
    rasiEnglish: "Mithunam",
    ayanamTamil: "உத்தராயணம்",
    ayanamEnglish: "Uttarayanam",
    rithuTamil: "கிரீஷ்ம ருது",
    rithuEnglish: "Greeshma Rithu",
  },
  {
    index: 4,
    tamil: "ஆடி",
    english: "Aadi",
    rasiTamil: "கடகம்",
    rasiEnglish: "Kadagam",
    ayanamTamil: "தக்ஷிணாயணம்",
    ayanamEnglish: "Dakshinayanam",
    rithuTamil: "கிரீஷ்ம ருது",
    rithuEnglish: "Greeshma Rithu",
  },
  {
    index: 5,
    tamil: "ஆவணி",
    english: "Aavani",
    rasiTamil: "சிம்மம்",
    rasiEnglish: "Simmam",
    ayanamTamil: "தக்ஷிணாயணம்",
    ayanamEnglish: "Dakshinayanam",
    rithuTamil: "வர்ஷ ருது",
    rithuEnglish: "Varsha Rithu",
  },
  {
    index: 6,
    tamil: "புரட்டாசி",
    english: "Purattasi",
    rasiTamil: "கன்னி",
    rasiEnglish: "Kanni",
    ayanamTamil: "தக்ஷிணாயணம்",
    ayanamEnglish: "Dakshinayanam",
    rithuTamil: "வர்ஷ ருது",
    rithuEnglish: "Varsha Rithu",
  },
  {
    index: 7,
    tamil: "ஐப்பசி",
    english: "Aippasi",
    rasiTamil: "துலாம்",
    rasiEnglish: "Thulam",
    ayanamTamil: "தக்ஷிணாயணம்",
    ayanamEnglish: "Dakshinayanam",
    rithuTamil: "சரத் ருது",
    rithuEnglish: "Sarath Rithu",
  },
  {
    index: 8,
    tamil: "கார்த்திகை",
    english: "Karthigai",
    rasiTamil: "விருச்சிகம்",
    rasiEnglish: "Viruchigam",
    ayanamTamil: "தக்ஷிணாயணம்",
    ayanamEnglish: "Dakshinayanam",
    rithuTamil: "சரத் ருது",
    rithuEnglish: "Sarath Rithu",
  },
  {
    index: 9,
    tamil: "மார்கழி",
    english: "Margazhi",
    rasiTamil: "தனுசு",
    rasiEnglish: "Dhanusu",
    ayanamTamil: "தக்ஷிணாயணம்",
    ayanamEnglish: "Dakshinayanam",
    rithuTamil: "ஹேமந்த ருது",
    rithuEnglish: "Hemantha Rithu",
  },
  {
    index: 10,
    tamil: "தை",
    english: "Thai",
    rasiTamil: "மகரம்",
    rasiEnglish: "Magaram",
    ayanamTamil: "உத்தராயணம்",
    ayanamEnglish: "Uttarayanam",
    rithuTamil: "ஹேமந்த ருது",
    rithuEnglish: "Hemantha Rithu",
  },
  {
    index: 11,
    tamil: "மாசி",
    english: "Maasi",
    rasiTamil: "கும்பம்",
    rasiEnglish: "Kumbam",
    ayanamTamil: "உத்தராயணம்",
    ayanamEnglish: "Uttarayanam",
    rithuTamil: "சிசிர ருது",
    rithuEnglish: "Sisira Rithu",
  },
  {
    index: 12,
    tamil: "பங்குனி",
    english: "Panguni",
    rasiTamil: "மீனம்",
    rasiEnglish: "Meenam",
    ayanamTamil: "உத்தராயணம்",
    ayanamEnglish: "Uttarayanam",
    rithuTamil: "சிசிர ருது",
    rithuEnglish: "Sisira Rithu",
  },
] as const;

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function normalizeDeg(deg: number): number {
  const res = deg % 360;
  return res < 0 ? res + 360 : res;
}

/**
 * Compute Julian Day (UT) from a UTC Date or local components with timezone offset.
 */
export function toJulianDayUT(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  tzOffsetHours = 5.5
): number {
  const utcDecimalHour = hour + minute / 60 + second / 3600 - tzOffsetHours;
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    utcDecimalHour / 24 +
    B -
    1524.5
  );
}

/**
 * Vakya / Lahiri-aligned Ayanamsa (Chitra Paksha / Arcot Vakya epoch).
 * At J2000.0 (JD 2451545.0), Ayanamsa ≈ 23.854° + 50.29"/year precession.
 */
export function computeAyanamsa(jd: number): number {
  const tCenturies = (jd - 2451545.0) / 36525.0;
  return 23.8541 + 1.396971 * tCenturies;
}

/**
 * Tropical & Sidereal Solar Longitude (degrees 0..360) for a given Julian Day (UT).
 */
export function computeSunLongitudes(jd: number): {
  tropical: number;
  sidereal: number;
  ayanamsa: number;
} {
  const d = jd - 2451545.0;
  const g = normalizeDeg(357.52911 + 0.9856002817 * d);
  const q = normalizeDeg(280.46646 + 0.98564736 * d);
  const gRad = g * DEG2RAD;
  const tropical = normalizeDeg(
    q + 1.914602 * Math.sin(gRad) + 0.019993 * Math.sin(2 * gRad)
  );
  const ayanamsa = computeAyanamsa(jd);
  const sidereal = normalizeDeg(tropical - ayanamsa);
  return { tropical, sidereal, ayanamsa };
}

/**
 * Approximate sunrise and sunset local time (in minutes from local midnight)
 * using NOAA solar declination and equation of time formulas.
 */
export function computeSunriseSunsetMinutes(
  year: number,
  month: number,
  day: number,
  latitude: number,
  longitude: number,
  tzOffsetHours = 5.5
): { sunriseMin: number; sunsetMin: number } {
  const jdNoon = toJulianDayUT(year, month, day, 12, 0, 0, tzOffsetHours);
  const n = jdNoon - 2451545.0;

  // Mean anomaly and ecliptic longitude
  const M = normalizeDeg(357.5291 + 0.98560028 * n) * DEG2RAD;
  const L = normalizeDeg(280.4665 + 0.98564736 * n + 1.9146 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * DEG2RAD;

  // Obliquity of ecliptic
  const eps = (23.4393 - 0.0000004 * n) * DEG2RAD;
  // Solar declination
  const sinDec = Math.sin(eps) * Math.sin(L);
  const dec = Math.asin(sinDec);

  // Equation of time (minutes)
  const y = Math.tan(eps / 2) ** 2;
  const L0 = normalizeDeg(280.4665 + 0.98564736 * n) * DEG2RAD;
  const eqTime =
    4 *
    RAD2DEG *
    (y * Math.sin(2 * L0) -
      2 * 0.0167086 * Math.sin(M) +
      4 * 0.0167086 * y * Math.sin(M) * Math.cos(2 * L0) -
      0.5 * y * y * Math.sin(4 * L0) -
      1.25 * 0.0167086 ** 2 * Math.sin(2 * M));

  // Hour angle for sunrise/sunset (zenith 90.833 deg)
  const latRad = latitude * DEG2RAD;
  const cosH =
    (Math.cos(90.833 * DEG2RAD) - Math.sin(latRad) * Math.sin(dec)) /
    (Math.cos(latRad) * Math.cos(dec));

  const clampedCosH = Math.max(-1, Math.min(1, cosH));
  const Hdeg = Math.acos(clampedCosH) * RAD2DEG;

  const solarNoonMin = 720 - 4 * longitude - eqTime + tzOffsetHours * 60;
  const sunriseMin = solarNoonMin - 4 * Hdeg;
  const sunsetMin = solarNoonMin + 4 * Hdeg;

  return { sunriseMin, sunsetMin };
}

function formatMinutesAs12Hour(totalMinutes: number): string {
  const norm = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Compute Sunrise, Sunset, and Udhayathi Nazhigai / Vinadi for a given birth date/time & place.
 */
export function computeSunriseAndUdhayathi(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  latitude: number,
  longitude: number,
  tzOffsetHours = 5.5
): SunriseUdhayathiInfo {
  const { sunriseMin, sunsetMin } = computeSunriseSunsetMinutes(
    year,
    month,
    day,
    latitude,
    longitude,
    tzOffsetHours
  );

  const birthMin = hour * 60 + minute;
  const isBeforeSunrise = birthMin < sunriseMin;

  let refSunriseMin = sunriseMin;
  let effectiveDate = new Date(Date.UTC(year, month - 1, day));

  if (isBeforeSunrise) {
    effectiveDate = new Date(Date.UTC(year, month - 1, day - 1));
    const prevSun = computeSunriseSunsetMinutes(
      effectiveDate.getUTCFullYear(),
      effectiveDate.getUTCMonth() + 1,
      effectiveDate.getUTCDate(),
      latitude,
      longitude,
      tzOffsetHours
    );
    refSunriseMin = prevSun.sunriseMin - 1440;
  }

  const udhayathiMinutes = Math.max(0, birthMin - refSunriseMin);
  // 1 Nazhigai = 24 minutes, 1 Vinadi = 0.4 minutes (24 seconds)
  const totalVinadi = Math.round(udhayathiMinutes * 2.5);
  const nazhigai = Math.floor(totalVinadi / 60) % 60;
  const vinadi = totalVinadi % 60;

  const baseMidnight = new Date(Date.UTC(year, month - 1, day));
  const sunriseDate = new Date(baseMidnight.getTime() + sunriseMin * 60_000);
  const sunsetDate = new Date(baseMidnight.getTime() + sunsetMin * 60_000);

  return {
    sunriseDate,
    sunsetDate,
    sunriseFormatted: formatMinutesAs12Hour(sunriseMin),
    sunsetFormatted: formatMinutesAs12Hour(sunsetMin),
    isBeforeSunrise,
    udhayathiMinutes,
    nazhigai,
    vinadi,
    udhayathiFormatted: `${nazhigai} நாழிகை ${vinadi} விநாடி`,
    effectiveTamilCivilDate: effectiveDate,
  };
}

/**
 * Get the 60-year Tamil Year from a Tamil solar year (e.g. 2026 -> 40 பராபவ).
 */
export function getTamilYearBySolarYear(solarYear: number): TamilYearInfo {
  const zeroBased = (((solarYear - 1987) % 60) + 60) % 60;
  return TAMIL_YEARS_60[zeroBased];
}

/**
 * Find the exact Tamil solar month & day for a given Gregorian date/time & location.
 * Uses Vakya/Sidereal solar ingress (Sankranti) with Tamil sunset rule:
 * if Sankranti occurs before sunset, that civil day is day 1 of the new month.
 */
export function mapGregorianToTamilCalendar(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  latitude = 12.9249, // Arcot default
  longitude = 79.3333,
  tzOffsetHours = 5.5
): TamilCalendarMapping {
  const sunriseInfo = computeSunriseAndUdhayathi(
    year,
    month,
    day,
    hour,
    minute,
    latitude,
    longitude,
    tzOffsetHours
  );

  const jdBirth = toJulianDayUT(year, month, day, hour, minute, 0, tzOffsetHours);
  const sunAtBirth = computeSunLongitudes(jdBirth);

  // Use effective Tamil civil date (sunrise-to-sunrise)
  const effY = sunriseInfo.effectiveTamilCivilDate.getUTCFullYear();
  const effM = sunriseInfo.effectiveTamilCivilDate.getUTCMonth() + 1;
  const effD = sunriseInfo.effectiveTamilCivilDate.getUTCDate();

  const { sunsetMin } = computeSunriseSunsetMinutes(
    effY,
    effM,
    effD,
    latitude,
    longitude,
    tzOffsetHours
  );
  const jdSunset = toJulianDayUT(
    effY,
    effM,
    effD,
    Math.floor(sunsetMin / 60),
    Math.round(sunsetMin % 60),
    0,
    tzOffsetHours
  );
  const sunAtSunset = computeSunLongitudes(jdSunset);
  const rasiIdx = Math.floor(sunAtSunset.sidereal / 30) % 12; // 0 = Mesha (Chithirai)
  const tamilMonth = TAMIL_MONTHS[rasiIdx];

  // Walk backwards day-by-day (up to 33 days) to find the first day of this Tamil month
  let tamilDay = 1;
  for (let offset = 1; offset <= 33; offset++) {
    const prevDate = new Date(Date.UTC(effY, effM - 1, effD - offset));
    const pY = prevDate.getUTCFullYear();
    const pM = prevDate.getUTCMonth() + 1;
    const pD = prevDate.getUTCDate();
    const prevSunTimes = computeSunriseSunsetMinutes(
      pY,
      pM,
      pD,
      latitude,
      longitude,
      tzOffsetHours
    );
    const jdPrevSunset = toJulianDayUT(
      pY,
      pM,
      pD,
      Math.floor(prevSunTimes.sunsetMin / 60),
      Math.round(prevSunTimes.sunsetMin % 60),
      0,
      tzOffsetHours
    );
    const prevRasi = Math.floor(computeSunLongitudes(jdPrevSunset).sidereal / 30) % 12;
    if (prevRasi !== rasiIdx) {
      tamilDay = offset;
      break;
    }
  }

  // Determine Tamil Solar Year: if month is Thai..Panguni (index 10..12) and Gregorian month <= 4,
  // solarYear is Gregorian year - 1; if Chithirai..Margazhi, solarYear is Gregorian year.
  let solarYear = effY;
  if (tamilMonth.index >= 10 && effM <= 4) {
    solarYear = effY - 1;
  } else if (tamilMonth.index === 1 && effM === 4 && tamilDay >= 1) {
    solarYear = effY;
  }

  const tamilYear = getTamilYearBySolarYear(solarYear);

  // Traditional Eras
  const salivahanaSaka = solarYear - 78;
  const kaliyugadi = solarYear + 3101;
  const kollamAndu = tamilMonth.index >= 5 ? solarYear - 824 : solarYear - 825;
  const fasli = tamilMonth.index >= 4 ? solarYear - 590 : solarYear - 591;
  const hijri = Math.floor(((jdBirth - 1948439.5) * 30) / 10631) + 1;

  return {
    tamilYear,
    solarYear,
    tamilMonth,
    tamilDay,
    eras: {
      salivahanaSaka,
      kaliyugadi,
      kollamAndu,
      fasli,
      hijri,
    },
    sunriseInfo,
    julianDayUT: jdBirth,
    siderealSunLongitudeDeg: sunAtBirth.sidereal,
  };
}
