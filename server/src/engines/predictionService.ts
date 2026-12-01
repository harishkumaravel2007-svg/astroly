import { CalculationMethod, RASIS } from './constants.js';
import { JathagamResult } from './jathagamService.js';
import { calculatePanchangam } from './panchangamService.js';

export type PredictionCategory =
  | 'Marriage'
  | 'Career'
  | 'Business'
  | 'Education'
  | 'Finance'
  | 'Family'
  | 'Children'
  | 'Property'
  | 'Health'
  | 'Foreign Travel'
  | 'Spirituality'
  | 'General Life';

export const PREDICTION_CATEGORIES: PredictionCategory[] = [
  'Marriage',
  'Career',
  'Business',
  'Education',
  'Finance',
  'Family',
  'Children',
  'Property',
  'Health',
  'Foreign Travel',
  'Spirituality',
  'General Life',
];

export interface PredictionItem {
  category: PredictionCategory;
  prediction: string;
  supportingFactors: string[];
  applicablePeriod: string;
  traditionalInterpretation: string;
  confidence: 'Moderate' | 'Indicative' | 'Mixed';
  conflictingIndications: string[];
  calculationReferences: string[];
}

function findCurrentDasha(chart: JathagamResult, todayIso: string) {
  for (const md of chart.dashas) {
    if (todayIso >= md.startDate && todayIso <= md.endDate) {
      const bhukti = md.bhuktis.find((b) => todayIso >= b.startDate && todayIso <= b.endDate) ?? md.bhuktis[0];
      return {
        mahadasha: md.planet,
        bhukti: bhukti?.planet ?? md.planet,
        period: `${md.planet} Mahadasha (${md.startDate} to ${md.endDate}) / ${bhukti?.planet ?? ''} Bhukti (${bhukti?.startDate ?? ''} to ${bhukti?.endDate ?? ''})`,
      };
    }
  }
  const first = chart.dashas[0];
  return {
    mahadasha: first.planet,
    bhukti: first.bhuktis[0]?.planet ?? first.planet,
    period: `${first.planet} Mahadasha (${first.startDate} to ${first.endDate})`,
  };
}

