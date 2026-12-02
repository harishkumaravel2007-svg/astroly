import { AyanamsaType, normalizeDeg } from './constants.js';
import { getAyanamsaDeg, PlanetRawPosition } from './drikEngine.js';

/**
 * Kaliyuga Epoch in Julian Days: Feb 18, 3102 BCE (Julian) 00:00 Ujjain/Lanka
 * JD = 588465.5 (midnight) or 588465.75 (sunrise 6 AM IST)
 */
const KALI_EPOCH_JD = 588465.75;
const MAHAYUGA_DAYS = 1577917828; // Surya Siddhanta civil days in a Mahayuga

/**
 * Revolutions in a Mahayuga (4,320,000 years) per Surya Siddhanta / Vakyakarana
 */
const REVOLUTIONS: Record<string, number> = {
  Sun: 4320000,
  Moon: 57753336,
  MoonApogee: 488203,
  Rahu: -232238, // Retrograde
  Mars: 2296832,
  MercurySighra: 17937060,
  Jupiter: 364220,
  VenusSighra: 7022376,
  Saturn: 146568,
};

const MANDA_APOGEE: Record<string, number> = {
  Sun: 77.28,
  Mars: 130.0,
  Mercury: 220.45,
  Jupiter: 171.3,
  Venus: 79.83,
  Saturn: 236.6,
};

const MANDA_EPICYCLE_DEG: Record<string, number> = {
  Sun: 2.17,
  Moon: 5.02, // ~31.5/360 rad -> ~5.02 deg max equation of center (Chandravakya)
  Mars: 11.5,
  Mercury: 4.5,
  Jupiter: 5.1,
  Venus: 2.1,
  Saturn: 7.7,
};

const SIGHRA_EPICYCLE_FACTOR: Record<string, number> = {
  Mars: 0.656,
  Mercury: 0.387,
  Jupiter: 0.192,
  Venus: 0.723,
  Saturn: 0.105,
};

export function dateToJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Computes Ahargana (days elapsed since Kaliyuga epoch).
 */
export function getAhargana(date: Date): number {
  const jd = dateToJulianDay(date);
  return jd - KALI_EPOCH_JD;
}

function meanLongitude(ahargana: number, revsPerMahayuga: number, epochOffset = 0): number {
  const revs = (ahargana * revsPerMahayuga) / MAHAYUGA_DAYS;
  return normalizeDeg((revs % 1) * 360 + epochOffset);
}

function degToRad(d: number): number {
  return (d * Math.PI) / 180;
}

function radToDeg(r: number): number {
  return (r * 180) / Math.PI;
}

/**
 * Computes Vakya Sidereal Planetary Longitudes using Surya Siddhanta / Vakyakarana equations.
 * Note: Vakya directly yields Sidereal (Nirayana) longitudes!
 */
