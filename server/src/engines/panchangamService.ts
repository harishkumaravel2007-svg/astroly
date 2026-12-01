import {
  AyanamsaType,
  CalculationMethod,
  KARANAS_11,
  NAKSHATRAS,
  RASIS,
  TAMIL_MONTHS,
  TAMIL_YEARS_60,
  TITHIS,
  VARAMS,
  YOGAS_27,
  formatDegDms,
  normalizeDeg,
} from './constants.js';
import {
  PlanetRawPosition,
  computeDrikPlanets,
  computeRiseSetTimes,
  formatTimeInZone,
} from './drikEngine.js';
import { computeVakyaPlanets } from './vakyaEngine.js';

export interface PanchangamInput {
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  locationName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  method: CalculationMethod;
  ayanamsa?: AyanamsaType;
}

export interface TimelineSlot {
  label: string;
  start: string;
  end: string;
  startHour: number; // 0..24
  endHour: number;
  quality: 'auspicious' | 'inauspicious' | 'neutral';
  description: string;
}

export interface DiscrepancyItem {
  metric: string;
  vakyaValue: string;
  drikValue: string;
  deltaDegrees?: number;
  note: string;
}

export interface PanchangamResult {
  date: string;
  locationName: string;
  latitude: number;
  longitude: number;
  timezone: string;
  calculationMethod: CalculationMethod;
  traditionLabel: string;
  ayanamsa: AyanamsaType;
  ayanamsaDeg: number;
  tamilYear: { en: string; ta: string };
  tamilMonth: { en: string; ta: string };
  tamilDay: number;
  paksham: 'Shukla Paksha (வளர்பிறை)' | 'Krishna Paksha (தேய்பிறை)';
  varam: { en: string; ta: string; lord: string };
  tithi: { index: number; name: string; percentElapsed: number };
  nakshatram: { index: number; name: string; tamilName: string; pada: number; lord: string; percentElapsed: number };
  yogam: { index: number; name: string };
  karanam: { index: number; name: string };
  moonSign: { index: number; name: string; tamilName: string };
  sunSign: { index: number; name: string; tamilName: string };
  chandrashtamam: { rasiName: string; tamilName: string; nakshatras: string[] };
  sunrise: string;
  sunset: string;
  moonrise: string;
  moonset: string;
  rahuKalam: string;
  yamagandam: string;
  kuligai: string;
  abhijitMuhurtham: string;
  durmuhurtham: string;
  amritaKalam: string;
  observances: string[];
  planetaryPositions: Array<
    PlanetRawPosition & {
      signName: string;
      signTamil: string;
      degreeFormatted: string;
      nakshatra: string;
      pada: number;
    }
  >;
  timeline: TimelineSlot[];
  discrepancyReport: DiscrepancyItem[];
}

function getLocalDateObj(dateStr: string, timeStr = '06:00', longitude = 80.27): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const approxOffsetMs = Math.round((longitude / 15) * 3600 * 1000);
  // Use IST 5.5h if longitude is in India range [68..97]
  const offsetMs = longitude >= 68 && longitude <= 97 ? 5.5 * 3600 * 1000 : approxOffsetMs;
  return new Date(Date.UTC(y, m - 1, d, hh, mm, 0) - offsetMs);
}

function computeTamilCalendar(dateStr: string, sunSiderealLon: number): {
  tamilYear: { en: string; ta: string };
  tamilMonth: { en: string; ta: string };
  tamilDay: number;
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  const sunSignIdx = Math.floor(normalizeDeg(sunSiderealLon) / 30);
  const tamilMonth = TAMIL_MONTHS[sunSignIdx];

  // Degree inside the current solar sign corresponds closely to Tamil solar day (1..32)
  const degInSign = normalizeDeg(sunSiderealLon) % 30;
  const tamilDay = Math.max(1, Math.min(32, Math.floor(degInSign) + 1));

  // Tamil New Year (Chithirai 1) begins around April 14
  // 1987-88 was Prabhava (index 0)
  const isBeforeChithirai = m < 4 || (m === 4 && d < 14 && sunSignIdx === 11);
  const effectiveYear = isBeforeChithirai ? y - 1 : y;
  const cycleIndex = ((effectiveYear - 1987) % 60 + 60) % 60;
  const tamilYear = TAMIL_YEARS_60[cycleIndex];

  return { tamilYear, tamilMonth, tamilDay };
}

