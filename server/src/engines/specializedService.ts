import { CalculationMethod, NAKSHATRAS, RASIS } from './constants.js';
import { computeDrikPlanets, computeSiderealLagna, getAyanamsaDeg } from './drikEngine.js';
import { calculatePanchangam } from './panchangamService.js';
import { computeVakyaPlanets } from './vakyaEngine.js';

export function calculateNumerology(fullName: string, birthDate: string) {
  const digits = birthDate.replace(/\D/g, '').split('').map(Number);
  const day = Number(birthDate.split('-')[2] || 1);
  const reduce = (n: number): number => {
    while (n > 9 && n !== 11 && n !== 22) {
      n = String(n).split('').reduce((a, b) => a + Number(b), 0);
    }
    return n;
  };
  const reduceSingle = (n: number): number => {
    while (n > 9) n = String(n).split('').reduce((a, b) => a + Number(b), 0);
    return n;
  };

  const birthNumber = reduceSingle(day); // Uyir En / Psychic Number
  const destinyNumber = reduce(digits.reduce((a, b) => a + b, 0)); // Vidhi En / Life Path

  // Chaldean name numerology map
  const chaldeanMap: Record<string, number> = {
    A: 1, I: 1, J: 1, Q: 1, Y: 1,
    B: 2, K: 2, R: 2,
    C: 3, G: 3, L: 3, S: 3,
    D: 4, M: 4, T: 4,
    E: 5, H: 5, N: 5, X: 5,
    U: 6, V: 6, W: 6,
    O: 7, Z: 7,
    F: 8, P: 8,
  };

  const letters = fullName.toUpperCase().replace(/[^A-Z]/g, '').split('');
  const nameTotal = letters.reduce((sum, ch) => sum + (chaldeanMap[ch] || 0), 0);
  const nameCompound = nameTotal;
  const nameSingle = reduceSingle(nameTotal);

  const planetRulers: Record<number, { planet: string; tamil: string; luckyColors: string[]; luckyDays: string[] }> = {
    1: { planet: 'Sun (Surya)', tamil: 'சூரியன்', luckyColors: ['Gold', 'Saffron', 'Ivory'], luckyDays: ['Sunday', 'Monday'] },
    2: { planet: 'Moon (Chandra)', tamil: 'சந்திரன்', luckyColors: ['White', 'Silver', 'Cream'], luckyDays: ['Monday', 'Friday'] },
    3: { planet: 'Jupiter (Guru)', tamil: 'குரு', luckyColors: ['Yellow', 'Gold', 'Light Purple'], luckyDays: ['Thursday', 'Tuesday'] },
    4: { planet: 'Rahu', tamil: 'ராகு', luckyColors: ['Electric Blue', 'Grey'], luckyDays: ['Saturday', 'Sunday'] },
    5: { planet: 'Mercury (Budha)', tamil: 'புதன்', luckyColors: ['Emerald Green', 'White'], luckyDays: ['Wednesday', 'Friday'] },
    6: { planet: 'Venus (Shukra)', tamil: 'சுக்கிரன்', luckyColors: ['Royal Blue', 'Ivory', 'Pink'], luckyDays: ['Friday', 'Wednesday'] },
    7: { planet: 'Ketu', tamil: 'கேது', luckyColors: ['Smoky Gold', 'Light Green'], luckyDays: ['Monday', 'Thursday'] },
    8: { planet: 'Saturn (Shani)', tamil: 'சனி', luckyColors: ['Midnight Navy', 'Dark Blue'], luckyDays: ['Saturday', 'Wednesday'] },
    9: { planet: 'Mars (Sevvai)', tamil: 'செவ்வாய்', luckyColors: ['Crimson', 'Coral Red'], luckyDays: ['Tuesday', 'Thursday'] },
  };

  const ruler = planetRulers[birthNumber] || planetRulers[1];
  return {
    fullName,
    birthDate,
    birthNumber,
    destinyNumber,
    nameCompound,
    nameSingle,
    rulingPlanet: ruler.planet,
    rulingPlanetTamil: ruler.tamil,
    luckyColors: ruler.luckyColors,
    luckyDays: ruler.luckyDays,
    compatibilityNote:
      nameSingle === birthNumber || Math.abs(nameSingle - birthNumber) === 0
        ? 'Name vibration is strongly harmonized with Birth Number.'
        : `Name vibration (${nameCompound} → ${nameSingle}) complements Birth Number (${birthNumber}) under Chaldean tradition.`,
  };
}

