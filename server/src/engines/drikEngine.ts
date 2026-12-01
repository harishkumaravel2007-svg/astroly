import * as Astronomy from 'astronomy-engine';
import { AyanamsaType, normalizeDeg } from './constants.js';

export interface PlanetRawPosition {
  planet: string;
  tropicalLongitude: number;
  siderealLongitude: number;
  speedDegPerDay: number;
  isRetrograde: boolean;
  isCombust: boolean;
}

/**
 * Computes Ayanamsa in degrees for a given Julian Day / Date.
 * Lahiri (Chitra Paksha): ~23.853055 deg at J2000.0 (2000-01-01 12:00 TT), precession ~50.29"/year
 * Vakya Traditional: 54"/year from Kaliyuga/499 CE epoch (~22.65 deg at J2000, ~23.04 deg in 2026)
 * Raman: ~22.41 deg at J2000
 * KP (Krishnamurti): ~23.75 deg at J2000
 */
export function getAyanamsaDeg(date: Date, ayanamsa: AyanamsaType = 'LAHIRI'): number {
  const j2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
  const yearsSinceJ2000 = (date.getTime() - j2000) / (365.242199 * 86400 * 1000);

  switch (ayanamsa) {
    case 'VAKYA_TRADITIONAL':
      // Traditional Vakya 54 arcsec/year rate (~22.658 deg at J2000)
      return 22.658 + yearsSinceJ2000 * (54.0 / 3600);
    case 'RAMAN':
      return 22.4106 + yearsSinceJ2000 * (50.29 / 3600);
    case 'KP':
      return 23.7525 + yearsSinceJ2000 * (50.29 / 3600);
    case 'LAHIRI':
    default:
      return 23.853056 + yearsSinceJ2000 * (50.290966 / 3600);
  }
}

/**
 * Mean Lunar Node (Rahu) tropical longitude in degrees.
 */
function getMeanRahuTropical(date: Date): number {
  const j2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
  const t = (date.getTime() - j2000) / (36525.0 * 86400 * 1000); // Julian centuries
  const omega = 125.04452 - 1934.136261 * t + 0.0020708 * t * t + (t * t * t) / 450000;
  return normalizeDeg(omega);
}

const PLANET_BODIES: Array<{ name: string; body: Astronomy.Body }> = [
  { name: 'Sun', body: Astronomy.Body.Sun },
  { name: 'Moon', body: Astronomy.Body.Moon },
  { name: 'Mars', body: Astronomy.Body.Mars },
  { name: 'Mercury', body: Astronomy.Body.Mercury },
  { name: 'Jupiter', body: Astronomy.Body.Jupiter },
  { name: 'Venus', body: Astronomy.Body.Venus },
  { name: 'Saturn', body: Astronomy.Body.Saturn },
];

const COMBUSTION_ORBS: Record<string, number> = {
  Moon: 12,
  Mars: 17,
  Mercury: 14,
  Jupiter: 11,
  Venus: 10,
  Saturn: 15,
};

function getGeocentricEclipticLon(body: Astronomy.Body, date: Date): number {
  const time = Astronomy.MakeTime(date);
  if (body === Astronomy.Body.Sun) {
    return normalizeDeg(Astronomy.SunPosition(time).elon);
  }
  if (body === Astronomy.Body.Moon) {
    return normalizeDeg(Astronomy.EclipticGeoMoon(time).lon);
  }
  const geoVec = Astronomy.GeoVector(body, time, true);
  const ecl = Astronomy.Ecliptic(geoVec);
  return normalizeDeg(ecl.elon);
}

/**
 * Drik Ganitha (Modern Astronomical) Planetary Longitudes using astronomy-engine.
 */