function slotToRange(sunriseDate: Date | null, sunsetDate: Date | null, slotNum1To8: number, timezone: string) {
  if (!sunriseDate || !sunsetDate) {
    return { text: '07:30 AM – 09:00 AM', startHour: 7.5, endHour: 9.0 };
  }
  const dayMs = sunsetDate.getTime() - sunriseDate.getTime();
  const partMs = dayMs / 8;
  const start = new Date(sunriseDate.getTime() + (slotNum1To8 - 1) * partMs);
  const end = new Date(sunriseDate.getTime() + slotNum1To8 * partMs);
  const startHour = start.getHours() + start.getMinutes() / 60;
  const endHour = end.getHours() + end.getMinutes() / 60;
  return {
    text: `${formatTimeInZone(start, timezone)} – ${formatTimeInZone(end, timezone)}`,
    startHour,
    endHour,
  };
}

function getObservances(tithiIndex0To29: number, weekday: number, tamilMonthEn: string, tamilDay: number): string[] {
  const obs: string[] = [];
  if (tithiIndex0To29 === 14) obs.push('Pournami (பௌர்ணமி) – Full Moon');
  if (tithiIndex0To29 === 29) obs.push('Amavasai (அமாவாசை) – New Moon');
  if (tithiIndex0To29 === 10 || tithiIndex0To29 === 25) obs.push('Ekadashi (ஏகாதசி) – Fasting & Vishnu Worship');
  if (tithiIndex0To29 === 12 || tithiIndex0To29 === 27) obs.push('Pradosham (பிரதோஷம்) – Evening Shiva Worship');
  if (tithiIndex0To29 === 18) obs.push('Sankatahara Chaturthi (சங்கடஹர சதுர்த்தி)');
  if (tithiIndex0To29 === 3) obs.push('Chaturthi (சதுர்த்தி) – Ganesha Worship');
  if (tithiIndex0To29 === 5 || tithiIndex0To29 === 20) obs.push('Shashthi (சஷ்டி) – Murugan Worship');
  if (weekday === 5 && tithiIndex0To29 === 14) obs.push('Pournami Velli (பௌர்ணமி வெள்ளி)');
  if (tamilMonthEn === 'Chithirai' && tamilDay === 1) obs.push('Tamil Puthandu (தமிழ் புத்தாண்டு)');
  if (tamilMonthEn === 'Thai' && tamilDay === 1) obs.push('Thai Pongal (தைப் பொங்கல்)');
  if (tamilMonthEn === 'Karthigai' && tamilDay >= 1 && tamilDay <= 30 && tithiIndex0To29 === 14) {
    obs.push('Karthigai Deepam (கார்த்திகை தீபம்)');
  }
  return obs;
}

