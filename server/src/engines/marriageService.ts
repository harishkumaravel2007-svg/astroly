import { NAKSHATRAS, RASIS } from './constants.js';
import { JathagamInput, JathagamResult, generateJathagam } from './jathagamService.js';

export interface PoruthamItem {
  name: string;
  tamilName: string;
  result: 'Porutham (Match)' | 'Madhyamam (Moderate)' | 'Mismatch';
  isCritical: boolean;
  explanation: string;
  traditionalReference: string;
  calculationDetails: string;
  caveats: string;
}

export interface MarriageMatchingResult {
  calculationMethod: string;
  brideChart: JathagamResult;
  groomChart: JathagamResult;
  poruthams: PoruthamItem[];
  matchedCount: number;
  criticalChecks: {
    rajju: string;
    vedhai: string;
    kujaDosham: {
      brideHas: boolean;
      groomHas: boolean;
      status: string;
      details: string;
    };
    seventhHouseAnalysis: string;
    venusJupiterAnalysis: string;
    dashaCompatibility: string;
  };
  overallVerdict: 'UTHAMAM' | 'MADHYAMAM' | 'NEEDS_REVIEW' | 'ADHAMAM';
  summaryNarrative: string;
  disclaimer: string;
}

const VASIYA_MAP: Record<number, number[]> = {
  0: [4, 7], // Mesha -> Simha, Vrischika
  1: [3, 6], // Rishabha -> Kataka, Thula
  2: [5],    // Mithuna -> Kanya
  3: [7, 8], // Kataka -> Vrischika, Dhanus
  4: [6],    // Simha -> Thula
  5: [2, 11], // Kanya -> Mithuna, Meena
  6: [9, 5], // Thula -> Makara, Kanya
  7: [3],    // Vrischika -> Kataka
  8: [11],   // Dhanus -> Meena
  9: [0, 10], // Makara -> Mesha, Kumbha
  10: [0],   // Kumbha -> Mesha
  11: [9],   // Meena -> Makara
};

