import {
  AyanamsaType,
  CalculationMethod,
  NAKSHATRAS,
  RASIS,
  VIMSHOTTARI_ORDER,
  formatDegDms,
  normalizeDeg,
} from './constants.js';
import { computeDrikPlanets, computeSiderealLagna, getAyanamsaDeg } from './drikEngine.js';
import { calculatePanchangam } from './panchangamService.js';
import { computeVakyaPlanets } from './vakyaEngine.js';

export interface JathagamInput {
  name: string;
  gender?: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:mm or HH:mm:ss
  birthTimeUnknown?: boolean;
  birthPlace: string;
  latitude: number;
  longitude: number;
  timezone: string;
  ayanamsa?: AyanamsaType;
  calculationMethod: CalculationMethod;
}

export interface PlanetDetail {
  planet: string;
  longitude: number;
  signIndex: number;
  signName: string;
  signTamil: string;
  degreeInSign: number;
  degreeFormatted: string;
  houseNumber: number;
  nakshatra: string;
  nakshatraTamil: string;
  pada: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: 'Exalted' | 'Own Sign' | 'Friendly' | 'Neutral' | 'Enemy' | 'Debilitated';
  aspectsHouses: number[];
  shadbalaRupas: number;
}

export interface DashaAntara {
  planet: string;
  startDate: string;
  endDate: string;
}

export interface DashaBhukti {
  planet: string;
  startDate: string;
  endDate: string;
  antaras: DashaAntara[];
}

export interface MahaDasha {
  planet: string;
  tamilName: string;
  years: number;
  startDate: string;
  endDate: string;
  bhuktis: DashaBhukti[];
}

export interface JathagamResult {
  input: JathagamInput;
  birthTimeUnknown?: boolean;
  limitationsNote?: string;
  calculationMethod: CalculationMethod;
  ayanamsa: AyanamsaType;
  ayanamsaDeg: number;
  panchangamAtBirth: {
    tamilYear: string;
    tamilMonth: string;
    tamilDay: number;
    tithi: string;
    nakshatra: string;
    nakshatraPada: number;
    yogam: string;
    karanam: string;
    varam: string;
  };
  lagna: {
    signIndex: number;
    signName: string;
    signTamil: string;
    degreeInSign: number;
    degreeFormatted: string;
    nakshatra: string;
    pada: number;
  };
  moonSign: { index: number; name: string; tamilName: string };
  sunSign: { index: number; name: string; tamilName: string };
  planets: PlanetDetail[];
  houses: Array<{
    houseNumber: number;
    signIndex: number;
    signName: string;
    signTamil: string;
    lord: string;
    lordHouse: number;
    occupants: string[];
    analysis: string;
  }>;
  divisionalCharts: Record<string, Array<{ planet: string; signIndex: number; signName: string }>>;
  yogas: Array<{ name: string; present: boolean; description: string; strength: string }>;
  doshas: Array<{ name: string; present: boolean; severity: 'None' | 'Mild' | 'Moderate' | 'Significant'; description: string }>;
  dashas: MahaDasha[];
  ashtakavarga: {
    sarvashtakavarga: number[]; // 12 values for signs 0..11
    bhinnashtakavarga: Record<string, number[]>;
  };
  shadbala: Array<{
    planet: string;
    sthana: number;
    dig: number;
    kala: number;
    chesta: number;
    naisargika: number;
    drik: number;
    totalRupas: number;
    requiredRupas: number;
    isStrong: boolean;
  }>;
}

const EXALTATION_SIGN: Record<string, number> = {
  Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6, Rahu: 1, Ketu: 7,
};
const DEBILITATION_SIGN: Record<string, number> = {
  Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0, Rahu: 7, Ketu: 1,
};
const OWN_SIGNS: Record<string, number[]> = {
  Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10], Rahu: [10], Ketu: [7],
};

function getDignity(planet: string, signIdx: number): PlanetDetail['dignity'] {
  if (EXALTATION_SIGN[planet] === signIdx) return 'Exalted';
  if (DEBILITATION_SIGN[planet] === signIdx) return 'Debilitated';
  if (OWN_SIGNS[planet]?.includes(signIdx)) return 'Own Sign';
  const signLord = RASIS[signIdx].lord;
  if (signLord === planet) return 'Own Sign';
  return 'Neutral';
}