export function computeVakyaPlanets(
  date: Date,
  ayanamsa: AyanamsaType = 'VAKYA_TRADITIONAL'
): { planets: PlanetRawPosition[]; ayanamsaDeg: number; ahargana: number } {
  const ahargana = getAhargana(date);
  const ayanamsaDeg = getAyanamsaDeg(date, ayanamsa);

  const computeAt = (aha: number) => {
    // 1. Sun (Ravi) - Madhyama + Manda-phala
    const sunMean = meanLongitude(aha, REVOLUTIONS.Sun);
    const sunAnomaly = degToRad(sunMean - MANDA_APOGEE.Sun);
    const sunTrue = normalizeDeg(sunMean - MANDA_EPICYCLE_DEG.Sun * Math.sin(sunAnomaly));

    // 2. Moon (Chandra) - 248-day Chandravakya anomaly cycle + Manda-phala + Evection term + Vakyakarana Bija
    // Vakyakarana Bija (~+7.4° at Kali 5100+) corrects secular lunar drift over 5,127 years since Kaliyuga epoch
    const moonBijaDeg = 7.4;
    const moonMean = meanLongitude(aha, REVOLUTIONS.Moon, moonBijaDeg);
    const moonApogee = meanLongitude(aha, REVOLUTIONS.MoonApogee, 90.0);
    const moonAnomaly = degToRad(moonMean - moonApogee);
    // Classical Chandravakya primary + secondary harmonic
    const moonEq =
      MANDA_EPICYCLE_DEG.Moon * Math.sin(moonAnomaly) +
      0.21 * Math.sin(2 * moonAnomaly) +
      1.27 * Math.sin(degToRad(2 * (moonMean - sunMean) - (moonMean - moonApogee)));
    const moonTrue = normalizeDeg(moonMean - moonEq);

    // 3. Rahu & Ketu
    const rahuTrue = meanLongitude(aha, REVOLUTIONS.Rahu, 180.0);
    const ketuTrue = normalizeDeg(rahuTrue + 180);

    // 4. Five Tara-grahas (Mars, Mercury, Jupiter, Venus, Saturn)
    const taraNames = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
    const taraResult: Record<string, number> = {};

    for (const name of taraNames) {
      const isInferior = name === 'Mercury' || name === 'Venus';
      const heliocentricMean = isInferior
        ? meanLongitude(aha, REVOLUTIONS[`${name}Sighra`])
        : meanLongitude(aha, REVOLUTIONS[name]);

      // Apply Manda equation to get True Heliocentric (Sphuta)
      const mandaAnom = degToRad(heliocentricMean - MANDA_APOGEE[name]);
      const mandaCorr = MANDA_EPICYCLE_DEG[name] * Math.sin(mandaAnom);
      const trueHelio = normalizeDeg(heliocentricMean - mandaCorr);

      // Apply Sighra equation (Sun-planet geometric projection -> Geocentric)
      const k = SIGHRA_EPICYCLE_FACTOR[name];
      if (isInferior) {
        const diff = degToRad(trueHelio - sunTrue);
        const sighraCorr = radToDeg(Math.atan2(k * Math.sin(diff), 1 + k * Math.cos(diff)));
        taraResult[name] = normalizeDeg(sunTrue + sighraCorr);
      } else {
        const diff = degToRad(sunTrue - trueHelio);
        const sighraCorr = radToDeg(Math.atan2(k * Math.sin(diff), 1 + k * Math.cos(diff)));
        taraResult[name] = normalizeDeg(trueHelio + sighraCorr);
      }
    }

    return {
      Sun: sunTrue,
      Moon: moonTrue,
      Mars: taraResult.Mars,
      Mercury: taraResult.Mercury,
      Jupiter: taraResult.Jupiter,
      Venus: taraResult.Venus,
      Saturn: taraResult.Saturn,
      Rahu: rahuTrue,
      Ketu: ketuTrue,
    };
  };

  const nowPos = computeAt(ahargana);
  const prevPos = computeAt(ahargana - 0.5);
  const nextPos = computeAt(ahargana + 0.5);

  const combustionOrbs: Record<string, number> = {
    Moon: 12,
    Mars: 17,
    Mercury: 14,
    Jupiter: 11,
    Venus: 10,
    Saturn: 15,
  };

  const order = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
  const planets: PlanetRawPosition[] = order.map((name) => {
    const sidLon = nowPos[name];
    let diff = nextPos[name] - prevPos[name];
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const isRetrograde = name === 'Rahu' || name === 'Ketu' || (name !== 'Sun' && name !== 'Moon' && diff < 0);

    let sunDiff = Math.abs(sidLon - nowPos.Sun);
    if (sunDiff > 180) sunDiff = 360 - sunDiff;
    const orb = combustionOrbs[name] ?? 0;
    const isCombust = orb > 0 && sunDiff <= orb;

    return {
      planet: name,
      siderealLongitude: sidLon,
      tropicalLongitude: normalizeDeg(sidLon + ayanamsaDeg),
      speedDegPerDay: diff,
      isRetrograde,
      isCombust,
    };
  });

  return { planets, ayanamsaDeg, ahargana };
}