// Classical Vedhai (incompatible) Nakshatra pairs (0-indexed)
const VEDHAI_PAIRS: Array<[number, number]> = [
  [0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20],
  [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
  [4, 13], [13, 22], [4, 22],
];

const PLANET_FRIENDS: Record<string, string[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

export function evaluateMarriageMatching(
  brideInput: JathagamInput,
  groomInput: JathagamInput
): MarriageMatchingResult {
  const brideChart = generateJathagam(brideInput);
  const groomChart = generateJathagam(groomInput);

  const bMoon = brideChart.planets.find((p) => p.planet === 'Moon')!;
  const gMoon = groomChart.planets.find((p) => p.planet === 'Moon')!;

  const bNakIdx = NAKSHATRAS.findIndex((n) => n.name === bMoon.nakshatra);
  const gNakIdx = NAKSHATRAS.findIndex((n) => n.name === gMoon.nakshatra);
  const bNak = NAKSHATRAS[bNakIdx];
  const gNak = NAKSHATRAS[gNakIdx];

  // Count from Bride's Nakshatra to Groom's Nakshatra (1..27)
  const nakCount = ((gNakIdx - bNakIdx + 27) % 27) + 1;
  // Count from Bride's Rasi to Groom's Rasi (1..12)
  const rasiCount = ((gMoon.signIndex - bMoon.signIndex + 12) % 12) + 1;

  // 1. Dina Porutham
  const dinaMod = nakCount % 9;
  const dinaGood = [2, 4, 6, 8, 9, 0].includes(dinaMod) && nakCount !== 1;
  const dina: PoruthamItem = {
    name: 'Dina Porutham',
    tamilName: 'தினப் பொருத்தம்',
    result: dinaGood ? 'Porutham (Match)' : nakCount === 1 ? 'Madhyamam (Moderate)' : 'Mismatch',
    isCritical: false,
    explanation: dinaGood
      ? 'Supports daily harmony, health, and mutual longevity.'
      : 'Count from Bride to Groom Nakshatra falls in an unfavorable Dina remainder.',
    traditionalReference: 'Brihat Parashara / Tamil Thirumana Porutham',
    calculationDetails: `Count from ${bNak.name} to ${gNak.name} = ${nakCount} (mod 9 = ${dinaMod}).`,
    caveats: 'If Rasi and Graha Maitri are strong, Dina mismatch is often mitigated.',
  };

  // 2. Gana Porutham
  let ganaResult: PoruthamItem['result'] = 'Mismatch';
  if (bNak.gana === gNak.gana) ganaResult = 'Porutham (Match)';
  else if (
    (bNak.gana === 'Deva' && gNak.gana === 'Manushya') ||
    (bNak.gana === 'Manushya' && gNak.gana === 'Deva')
  ) {
    ganaResult = 'Madhyamam (Moderate)';
  } else if (gNak.gana === 'Deva' && bNak.gana === 'Rakshasa') {
    ganaResult = 'Madhyamam (Moderate)';
  }
  const gana: PoruthamItem = {
    name: 'Gana Porutham',
    tamilName: 'கணப் பொருத்தம்',
    result: ganaResult,
    isCritical: false,
    explanation: `Bride is ${bNak.gana} Gana and Groom is ${gNak.gana} Gana, indicating temperament compatibility.`,
    traditionalReference: 'Classical Nakshatra Gana Koota',
    calculationDetails: `Bride (${bNak.name}): ${bNak.gana} | Groom (${gNak.name}): ${gNak.gana}`,
    caveats: 'Rakshasa-Deva combinations require strong Rasi Athipathi and Lagna harmony.',
  };

  // 3. Mahendra Porutham
  const mahendraGood = [4, 7, 10, 13, 16, 19, 22, 25].includes(nakCount);
  const mahendra: PoruthamItem = {
    name: 'Mahendra Porutham',
    tamilName: 'மகேந்திரப் பொருத்தம்',
    result: mahendraGood ? 'Porutham (Match)' : 'Mismatch',
    isCritical: false,
    explanation: mahendraGood
      ? 'Indicates progeny blessings and sustained family growth.'
      : 'Nak count does not fall in Mahendra positions (4, 7, 10, 13, 16, 19, 22, 25).',
    traditionalReference: 'Tamil Dasha Porutham Tradition',
    calculationDetails: `Nakshatra count = ${nakCount}`,
    caveats: 'Non-essential if Sthree Deergha and Putra Bhava (5th house) are strong.',
  };

  // 4. Sthree Deergha Porutham
  const sthreeGood = nakCount >= 13;
  const sthree: PoruthamItem = {
    name: 'Sthree Deergha Porutham',
    tamilName: 'ஸ்திரீ தீர்க்கப் பொருத்தம்',
    result: sthreeGood ? 'Porutham (Match)' : nakCount >= 9 ? 'Madhyamam (Moderate)' : 'Mismatch',
    isCritical: false,
    explanation: sthreeGood
      ? 'Groom Nakshatra is 13+ stars away from Bride Nakshatra, supporting long-term prosperity.'
      : 'Distance is below 13 Nakshatras.',
    traditionalReference: 'South Indian Porutham Shastra',
    calculationDetails: `Distance = ${nakCount} Nakshatras (threshold ≥ 13).`,
    caveats: 'Often waived when Rasi Porutham is Uttama.',
  };

  // 5. Yoni Porutham
  const yoniSame = bNak.yoni === gNak.yoni;
  const yoni: PoruthamItem = {
    name: 'Yoni Porutham',
    tamilName: 'யோனிப் பொருத்தம்',
    result: yoniSame ? 'Porutham (Match)' : 'Madhyamam (Moderate)',
    isCritical: false,
    explanation: `Bride Yoni: ${bNak.yoni} (${bNak.yoniGender}) | Groom Yoni: ${gNak.yoni} (${gNak.yoniGender}).`,
    traditionalReference: 'Ashta Koota / Dasha Porutham Yoni Table',
    calculationDetails: `Animal symbols: ${bNak.yoni} & ${gNak.yoni}`,
    caveats: 'Evaluates physical and instinctive compatibility.',
  };

  // 6. Rasi Porutham
  const rasiGood = [1, 3, 4, 7, 9, 10, 11].includes(rasiCount);
  const rasi: PoruthamItem = {
    name: 'Rasi Porutham',
    tamilName: 'ராசிப் பொருத்தம்',
    result: rasiGood ? 'Porutham (Match)' : 'Mismatch',
    isCritical: true,
    explanation: rasiGood
      ? `Moon signs are in ${rasiCount}/12 relationship, supporting family unity.`
      : `Shashtashtama (6/8) or Dwirdwadasa (2/12) Moon sign relation (${rasiCount}).`,
    traditionalReference: 'Rasi Koota / Bhakoota',
    calculationDetails: `Bride Rasi: ${RASIS[bMoon.signIndex].name} | Groom Rasi: ${RASIS[gMoon.signIndex].name} (Count = ${rasiCount})`,
    caveats: 'Rasi Athipathi (Lord friendship) can neutralize 6/8 or 2/12 Rasi mismatch.',
  };

  // 7. Rasi Athipathi (Graha Maitri)
  const bLord = RASIS[bMoon.signIndex].lord;
  const gLord = RASIS[gMoon.signIndex].lord;
  const lordMatch =
    bLord === gLord ||
    PLANET_FRIENDS[bLord]?.includes(gLord) ||
    PLANET_FRIENDS[gLord]?.includes(bLord);
  const rasiAthipathi: PoruthamItem = {
    name: 'Rasi Athipathi Porutham',
    tamilName: 'ராசி அதிபதி பொருத்தம்',
    result: lordMatch ? 'Porutham (Match)' : 'Mismatch',
    isCritical: false,
    explanation: `Moon sign lords are ${bLord} (Bride) and ${gLord} (Groom).`,
    traditionalReference: 'Graha Maitri Koota',
    calculationDetails: `${bLord} ↔ ${gLord}`,
    caveats: 'Strong friendship between Rasi lords indicates mental alignment.',
  };

  // 8. Vasiya Porutham
  const vasiyaGood =
    bMoon.signIndex === gMoon.signIndex ||
    VASIYA_MAP[bMoon.signIndex]?.includes(gMoon.signIndex) ||
    VASIYA_MAP[gMoon.signIndex]?.includes(bMoon.signIndex);
  const vasiya: PoruthamItem = {
    name: 'Vasiya Porutham',
    tamilName: 'வசியப் பொருத்தம்',
    result: vasiyaGood ? 'Porutham (Match)' : 'Madhyamam (Moderate)',
    isCritical: false,
    explanation: vasiyaGood
      ? 'Natural magnetic attraction and mutual affection between the Moon signs.'
      : 'Neutral attraction; relies on 7th house and Venus/Jupiter strength.',
    traditionalReference: 'Vashya Koota',
    calculationDetails: `${RASIS[bMoon.signIndex].name} ↔ ${RASIS[gMoon.signIndex].name}`,
    caveats: 'Secondary porutham.',
  };

  // 9. Rajju Porutham (Critical!)
  const rajjuSame = bNak.rajju === gNak.rajju;
  const rajju: PoruthamItem = {
    name: 'Rajju Porutham',
    tamilName: 'ரஜ்ஜு பொருத்தம்',
    result: !rajjuSame ? 'Porutham (Match)' : 'Mismatch',
    isCritical: true,
    explanation: !rajjuSame
      ? `Different Rajju groups (${bNak.rajju} vs ${gNak.rajju}) — auspicious for marital longevity.`
      : `Same Rajju (${bNak.rajju} Rajju) — traditional caution advised.`,
    traditionalReference: 'Tamil Thirumana Porutham (Panchangam Rajju)',
    calculationDetails: `Bride: ${bNak.rajju} Rajju | Groom: ${gNak.rajju} Rajju`,
    caveats: 'Sira Rajju mismatch is considered strictest; Pada/Kati Rajju may have exceptions if Lagna & 8th house are strong.',
  };

  // 10. Vedhai Porutham (Critical!)
  const isVedhai = VEDHAI_PAIRS.some(
    ([a, b]) => (a === bNakIdx && b === gNakIdx) || (b === bNakIdx && a === gNakIdx)
  );
  const vedhai: PoruthamItem = {
    name: 'Vedhai Porutham',
    tamilName: 'வேதைப் பொருத்தம்',
    result: !isVedhai ? 'Porutham (Match)' : 'Mismatch',
    isCritical: true,
    explanation: !isVedhai
      ? 'No Vedhai (afflicting) pair between the two Nakshatras.'
      : `${bNak.name} and ${gNak.name} form a classical Vedhai pair.`,
    traditionalReference: 'Nakshatra Vedhai Shastra',
    calculationDetails: `${bNak.name} (${bNakIdx + 1}) vs ${gNak.name} (${gNakIdx + 1})`,
    caveats: 'Vedhai is a primary rejection rule in traditional Tamil matching.',
  };

  const poruthams = [dina, gana, mahendra, sthree, yoni, rasi, rasiAthipathi, vasiya, rajju, vedhai];
  const matchedCount = poruthams.filter((p) => p.result !== 'Mismatch').length;

  // Kuja Dosha comparison
  const bKuja = brideChart.doshas.find((d) => d.name.includes('Kuja'))!;
  const gKuja = groomChart.doshas.find((d) => d.name.includes('Kuja'))!;
  let kujaStatus = 'Compatible (No Kuja Dosham)';
  if (bKuja.present && gKuja.present) {
    kujaStatus = 'Mutual Kuja Dosham (Balanced / Neutralized)';
  } else if (bKuja.present !== gKuja.present) {
    kujaStatus = 'Asymmetric Kuja Dosham – Requires Jyotishi Cancellation Review';
  }

  const b7th = brideChart.houses[6];
  const g7th = groomChart.houses[6];
  const bVenus = brideChart.planets.find((p) => p.planet === 'Venus')!;
  const gVenus = groomChart.planets.find((p) => p.planet === 'Venus')!;
  const bJup = brideChart.planets.find((p) => p.planet === 'Jupiter')!;
  const gJup = groomChart.planets.find((p) => p.planet === 'Jupiter')!;

  let overallVerdict: MarriageMatchingResult['overallVerdict'] = 'MADHYAMAM';
  if (isVedhai || rajjuSame) {
    overallVerdict = 'ADHAMAM';
  } else if (matchedCount >= 7 && bKuja.present === gKuja.present) {
    overallVerdict = 'UTHAMAM';
  } else if (bKuja.present !== gKuja.present || matchedCount < 5) {
    overallVerdict = 'NEEDS_REVIEW';
  }

  return {
    calculationMethod: brideInput.calculationMethod,
    brideChart,
    groomChart,
    poruthams,
    matchedCount,
    criticalChecks: {
      rajju: rajju.result,
      vedhai: vedhai.result,
      kujaDosham: {
        brideHas: bKuja.present,
        groomHas: gKuja.present,
        status: kujaStatus,
        details: `Bride: ${bKuja.description} | Groom: ${gKuja.description}`,
      },
      seventhHouseAnalysis: `Bride 7th House: ${b7th.signName} (Lord ${b7th.lord} in H${b7th.lordHouse}). Groom 7th House: ${g7th.signName} (Lord ${g7th.lord} in H${g7th.lordHouse}).`,
      venusJupiterAnalysis: `Bride Venus in H${bVenus.houseNumber} (${bVenus.dignity}), Jupiter in H${bJup.houseNumber}. Groom Venus in H${gVenus.houseNumber} (${gVenus.dignity}), Jupiter in H${gJup.houseNumber}.`,
      dashaCompatibility: `Bride Birth Dasha: ${brideChart.dashas[0].planet} | Groom Birth Dasha: ${groomChart.dashas[0].planet}. Ensure Dasha Sandhi (simultaneous major period transitions) do not overlap within 6 months.`,
    },
    overallVerdict,
    summaryNarrative: `${matchedCount} of 10 Poruthams align (${overallVerdict}). Rajju: ${rajju.result}; Vedhai: ${vedhai.result}; Kuja Dosham: ${kujaStatus}.`,
    disclaimer:
      'Traditional Porutham is one dimension of marriage compatibility. Full horoscope evaluation (Lagna, 7th house, Navamsa D9, Dasha Sandhi, and family values) by a qualified Jyotishi is recommended.',
  };
}