export function generatePredictions(
  chart: JathagamResult,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): PredictionItem[] {
  const activeDasha = findCurrentDasha(chart, referenceDateIso);
  const transit = calculatePanchangam({
    date: referenceDateIso,
    locationName: chart.input.birthPlace,
    latitude: chart.input.latitude,
    longitude: chart.input.longitude,
    timezone: chart.input.timezone,
    method: chart.calculationMethod as CalculationMethod,
    ayanamsa: chart.ayanamsa,
  });

  const moonSign = chart.moonSign.index;
  const transitJup = transit.planetaryPositions.find((p) => p.planet === 'Jupiter')!;
  const transitSat = transit.planetaryPositions.find((p) => p.planet === 'Saturn')!;
  const jupFromMoon = ((Math.floor(transitJup.siderealLongitude / 30) - moonSign + 12) % 12) + 1;
  const satFromMoon = ((Math.floor(transitSat.siderealLongitude / 30) - moonSign + 12) % 12) + 1;

  const jupFavorable = [2, 5, 7, 9, 11].includes(jupFromMoon);
  const satSadeSati = [12, 1, 2].includes(satFromMoon);

  const planetMap = Object.fromEntries(chart.planets.map((p) => [p.planet, p]));
  const d9 = chart.divisionalCharts['D9'] ?? [];
  const d10 = chart.divisionalCharts['D10'] ?? [];

  const houseConfigs: Array<{
    category: PredictionCategory;
    houseNum: number;
    karaka: string;
    varga: string;
    vargaDesc: string;
    focusText: string;
    traditionalRef: string;
  }> = [
    {
      category: 'Marriage',
      houseNum: 7,
      karaka: 'Venus',
      varga: 'D9 (Navamsa)',
      vargaDesc: `D9 Lagna in ${RASIS[d9.find((x) => x.planet === 'Lagna')?.signIndex ?? 0].name}`,
      focusText: 'partnership harmony, marriage timing, and spousal support',
      traditionalRef: 'Brihat Parashara Hora Shastra – Kalatra Bhava (7th House) & Navamsa',
    },
    {
      category: 'Career',
      houseNum: 10,
      karaka: 'Saturn',
      varga: 'D10 (Dasamsa)',
      vargaDesc: `D10 Lagna in ${RASIS[d10.find((x) => x.planet === 'Lagna')?.signIndex ?? 0].name}`,
      focusText: 'professional authority, Karma Bhava momentum, and recognition',
      traditionalRef: 'Karma Bhava (10th House) & Dasamsa Varga Analysis',
    },
    {
      category: 'Business',
      houseNum: 7,
      karaka: 'Mercury',
      varga: 'D10 (Dasamsa)',
      vargaDesc: `Mercury in House ${planetMap['Mercury'].houseNumber} (${planetMap['Mercury'].dignity})`,
      focusText: 'commercial enterprise, trade partnerships, and calculated risk',
      traditionalRef: '7th/10th/11th Houses & Budha (Mercury) Strength',
    },
    {
      category: 'Education',
      houseNum: 4,
      karaka: 'Mercury',
      varga: 'D24 (Chaturvimsamsa)',
      vargaDesc: `4th & 5th Houses with Jupiter in H${planetMap['Jupiter'].houseNumber}`,
      focusText: 'academic focus, higher learning, and analytical mastery',
      traditionalRef: 'Vidya Bhava (4th/5th House) & Saraswati Karakas',
    },
    {
      category: 'Finance',
      houseNum: 2,
      karaka: 'Jupiter',
      varga: 'D2 (Hora)',
      vargaDesc: `11th House Labha (${chart.houses[10].signName}) & Dhana Bhava (2nd House)`,
      focusText: 'wealth accumulation, savings stability, and income channels',
      traditionalRef: 'Dhana (2nd) & Labha (11th) Bhava Principles',
    },
    {
      category: 'Family',
      houseNum: 2,
      karaka: 'Moon',
      varga: 'D1 (Rasi)',
      vargaDesc: `Moon in ${chart.moonSign.name} (${planetMap['Moon'].nakshatra})`,
      focusText: 'domestic peace, Kutumba (family) cohesion, and ancestral ties',
      traditionalRef: 'Kutumba Bhava (2nd House) & Matru Bhava (4th House)',
    },
    {
      category: 'Children',
      houseNum: 5,
      karaka: 'Jupiter',
      varga: 'D7 (Saptamsa)',
      vargaDesc: `Jupiter in H${planetMap['Jupiter'].houseNumber} (${planetMap['Jupiter'].dignity})`,
      focusText: 'progeny well-being, creative expression, and Purva Punya',
      traditionalRef: 'Putra Bhava (5th House) & Saptamsa (D7)',
    },
    {
      category: 'Property',
      houseNum: 4,
      karaka: 'Mars',
      varga: 'D4 (Chaturthamsa)',
      vargaDesc: `Mars in H${planetMap['Mars'].houseNumber} & 4th House in ${chart.houses[3].signName}`,
      focusText: 'real estate, land acquisition, vehicles, and fixed assets',
      traditionalRef: 'Bhumi Karaka Mars & Chaturtha Bhava (4th House)',
    },
    {
      category: 'Health',
      houseNum: 6,
      karaka: 'Sun',
      varga: 'D1 / D30',
      vargaDesc: `Lagna Lord ${chart.houses[0].lord} in H${chart.houses[0].lordHouse}`,
      focusText: 'vitality, constitutional balance, and traditional Roga Bhava indicators',
      traditionalRef: 'Lagna Bala & Shashtha Bhava (6th House) – Traditional Jyotisha (Not medical advice)',
    },
    {
      category: 'Foreign Travel',
      houseNum: 12,
      karaka: 'Rahu',
      varga: 'D9 / D12',
      vargaDesc: `9th House (${chart.houses[8].signName}) & 12th House (${chart.houses[11].signName})`,
      focusText: 'long-distance journeys, overseas opportunities, and relocation',
      traditionalRef: '9th/12th Bhava & Rahu Transit Indications',
    },
    {
      category: 'Spirituality',
      houseNum: 9,
      karaka: 'Ketu',
      varga: 'D20 (Vimsamsa)',
      vargaDesc: `Ketu in H${planetMap['Ketu'].houseNumber} & 9th Lord ${chart.houses[8].lord} in H${chart.houses[8].lordHouse}`,
      focusText: 'Dharma, philosophical inquiry, pilgrimage, and inner detachment',
      traditionalRef: 'Dharma (9th), Moksha (12th) & Ketu Placement',
    },
    {
      category: 'General Life',
      houseNum: 1,
      karaka: 'Sun',
      varga: 'D1 (Rasi)',
      vargaDesc: `Lagna ${chart.lagna.signName} | Moon ${chart.moonSign.name}`,
      focusText: 'overall life trajectory, resilience, and current Dasha-Gochara synthesis',
      traditionalRef: 'Tanu Bhava (Lagna), Janma Rasi & Vimshottari Dasha',
    },
  ];

  return houseConfigs.map((cfg) => {
    const house = chart.houses[cfg.houseNum - 1];
    const karakaP = planetMap[cfg.karaka];
    const lordStrong = !['Debilitated'].includes(planetMap[house.lord]?.dignity ?? 'Neutral');
    const karakaStrong = !karakaP.isCombust && karakaP.dignity !== 'Debilitated';

    const supportingFactors = [
      `House ${cfg.houseNum} (${house.signName}) ruled by ${house.lord} placed in House ${house.lordHouse}.`,
      `Karaka ${cfg.karaka} is in House ${karakaP.houseNumber} (${karakaP.signName}, ${karakaP.dignity}${karakaP.isRetrograde ? ', Retrograde' : ''}${karakaP.isCombust ? ', Combust' : ''}).`,
      `Active Vimshottari Period: ${activeDasha.period}.`,
      `Current Gochara: Transit Jupiter in House ${jupFromMoon} from Moon (${jupFavorable ? 'Favorable' : 'Neutral/Effort-oriented'}); Transit Saturn in House ${satFromMoon} from Moon${satSadeSati ? ' (Sade Sati phase)' : ''}.`,
      `${cfg.varga}: ${cfg.vargaDesc}.`,
    ];

    const conflictingIndications: string[] = [];
    if (karakaP.isCombust) conflictingIndications.push(`${cfg.karaka} is combust (Astangata), softening its overt results.`);
    if (karakaP.dignity === 'Debilitated') conflictingIndications.push(`${cfg.karaka} is in debilitation, requiring patience and steady effort.`);
    if (satSadeSati) conflictingIndications.push('Saturn transit near Janma Rasi calls for disciplined pacing.');
    if (cfg.category === 'Marriage' && chart.doshas.some((d) => d.name.includes('Kuja') && d.present)) {
      conflictingIndications.push('Kuja Dosham indicator present; verify cancellation and partner chart compatibility.');
    }
    if (conflictingIndications.length === 0) {
      conflictingIndications.push('No major classical afflictions noted for this house, though Ashtakavarga Bindu strength governs exact magnitude.');
    }

    const confidence: PredictionItem['confidence'] =
      lordStrong && karakaStrong && jupFavorable ? 'Moderate' : lordStrong || karakaStrong ? 'Indicative' : 'Mixed';

    const tone =
      jupFavorable && lordStrong
        ? `Constructive momentum is indicated for ${cfg.focusText}.`
        : `Gradual, disciplined progress is indicated for ${cfg.focusText}, with results maturing through sustained effort.`;

    return {
      category: cfg.category,
      prediction: `${tone} Under ${activeDasha.mahadasha} Mahadasha and ${activeDasha.bhukti} Bhukti, House ${cfg.houseNum} themes are activated.`,
      supportingFactors,
      applicablePeriod: activeDasha.period,
      traditionalInterpretation: `Classical Jyotisha evaluates ${cfg.focusText} through ${house.lord} (House ${cfg.houseNum} lord) and ${cfg.karaka} (natural significator), modulated by ${chart.calculationMethod} planetary longitudes.`,
      confidence,
      conflictingIndications,
      calculationReferences: [
        `Method: ${chart.calculationMethod} (${chart.ayanamsa} Ayanamsa ${chart.ayanamsaDeg}°)`,
        cfg.traditionalRef,
        'Note: Astrological interpretations are traditional guidance, not deterministic guarantees.',
      ],
    };
  });
}