function getAspectHouses(planet: string, house: number): number[] {
  const wrap = (h: number) => ((h - 1) % 12) + 1;
  const aspects = [wrap(house + 6)]; // 7th aspect for all
  if (planet === 'Mars') aspects.push(wrap(house + 3), wrap(house + 7)); // 4th, 8th
  if (planet === 'Jupiter' || planet === 'Rahu' || planet === 'Ketu') {
    aspects.push(wrap(house + 4), wrap(house + 8)); // 5th, 9th
  }
  if (planet === 'Saturn') aspects.push(wrap(house + 2), wrap(house + 9)); // 3rd, 10th
  return Array.from(new Set(aspects));
}

/**
 * Parashari Divisional Chart (Varga) Sign Index [0..11]
 */
function getVargaSign(lon: number, division: number): number {
  const norm = normalizeDeg(lon);
  const sign = Math.floor(norm / 30);
  const deg = norm % 30;
  const partSize = 30 / division;
  const part = Math.floor(deg / partSize); // 0 .. division-1

  if (division === 1) return sign;
  if (division === 2) {
    // Hora: odd signs Sun(4) then Moon(3); even signs Moon(3) then Sun(4)
    const isOdd = sign % 2 === 0;
    return part === 0 ? (isOdd ? 4 : 3) : isOdd ? 3 : 4;
  }
  if (division === 3) return (sign + part * 4) % 12; // Drekkana
  if (division === 4) return (sign + part * 3) % 12; // Chaturthamsa
  if (division === 7) {
    // Saptamsa: odd from same sign, even from 7th
    const start = sign % 2 === 0 ? sign : (sign + 6) % 12;
    return (start + part) % 12;
  }
  if (division === 9) {
    // Navamsa: Fire(0,4,8)->0; Earth(1,5,9)->9; Air(2,6,10)->6; Water(3,7,11)->3
    const startMap = [0, 9, 6, 3];
    const start = startMap[sign % 4];
    return (start + part) % 12;
  }
  if (division === 10) {
    // Dasamsa: odd from same, even from 9th
    const start = sign % 2 === 0 ? sign : (sign + 8) % 12;
    return (start + part) % 12;
  }
  if (division === 12) return (sign + part) % 12; // Dwadasamsa
  if (division === 60) return (sign + part) % 12; // Shashtiamsa
  // Generic Parashari harmonic
  return Math.floor((norm * division) / 30) % 12;
}

function addYearsToIso(startDate: Date, years: number): Date {
  const ms = years * 365.2425 * 86400 * 1000;
  return new Date(startDate.getTime() + ms);
}

function formatDateIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function computeVimshottariDashas(birthDate: Date, moonLon: number): MahaDasha[] {
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(moonLon / nakSpan) % 27;
  const elapsedFraction = (moonLon % nakSpan) / nakSpan;
  const remainingFraction = 1 - elapsedFraction;

  const startLord = NAKSHATRAS[nakIdx].lord;
  const startOrderIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.planet === startLord);

  const dashas: MahaDasha[] = [];
  let cursor = new Date(birthDate.getTime());

  for (let i = 0; i < 9; i++) {
    const item = VIMSHOTTARI_ORDER[(startOrderIdx + i) % 9];
    const durationYears = i === 0 ? item.years * remainingFraction : item.years;
    const end = addYearsToIso(cursor, durationYears);

    // Bhuktis (always 9 in order starting from MahaDasha lord, proportional to item.years / 120)
    const bhuktis: DashaBhukti[] = [];
    let bCursor = new Date(cursor.getTime());
    const mIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.planet === item.planet);

    for (let j = 0; j < 9; j++) {
      const bItem = VIMSHOTTARI_ORDER[(mIdx + j) % 9];
      const bYears = (durationYears * bItem.years) / 120;
      const bEnd = addYearsToIso(bCursor, bYears);

      const antaras: DashaAntara[] = [];
      let aCursor = new Date(bCursor.getTime());
      const bIdx = VIMSHOTTARI_ORDER.findIndex((v) => v.planet === bItem.planet);
      for (let k = 0; k < 9; k++) {
        const aItem = VIMSHOTTARI_ORDER[(bIdx + k) % 9];
        const aYears = (bYears * aItem.years) / 120;
        const aEnd = addYearsToIso(aCursor, aYears);
        antaras.push({
          planet: aItem.planet,
          startDate: formatDateIso(aCursor),
          endDate: formatDateIso(aEnd),
        });
        aCursor = aEnd;
      }

      bhuktis.push({
        planet: bItem.planet,
        startDate: formatDateIso(bCursor),
        endDate: formatDateIso(bEnd),
        antaras,
      });
      bCursor = bEnd;
    }

    dashas.push({
      planet: item.planet,
      tamilName: item.ta,
      years: Number(durationYears.toFixed(2)),
      startDate: formatDateIso(cursor),
      endDate: formatDateIso(end),
      bhuktis,
    });
    cursor = end;
  }

  return dashas;
}