export function calculatePanchangam(input: PanchangamInput): PanchangamResult {
  const ayanamsa: AyanamsaType =
    input.ayanamsa ?? (input.method === 'VAKYA' ? 'VAKYA_TRADITIONAL' : 'LAHIRI');
  const calcDate = getLocalDateObj(input.date, input.time ?? '06:00', input.longitude);

  const riseSet = computeRiseSetTimes(input.date, input.latitude, input.longitude, input.timezone);

  const vakyaData = computeVakyaPlanets(calcDate, input.method === 'VAKYA' ? ayanamsa : 'VAKYA_TRADITIONAL');
  const drikData = computeDrikPlanets(calcDate, input.method === 'DRIK' ? ayanamsa : 'LAHIRI');

  const activeData = input.method === 'VAKYA' ? vakyaData : drikData;
  const sun = activeData.planets.find((p) => p.planet === 'Sun')!;
  const moon = activeData.planets.find((p) => p.planet === 'Moon')!;

  // Tithi: (Moon - Sun) / 12 deg
  const moonSunDiff = normalizeDeg(moon.siderealLongitude - sun.siderealLongitude);
  const tithiFloat = moonSunDiff / 12;
  const tithiIndex = Math.floor(tithiFloat) % 30;
  const tithiPercent = Math.round((tithiFloat - Math.floor(tithiFloat)) * 100);
  const paksham = tithiIndex < 15 ? 'Shukla Paksha (வளர்பிறை)' : 'Krishna Paksha (தேய்பிறை)';

  // Nakshatra: Moon / (360/27 = 13.333333 deg)
  const nakFloat = moon.siderealLongitude / (360 / 27);
  const nakIndex = Math.floor(nakFloat) % 27;
  const nakInfo = NAKSHATRAS[nakIndex];
  const nakPercent = Math.round((nakFloat - Math.floor(nakFloat)) * 100);
  const pada = Math.floor((nakFloat - Math.floor(nakFloat)) * 4) + 1;

  // Yoga: (Sun + Moon) / (360/27)
  const yogaFloat = normalizeDeg(sun.siderealLongitude + moon.siderealLongitude) / (360 / 27);
  const yogaIndex = Math.floor(yogaFloat) % 27;

  // Karana: half-tithi (0..59)
  const halfTithi = Math.floor(moonSunDiff / 6) % 60;
  let karanaIdx = 0;
  if (halfTithi === 0) karanaIdx = 0; // Kimstughna
  else if (halfTithi >= 57) karanaIdx = halfTithi - 57 + 8; // Shakuni, Chatushpada, Naga
  else karanaIdx = ((halfTithi - 1) % 7) + 1;

  const [y, m, d] = input.date.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const varam = VARAMS[weekday];

  const moonSignIdx = Math.floor(moon.siderealLongitude / 30);
  const sunSignIdx = Math.floor(sun.siderealLongitude / 30);
  const moonSign = RASIS[moonSignIdx];
  const sunSign = RASIS[sunSignIdx];

  // Chandrashtamam: Moon is 8th from which Rasi? If Moon is in Rasi M, it is Chandrashtamam for Rasi (M - 7 + 12) % 12
  const chandraRasiIdx = (moonSignIdx - 7 + 12) % 12;
  const chandraRasi = RASIS[chandraRasiIdx];
  const chandraNaks = NAKSHATRAS.filter((_, idx) => Math.floor((idx * 13.333333 + 2) / 30) === chandraRasiIdx).map(
    (n) => `${n.name} (${n.tamilName})`
  );

  const tamilCal = computeTamilCalendar(input.date, sun.siderealLongitude);

  const rahuRange = slotToRange(riseSet.sunriseDate, riseSet.sunsetDate, varam.rahuSlot, input.timezone);
  const yamaRange = slotToRange(riseSet.sunriseDate, riseSet.sunsetDate, varam.yamaSlot, input.timezone);
  const kuligaiRange = slotToRange(riseSet.sunriseDate, riseSet.sunsetDate, varam.kuligaiSlot, input.timezone);

  // Abhijit Muhurtham: ~24 mins before & after local solar noon
  const noonMs =
    riseSet.sunriseDate && riseSet.sunsetDate
      ? (riseSet.sunriseDate.getTime() + riseSet.sunsetDate.getTime()) / 2
      : calcDate.getTime() + 6 * 3600 * 1000;
  const abhijitStart = new Date(noonMs - 24 * 60 * 1000);
  const abhijitEnd = new Date(noonMs + 24 * 60 * 1000);
  const abhijitMuhurtham = `${formatTimeInZone(abhijitStart, input.timezone)} – ${formatTimeInZone(abhijitEnd, input.timezone)}`;

  // Durmuhurtham: traditional 11th/12th muhurta of day (~10:30 AM - 11:18 AM or afternoon)
  const durStart = new Date(noonMs - 72 * 60 * 1000);
  const durEnd = new Date(noonMs - 24 * 60 * 1000);
  const durmuhurtham = `${formatTimeInZone(durStart, input.timezone)} – ${formatTimeInZone(durEnd, input.timezone)}`;

  // Amrita Kalam (based on Nakshatra offset from Sunrise)
  const amritaOffsetHrs = (nakIndex % 6) * 1.5 + 1.0;
  const baseSr = riseSet.sunriseDate ?? calcDate;
  const amritaStart = new Date(baseSr.getTime() + amritaOffsetHrs * 3600 * 1000);
  const amritaEnd = new Date(amritaStart.getTime() + 90 * 60 * 1000);
  const amritaKalam = `${formatTimeInZone(amritaStart, input.timezone)} – ${formatTimeInZone(amritaEnd, input.timezone)}`;

  const observances = getObservances(tithiIndex, weekday, tamilCal.tamilMonth.en, tamilCal.tamilDay);

  const planetaryPositions = activeData.planets.map((p) => {
    const sIdx = Math.floor(p.siderealLongitude / 30);
    const nFloat = p.siderealLongitude / (360 / 27);
    const nIdx = Math.floor(nFloat) % 27;
    const pPada = Math.floor((nFloat - Math.floor(nFloat)) * 4) + 1;
    return {
      ...p,
      signName: RASIS[sIdx].name,
      signTamil: RASIS[sIdx].tamilName,
      degreeFormatted: formatDegDms(p.siderealLongitude % 30),
      nakshatra: NAKSHATRAS[nIdx].name,
      pada: pPada,
    };
  });

  // 24-hour Timeline
  const timeline: TimelineSlot[] = [
    {
      label: 'Brahma Muhurtham (பிரம்ம முகூர்த்தம்)',
      start: '04:30 AM',
      end: '05:30 AM',
      startHour: 4.5,
      endHour: 5.5,
      quality: 'auspicious',
      description: 'Ideal for meditation, mantra & spiritual study',
    },
    {
      label: 'Rahu Kalam (ராகு காலம்)',
      start: rahuRange.text.split(' – ')[0],
      end: rahuRange.text.split(' – ')[1],
      startHour: rahuRange.startHour,
      endHour: rahuRange.endHour,
      quality: 'inauspicious',
      description: 'Avoid initiating new auspicious ventures',
    },
    {
      label: 'Yamagandam (எமகண்டம்)',
      start: yamaRange.text.split(' – ')[0],
      end: yamaRange.text.split(' – ')[1],
      startHour: yamaRange.startHour,
      endHour: yamaRange.endHour,
      quality: 'inauspicious',
      description: 'Inauspicious window ruled by Yama',
    },
    {
      label: 'Kuligai (குளிகை)',
      start: kuligaiRange.text.split(' – ')[0],
      end: kuligaiRange.text.split(' – ')[1],
      startHour: kuligaiRange.startHour,
      endHour: kuligaiRange.endHour,
      quality: 'auspicious',
      description: 'Favorable for recurring or accumulative actions',
    },
    {
      label: 'Abhijit Muhurtham (அபிஜித் முகூர்த்தம்)',
      start: abhijitMuhurtham.split(' – ')[0],
      end: abhijitMuhurtham.split(' – ')[1],
      startHour: 11.6,
      endHour: 12.4,
      quality: 'auspicious',
      description: 'Universal midday auspicious window',
    },
    {
      label: 'Amrita Kalam (அமிர்த காலம்)',
      start: amritaKalam.split(' – ')[0],
      end: amritaKalam.split(' – ')[1],
      startHour: 6 + amritaOffsetHrs,
      endHour: 6 + amritaOffsetHrs + 1.5,
      quality: 'auspicious',
      description: 'Nectarine auspicious period for rituals & travel',
    },
  ];

  // Explicit Discrepancy Report (Vakya vs Drik)
  const vSun = vakyaData.planets.find((p) => p.planet === 'Sun')!;
  const dSun = drikData.planets.find((p) => p.planet === 'Sun')!;
  const vMoon = vakyaData.planets.find((p) => p.planet === 'Moon')!;
  const dMoon = drikData.planets.find((p) => p.planet === 'Moon')!;

  const vTithi = Math.floor(normalizeDeg(vMoon.siderealLongitude - vSun.siderealLongitude) / 12) % 30;
  const dTithi = Math.floor(normalizeDeg(dMoon.siderealLongitude - dSun.siderealLongitude) / 12) % 30;
  const vNak = Math.floor(vMoon.siderealLongitude / (360 / 27)) % 27;
  const dNak = Math.floor(dMoon.siderealLongitude / (360 / 27)) % 27;

  const discrepancyReport: DiscrepancyItem[] = [
    {
      metric: 'Sun Sidereal Longitude',
      vakyaValue: formatDegDms(vSun.siderealLongitude),
      drikValue: formatDegDms(dSun.siderealLongitude),
      deltaDegrees: Number((vSun.siderealLongitude - dSun.siderealLongitude).toFixed(3)),
      note: 'Vakya uses Surya Siddhanta mean year (365.258756d) & 54"/yr ayanamsa; Drik uses VSOP87 & Lahiri.',
    },
    {
      metric: 'Moon Sidereal Longitude',
      vakyaValue: formatDegDms(vMoon.siderealLongitude),
      drikValue: formatDegDms(dMoon.siderealLongitude),
      deltaDegrees: Number((vMoon.siderealLongitude - dMoon.siderealLongitude).toFixed(3)),
      note: 'Vakya uses 248-day Chandravakya anomaly cycle; Drik uses ELP2000 lunar perturbations.',
    },
    {
      metric: 'Tithi at 06:00 Local',
      vakyaValue: TITHIS[vTithi],
      drikValue: TITHIS[dTithi],
      note: vTithi === dTithi ? 'Exact match at reference epoch' : 'Boundary difference due to Siddhantic vs modern lunar longitude',
    },
    {
      metric: 'Nakshatram at 06:00 Local',
      vakyaValue: `${NAKSHATRAS[vNak].name} (${NAKSHATRAS[vNak].tamilName})`,
      drikValue: `${NAKSHATRAS[dNak].name} (${NAKSHATRAS[dNak].tamilName})`,
      note: vNak === dNak ? 'Exact match at reference epoch' : 'Boundary difference between Vakya & Drik traditions',
    },
  ];

  return {
    date: input.date,
    locationName: input.locationName,
    latitude: input.latitude,
    longitude: input.longitude,
    timezone: input.timezone,
    calculationMethod: input.method,
    traditionLabel:
      input.method === 'VAKYA'
        ? 'Vakya Panchangam (Surya Siddhanta / Vakyakarana)'
        : 'Drik Ganitha (Modern Astronomical / Lahiri)',
    ayanamsa,
    ayanamsaDeg: Number(activeData.ayanamsaDeg.toFixed(4)),
    tamilYear: tamilCal.tamilYear,
    tamilMonth: tamilCal.tamilMonth,
    tamilDay: tamilCal.tamilDay,
    paksham,
    varam,
    tithi: { index: tithiIndex, name: TITHIS[tithiIndex], percentElapsed: tithiPercent },
    nakshatram: {
      index: nakIndex,
      name: nakInfo.name,
      tamilName: nakInfo.tamilName,
      pada,
      lord: nakInfo.lord,
      percentElapsed: nakPercent,
    },
    yogam: { index: yogaIndex, name: YOGAS_27[yogaIndex] },
    karanam: { index: karanaIdx, name: KARANAS_11[karanaIdx] },
    moonSign,
    sunSign,
    chandrashtamam: {
      rasiName: chandraRasi.name,
      tamilName: chandraRasi.tamilName,
      nakshatras: chandraNaks,
    },
    sunrise: riseSet.sunrise,
    sunset: riseSet.sunset,
    moonrise: riseSet.moonrise,
    moonset: riseSet.moonset,
    rahuKalam: rahuRange.text,
    yamagandam: yamaRange.text,
    kuligai: kuligaiRange.text,
    abhijitMuhurtham,
    durmuhurtham,
    amritaKalam,
    observances,
    planetaryPositions,
    timeline,
    discrepancyReport,
  };
}

export function calculateMonthlyPanchangam(
  year: number,
  month: number, // 1..12
  location: { locationName: string; latitude: number; longitude: number; timezone: string },
  method: CalculationMethod = 'VAKYA'
) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const days: PanchangamResult[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    days.push(
      calculatePanchangam({
        date: dateStr,
        ...location,
        method,
      })
    );
  }
  return days;
}

export function calculateAnnualObservances(
  year: number,
  location: { locationName: string; latitude: number; longitude: number; timezone: string },
  method: CalculationMethod = 'VAKYA'
) {
  const observances: Array<{
    date: string;
    tamilDate: string;
    tithi: string;
    nakshatram: string;
    events: string[];
  }> = [];

  for (let m = 1; m <= 12; m++) {
    const daysInMonth = new Date(year, m, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const p = calculatePanchangam({ date: dateStr, ...location, method });
      if (p.observances.length > 0) {
        observances.push({
          date: dateStr,
          tamilDate: `${p.tamilYear.en} • ${p.tamilMonth.en} ${p.tamilDay}`,
          tithi: p.tithi.name,
          nakshatram: `${p.nakshatram.name} (${p.nakshatram.tamilName})`,
          events: p.observances,
        });
      }
    }
  }
  return observances;
}