export function evaluateVastu(facing: string, plotShape: string, mainDoorDir: string, kitchenDir: string, masterBedDir: string) {
  const checks = [
    {
      element: 'Main Entrance (தலைவாசல்)',
      placed: mainDoorDir,
      ideal: ['North', 'East', 'North-East'],
      status: ['North', 'East', 'North-East'].includes(mainDoorDir) ? 'Auspicious' : 'Review Recommended',
      note: 'North, East, and North-East (Ishanya) entrances invite morning solar energy and Prana.',
    },
    {
      element: 'Kitchen / Agni Moolai (சமையலறை)',
      placed: kitchenDir,
      ideal: ['South-East', 'North-West'],
      status: ['South-East', 'North-West'].includes(kitchenDir) ? 'Auspicious' : 'Review Recommended',
      note: 'South-East (Agni corner) is the primary Vastu zone for fire and nourishment.',
    },
    {
      element: 'Master Bedroom / Kubera-Nairuti (படுக்கையறை)',
      placed: masterBedDir,
      ideal: ['South-West', 'South', 'West'],
      status: ['South-West', 'South', 'West'].includes(masterBedDir) ? 'Auspicious' : 'Review Recommended',
      note: 'South-West (Nairuti) provides stability and grounded leadership.',
    },
    {
      element: 'Plot Geometry (மனை வடிவம்)',
      placed: plotShape,
      ideal: ['Square', 'Rectangle'],
      status: ['Square', 'Rectangle'].includes(plotShape) ? 'Auspicious' : 'Needs Vastu Correction',
      note: 'Regular Square/Rectangle plots maintain balanced Vastu Purusha Mandala.',
    },
  ];

  const auspiciousCount = checks.filter((c) => c.status === 'Auspicious').length;
  return {
    facing,
    plotShape,
    auspiciousCount,
    totalChecks: checks.length,
    overallAssessment: auspiciousCount >= 3 ? 'Vastu Compliant (வாஸ்து சிறப்பு)' : 'Remedial Alignment Advised',
    checks,
  };
}