export function computeDrikPlanets(
  date: Date,
  ayanamsa: AyanamsaType = 'LAHIRI'
): { planets: PlanetRawPosition[]; ayanamsaDeg: number } {
  const ayanamsaDeg = getAyanamsaDeg(date, ayanamsa);
  const dtPrev = new Date(date.getTime() - 12 * 3600 * 1000);
  const dtNext = new Date(date.getTime() + 12 * 3600 * 1000);

  const sunLonTrop = getGeocentricEclipticLon(Astronomy.Body.Sun, date);
  const sunLonSid = normalizeDeg(sunLonTrop - ayanamsaDeg);

  const planets: PlanetRawPosition[] = [];

  for (const item of PLANET_BODIES) {
    const lon = getGeocentricEclipticLon(item.body, date);
    const lonPrev = getGeocentricEclipticLon(item.body, dtPrev);
    const lonNext = getGeocentricEclipticLon(item.body, dtNext);
    let diff = lonNext - lonPrev;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const speedDegPerDay = diff;
    const isRetrograde = item.name !== 'Sun' && item.name !== 'Moon' && speedDegPerDay < 0;

    const sidLon = normalizeDeg(lon - ayanamsaDeg);
    let sunDiff = Math.abs(sidLon - sunLonSid);
    if (sunDiff > 180) sunDiff = 360 - sunDiff;
    const orb = COMBUSTION_ORBS[item.name] ?? 0;
    const isCombust = orb > 0 && sunDiff <= orb;

    planets.push({
      planet: item.name,
      tropicalLongitude: lon,
      siderealLongitude: sidLon,
      speedDegPerDay,
      isRetrograde,
      isCombust,
    });
  }

  // Rahu & Ketu (always retrograde)
  const rahuTrop = getMeanRahuTropical(date);
  const rahuSid = normalizeDeg(rahuTrop - ayanamsaDeg);
  const ketuTrop = normalizeDeg(rahuTrop + 180);
  const ketuSid = normalizeDeg(rahuSid + 180);

  planets.push({
    planet: 'Rahu',
    tropicalLongitude: rahuTrop,
    siderealLongitude: rahuSid,
    speedDegPerDay: -0.05295,
    isRetrograde: true,
    isCombust: false,
  });

  planets.push({
    planet: 'Ketu',
    tropicalLongitude: ketuTrop,
    siderealLongitude: ketuSid,
    speedDegPerDay: -0.05295,
    isRetrograde: true,
    isCombust: false,
  });

  return { planets, ayanamsaDeg };
}

/**
 * Computes Sidereal Ascendant (Lagna) in degrees [0, 360).
 */
export function computeSiderealLagna(
  date: Date,
  latitude: number,
  longitude: number,
  ayanamsaDeg: number
): number {
  const time = Astronomy.MakeTime(date);
  // Greenwich Apparent Sidereal Time in hours
  const gastHours = Astronomy.SiderealTime(time);
  const lstDeg = normalizeDeg(gastHours * 15 + longitude);
  const lstRad = (lstDeg * Math.PI) / 180;
  const latRad = (latitude * Math.PI) / 180;
  // Obliquity of ecliptic (~23.4393 deg)
  const epsRad = (23.439291 * Math.PI) / 180;

  const y = -Math.cos(lstRad);
  const x = Math.sin(lstRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad);
  let ascTrop = (Math.atan2(y, x) * 180) / Math.PI;
  ascTrop = normalizeDeg(ascTrop);

  // Ensure correct quadrant relative to RAMC (LST)
  const ramc = lstDeg;
  let diff = normalizeDeg(ascTrop - ramc);
  if (diff > 180) {
    // atan2(-cos, ...) can be 180 deg off depending on convention; standard formula:
    // tan(Asc) = cos(RAMC) / -(sin(RAMC)*cos(eps) + tan(lat)*sin(eps))
  }
  // Standard astronomical Ascendant formula:
  const y2 = Math.cos(lstRad);
  const x2 = -(Math.sin(lstRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  const ascStd = normalizeDeg((Math.atan2(y2, x2) * 180) / Math.PI);
  return normalizeDeg(ascStd - ayanamsaDeg);
}

/**
 * Formats a Date into HH:MM AM/PM in the given IANA timezone.
 */
export function formatTimeInZone(date: Date | null, timezone: string): string {
  if (!date) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

/**
 * Computes exact Sunrise, Sunset, Moonrise, Moonset for a local calendar date (YYYY-MM-DD) & location.
 */
export function computeRiseSetTimes(
  dateStr: string,
  latitude: number,
  longitude: number,
  timezone: string
): {
  sunriseDate: Date | null;
  sunsetDate: Date | null;
  moonriseDate: Date | null;
  moonsetDate: Date | null;
  sunrise: string;
  sunset: string;
  moonrise: string;
  moonset: string;
} {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  // Start search around local midnight (approx UTC offset from longitude)
  const approxOffsetMs = (longitude / 15) * 3600 * 1000;
  const [y, m, d] = dateStr.split('-').map(Number);
  const localMidnightApprox = new Date(Date.UTC(y, m - 1, d, 0, 0, 0) - approxOffsetMs);
  const searchStart = Astronomy.MakeTime(localMidnightApprox);

  const sr = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, searchStart, 1.2);
  const ss = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, sr ? sr.date : searchStart, 1.2);
  const mr = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, searchStart, 1.2);
  const ms = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, searchStart, 1.2);

  const sunriseDate = sr ? sr.date : null;
  const sunsetDate = ss ? ss.date : null;
  const moonriseDate = mr ? mr.date : null;
  const moonsetDate = ms ? ms.date : null;

  return {
    sunriseDate,
    sunsetDate,
    moonriseDate,
    moonsetDate,
    sunrise: formatTimeInZone(sunriseDate, timezone),
    sunset: formatTimeInZone(sunsetDate, timezone),
    moonrise: formatTimeInZone(moonriseDate, timezone),
    moonset: formatTimeInZone(moonsetDate, timezone),
  };
}