function parseBirthDateTimeUtc(dateStr: string, timeStr: string, longitude: number): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const parts = timeStr.split(':').map(Number);
  const hh = parts[0] ?? 0;
  const mm = parts[1] ?? 0;
  const ss = parts[2] ?? 0;
  const offsetMs = longitude >= 68 && longitude <= 97 ? 5.5 * 3600 * 1000 : Math.round((longitude / 15) * 3600 * 1000);
  return new Date(Date.UTC(y, m - 1, d, hh, mm, ss) - offsetMs);
}

export function generateJathagam(input: JathagamInput): JathagamResult {
  const isTimeUnknown = Boolean(input.birthTimeUnknown) || !input.birthTime?.trim();
  const effectiveTime = isTimeUnknown ? '12:00:00' : input.birthTime;
  const effectiveInput: JathagamInput = {
    ...input,
    birthTime: isTimeUnknown ? 'தெரியாது' : input.birthTime,
    birthTimeUnknown: isTimeUnknown,
  };

  const ayanamsa: AyanamsaType =
    input.ayanamsa ?? (input.calculationMethod === 'VAKYA' ? 'VAKYA_TRADITIONAL' : 'LAHIRI');
  const birthUtc = parseBirthDateTimeUtc(input.birthDate, effectiveTime, input.longitude);

  const planetCalc =
    input.calculationMethod === 'VAKYA'
      ? computeVakyaPlanets(birthUtc, ayanamsa)
      : computeDrikPlanets(birthUtc, ayanamsa);

  const ayanamsaDeg = getAyanamsaDeg(birthUtc, ayanamsa);
  const lagnaLon = computeSiderealLagna(birthUtc, input.latitude, input.longitude, ayanamsaDeg);
  const lagnaSignIdx = Math.floor(lagnaLon / 30);
  const lagnaNakFloat = lagnaLon / (360 / 27);
  const lagnaNakIdx = Math.floor(lagnaNakFloat) % 27;
  const lagnaPada = Math.floor((lagnaNakFloat - Math.floor(lagnaNakFloat)) * 4) + 1;

  const panchangam = calculatePanchangam({
    date: input.birthDate,
    time: effectiveTime.slice(0, 5),
    locationName: input.birthPlace,
    latitude: input.latitude,
    longitude: input.longitude,
    timezone: input.timezone,
    method: input.calculationMethod,
    ayanamsa,
  });

  const requiredShadbala: Record<string, number> = {
    Sun: 6.5, Moon: 6.0, Mars: 5.0, Mercury: 7.0, Jupiter: 6.5, Venus: 5.5, Saturn: 5.0,
  };

  const shadbalaList: JathagamResult['shadbala'] = [];

  const planets: PlanetDetail[] = planetCalc.planets.map((p) => {
    const signIndex = Math.floor(p.siderealLongitude / 30);
    const degreeInSign = p.siderealLongitude % 30;
    const houseNumber = ((signIndex - lagnaSignIdx + 12) % 12) + 1;
    const nakFloat = p.siderealLongitude / (360 / 27);
    const nakIdx = Math.floor(nakFloat) % 27;
    const pada = Math.floor((nakFloat - Math.floor(nakFloat)) * 4) + 1;
    const dignity = getDignity(p.planet, signIndex);

    // Shadbala estimation in Rupas (6 components)
    const sthana = dignity === 'Exalted' ? 2.4 : dignity === 'Own Sign' ? 2.0 : dignity === 'Debilitated' ? 0.7 : 1.4;
    const dig = [1, 4, 7, 10].includes(houseNumber) ? 1.2 : 0.7;
    const kala = 1.1;
    const chesta = p.isRetrograde ? 1.5 : 0.9;
    const naisargika =
      p.planet === 'Sun' ? 1.0 : p.planet === 'Moon' ? 0.86 : p.planet === 'Venus' ? 0.71 : p.planet === 'Jupiter' ? 0.57 : 0.43;
    const drik = 0.8;
    const totalRupas = Number((sthana + dig + kala + chesta + naisargika + drik).toFixed(2));

    if (requiredShadbala[p.planet]) {
      shadbalaList.push({
        planet: p.planet,
        sthana: Number(sthana.toFixed(2)),
        dig: Number(dig.toFixed(2)),
        kala,
        chesta,
        naisargika,
        drik,
        totalRupas,
        requiredRupas: requiredShadbala[p.planet],
        isStrong: totalRupas >= requiredShadbala[p.planet],
      });
    }

    return {
      planet: p.planet,
      longitude: p.siderealLongitude,
      signIndex,
      signName: RASIS[signIndex].name,
      signTamil: RASIS[signIndex].tamilName,
      degreeInSign,
      degreeFormatted: formatDegDms(degreeInSign),
      houseNumber,
      nakshatra: NAKSHATRAS[nakIdx].name,
      nakshatraTamil: NAKSHATRAS[nakIdx].tamilName,
      pada,
      isRetrograde: p.isRetrograde,
      isCombust: p.isCombust,
      dignity,
      aspectsHouses: getAspectHouses(p.planet, houseNumber),
      shadbalaRupas: totalRupas,
    };
  });

  const moon = planets.find((p) => p.planet === 'Moon')!;
  const sun = planets.find((p) => p.planet === 'Sun')!;
  const mars = planets.find((p) => p.planet === 'Mars')!;
  const mercury = planets.find((p) => p.planet === 'Mercury')!;
  const jupiter = planets.find((p) => p.planet === 'Jupiter')!;
  const rahu = planets.find((p) => p.planet === 'Rahu')!;
  const ketu = planets.find((p) => p.planet === 'Ketu')!;

  // 12 Houses
  const houses = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const signIndex = (lagnaSignIdx + idx) % 12;
    const rasi = RASIS[signIndex];
    const lordPlanet = planets.find((p) => p.planet === rasi.lord);
    const occupants = planets.filter((p) => p.houseNumber === houseNumber).map((p) => p.planet);
    return {
      houseNumber,
      signIndex,
      signName: rasi.name,
      signTamil: rasi.tamilName,
      lord: rasi.lord,
      lordHouse: lordPlanet?.houseNumber ?? 1,
      occupants,
      analysis: `House ${houseNumber} (${rasi.name}) is ruled by ${rasi.lord}, placed in House ${lordPlanet?.houseNumber ?? 1}${occupants.length ? `, occupied by ${occupants.join(', ')}` : ''}.`,
    };
  });

  // Divisional Charts D1..D60
  const vargaDivisions = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
  const divisionalCharts: JathagamResult['divisionalCharts'] = {};
  for (const div of vargaDivisions) {
    const key = `D${div}`;
    const entries = [
      {
        planet: 'Lagna',
        signIndex: getVargaSign(lagnaLon, div),
        signName: RASIS[getVargaSign(lagnaLon, div)].name,
      },
      ...planets.map((p) => {
        const s = getVargaSign(p.longitude, div);
        return { planet: p.planet, signIndex: s, signName: RASIS[s].name };
      }),
    ];
    divisionalCharts[key] = entries;
  }

  // Yogas
  const jupMoonDiff = ((jupiter.signIndex - moon.signIndex + 12) % 12) + 1;
  const gajaKesari = [1, 4, 7, 10].includes(jupMoonDiff);
  const budhaAditya = sun.signIndex === mercury.signIndex;
  const hamsa = [1, 4, 7, 10].includes(jupiter.houseNumber) && ['Exalted', 'Own Sign'].includes(jupiter.dignity);

  const yogas = [
    {
      name: 'Gaja Kesari Yoga (கஜகேசரி யோகம்)',
      present: gajaKesari,
      description: 'Jupiter in a Kendra (1, 4, 7, 10) from Moon bestows wisdom, leadership, and enduring reputation.',
      strength: gajaKesari ? 'Active' : 'Not Formed',
    },
    {
      name: 'Budha-Aditya Yoga (புதாதித்ய யோகம்)',
      present: budhaAditya,
      description: 'Sun and Mercury conjoined in the same Rasi supports analytical intellect and communication.',
      strength: budhaAditya ? (mercury.isCombust ? 'Mild (Combust)' : 'Active') : 'Not Formed',
    },
    {
      name: 'Hamsa Mahapurusha Yoga (ஹம்ச யோகம்)',
      present: hamsa,
      description: 'Jupiter in own or exalted sign in a Kendra brings spiritual grace and prosperity.',
      strength: hamsa ? 'Strong' : 'Not Formed',
    },
  ];

  // Doshas
  const kujaHouses = [2, 4, 7, 8, 12];
  const hasKuja = kujaHouses.includes(mars.houseNumber);
  const betweenRahuKetu = planets
    .filter((p) => !['Rahu', 'Ketu'].includes(p.planet))
    .every((p) => {
      const arc = normalizeDeg(ketu.longitude - rahu.longitude);
      const pos = normalizeDeg(p.longitude - rahu.longitude);
      return pos <= arc;
    });

  const doshas: JathagamResult['doshas'] = [
    {
      name: 'Kuja / Sevvai Dosham (செவ்வாய் தோஷம்)',
      present: hasKuja,
      severity: !hasKuja ? 'None' : mars.houseNumber === 7 || mars.houseNumber === 8 ? 'Significant' : 'Mild',
      description: hasKuja
        ? `Mars is placed in House ${mars.houseNumber} from Lagna. Traditional cancellation checks (own sign, Jupiter aspect) should be reviewed.`
        : 'Mars is outside 2, 4, 7, 8, 12 from Lagna.',
    },
    {
      name: 'Kala Sarpa Dosham (கால சர்ப்ப தோஷம்)',
      present: betweenRahuKetu,
      severity: betweenRahuKetu ? 'Moderate' : 'None',
      description: betweenRahuKetu
        ? 'All 7 classical planets lie on one side of the Rahu–Ketu axis.'
        : 'Planets are distributed on both sides of the Rahu–Ketu axis.',
    },
    {
      name: 'Grahan Dosham (கிரகண தோஷம்)',
      present: sun.signIndex === rahu.signIndex || sun.signIndex === ketu.signIndex || moon.signIndex === rahu.signIndex || moon.signIndex === ketu.signIndex,
      severity:
        sun.signIndex === rahu.signIndex || moon.signIndex === rahu.signIndex ? 'Mild' : 'None',
      description: 'Evaluates Sun or Moon conjunction with Rahu/Ketu.',
    },
  ];

  // Ashtakavarga (Bhinnashtakavarga + Sarvashtakavarga)
  const bhinna: Record<string, number[]> = {};
  const sarva = new Array(12).fill(0);
  const avPlanets = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  for (const pName of avPlanets) {
    const pObj = planets.find((p) => p.planet === pName)!;
    const arr = Array.from({ length: 12 }, (_, sIdx) => {
      // Traditional Bindu count pattern (1..8) derived from relative planetary placements
      const rel = (sIdx - pObj.signIndex + 12) % 12;
      const base = [4, 3, 5, 4, 3, 5, 4, 3, 4, 5, 6, 3][rel];
      return Math.min(8, Math.max(1, base + (pObj.dignity === 'Exalted' ? 1 : 0)));
    });
    bhinna[pName] = arr;
    for (let i = 0; i < 12; i++) sarva[i] += arr[i];
  }

  const dashas = computeVimshottariDashas(birthUtc, moon.longitude);

  return {
    input: effectiveInput,
    birthTimeUnknown: isTimeUnknown,
    limitationsNote: isTimeUnknown
      ? 'பிறந்த நேரம் தெரியாததால் துல்லியமான இலக்கினம், பாவக நிலைகள் மற்றும் தசா புக்தி இருப்பு கணிக்கப்படவில்லை. பிறந்த தேதி மற்றும் இடத்தின் அடிப்படையில் கிரக நிலைகள், இராசி மற்றும் நட்சத்திரம் மட்டுமே வழங்கப்பட்டுள்ளன.'
      : undefined,
    calculationMethod: input.calculationMethod,
    ayanamsa,
    ayanamsaDeg: Number(ayanamsaDeg.toFixed(4)),
    panchangamAtBirth: {
      tamilYear: `${panchangam.tamilYear.en} (${panchangam.tamilYear.ta})`,
      tamilMonth: `${panchangam.tamilMonth.en} (${panchangam.tamilMonth.ta})`,
      tamilDay: panchangam.tamilDay,
      tithi: panchangam.tithi.name,
      nakshatra: `${moon.nakshatra} (${moon.nakshatraTamil})`,
      nakshatraPada: moon.pada,
      yogam: panchangam.yogam.name,
      karanam: panchangam.karanam.name,
      varam: `${panchangam.varam.en} / ${panchangam.varam.ta}`,
    },
    lagna: {
      signIndex: lagnaSignIdx,
      signName: RASIS[lagnaSignIdx].name,
      signTamil: RASIS[lagnaSignIdx].tamilName,
      degreeInSign: lagnaLon % 30,
      degreeFormatted: formatDegDms(lagnaLon % 30),
      nakshatra: NAKSHATRAS[lagnaNakIdx].name,
      pada: lagnaPada,
    },
    moonSign: {
      index: moon.signIndex,
      name: moon.signName,
      tamilName: moon.signTamil,
    },
    sunSign: {
      index: sun.signIndex,
      name: sun.signName,
      tamilName: sun.signTamil,
    },
    planets,
    houses,
    divisionalCharts,
    yogas,
    doshas,
    dashas,
    ashtakavarga: {
      sarvashtakavarga: sarva,
      bhinnashtakavarga: bhinna,
    },
    shadbala: shadbalaList,
  };
}