export function calculatePrasannam(input: {
  question: string;
  arudhaNumber: number; // 1..108 or 1..12
  latitude: number;
  longitude: number;
  timezone: string;
  method: CalculationMethod;
}) {
  const now = new Date();
  const ayanamsa = input.method === 'VAKYA' ? 'VAKYA_TRADITIONAL' : 'LAHIRI';
  const ayanDeg = getAyanamsaDeg(now, ayanamsa);
  const lagnaLon = computeSiderealLagna(now, input.latitude, input.longitude, ayanDeg);
  const udayaSignIdx = Math.floor(lagnaLon / 30);

  const planetData = input.method === 'VAKYA' ? computeVakyaPlanets(now, ayanamsa) : computeDrikPlanets(now, ayanamsa);
  const moon = planetData.planets.find((p) => p.planet === 'Moon')!;
  const moonSignIdx = Math.floor(moon.siderealLongitude / 30);

  // Arudha Rasi from 1..108 (each Rasi has 9 Navamsa padas)
  const arudhaIdx = ((input.arudhaNumber - 1) % 12 + 12) % 12;
  const arudhaRasi = RASIS[arudhaIdx];
  const udayaRasi = RASIS[udayaSignIdx];

  const arudhaFromUdaya = ((arudhaIdx - udayaSignIdx + 12) % 12) + 1;
  const favorableHouses = [1, 2, 3, 4, 5, 7, 9, 10, 11];
  const isFavorable = favorableHouses.includes(arudhaFromUdaya);

  const nakIdx = Math.floor(moon.siderealLongitude / (360 / 27)) % 27;

  return {
    timestamp: now.toISOString(),
    calculationMethod: input.method,
    question: input.question,
    arudhaNumber: input.arudhaNumber,
    udayaLagna: `${udayaRasi.name} (${udayaRasi.tamilName})`,
    arudhaRasi: `${arudhaRasi.name} (${arudhaRasi.tamilName})`,
    arudhaHouseFromUdaya: arudhaFromUdaya,
    currentMoonNakshatra: `${NAKSHATRAS[nakIdx].name} (${NAKSHATRAS[nakIdx].tamilName})`,
    currentMoonRasi: RASIS[moonSignIdx].name,
    indication: isFavorable
      ? 'Subha Prasannam (Favorable Momentum)'
      : 'Madhyama / Effort-Oriented (Obstacles to Clear)',
    interpretation: `Arudha (${arudhaRasi.name}) falls in House ${arudhaFromUdaya} from Udaya Lagna (${udayaRasi.name}). ${
      isFavorable
        ? 'The query is supported by Kendra/Trikona/Upachaya placement.'
        : 'Placement in Dusthana (6/8/12) suggests delays or careful preparation before acting.'
    }`,
    planets: planetData.planets.map((p) => ({
      planet: p.planet,
      sign: RASIS[Math.floor(p.siderealLongitude / 30)].name,
      houseFromUdaya: ((Math.floor(p.siderealLongitude / 30) - udayaSignIdx + 12) % 12) + 1,
    })),
  };
}

export function findMuhurthamDates(
  startDate: string,
  daysCount: number,
  eventType: 'Marriage' | 'Grihapravesam' | 'Business' | 'Naming',
  location: { locationName: string; latitude: number; longitude: number; timezone: string },
  method: CalculationMethod = 'VAKYA'
) {
  const results: Array<{
    date: string;
    tamilDate: string;
    varam: string;
    tithi: string;
    nakshatram: string;
    suitability: 'Uttama (Highly Auspicious)' | 'Madhyama (Acceptable)';
    notes: string;
  }> = [];

  const auspiciousNaks = ['Rohini', 'Mrigashira', 'Pushya', 'Uttara Phalguni', 'Hasta', 'Swati', 'Anuradha', 'Shravana', 'Dhanishta', 'Uttara Bhadrapada', 'Revati'];
  const avoidTithis = [3, 7, 8, 13, 14, 18, 22, 23, 28, 29]; // Chaturthi, Ashtami, Navami, Chaturdashi, Amavasai

  const [y, m, d] = startDate.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));

  for (let i = 0; i < Math.min(daysCount, 60); i++) {
    const dt = new Date(base.getTime() + i * 86400 * 1000);
    const iso = dt.toISOString().slice(0, 10);
    const p = calculatePanchangam({ date: iso, ...location, method });

    if (avoidTithis.includes(p.tithi.index)) continue;
    const isGoodNak = auspiciousNaks.includes(p.nakshatram.name);
    if (!isGoodNak) continue;

    // For Marriage, avoid Tuesday/Saturday if strict
    const isMarriageAvoidDay = eventType === 'Marriage' && (p.varam.lord === 'Mars' || p.varam.lord === 'Saturn');
    results.push({
      date: iso,
      tamilDate: `${p.tamilYear.en} • ${p.tamilMonth.en} ${p.tamilDay}`,
      varam: `${p.varam.en}`,
      tithi: p.tithi.name,
      nakshatram: `${p.nakshatram.name} (${p.nakshatram.tamilName})`,
      suitability: isMarriageAvoidDay ? 'Madhyama (Acceptable)' : 'Uttama (Highly Auspicious)',
      notes: `Abhijit: ${p.abhijitMuhurtham} | Avoid Rahu Kalam: ${p.rahuKalam}`,
    });
  }
  return results;
}
