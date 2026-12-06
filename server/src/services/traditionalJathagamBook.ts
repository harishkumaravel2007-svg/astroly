import { JathagamResult } from '../engines/jathagamService.js';

export const TAMIL_NAKSHATRA_FULL: Record<string, string> = {
  Ashwini: 'அஸ்வினி',
  Bharani: 'பரணி',
  Krittika: 'கார்த்திகை',
  Rohini: 'ரோகிணி',
  Mrigashira: 'மிருகசீரிஷம்',
  Ardra: 'திருவாதிரை',
  Punarvasu: 'புனர்பூசம்',
  Pushya: 'பூசம்',
  Ashlesha: 'ஆயில்யம்',
  Magha: 'மகம்',
  'Purva Phalguni': 'பூரம்',
  'Uttara Phalguni': 'உத்திரம்',
  Hasta: 'ஹஸ்தம்',
  Chitra: 'சித்திரை',
  Swati: 'சுவாதி',
  Vishakha: 'விசாகம்',
  Anuradha: 'அனுஷம்',
  Jyeshtha: 'கேட்டை',
  Mula: 'மூலம்',
  'Purva Ashadha': 'பூராடம்',
  'Uttara Ashadha': 'உத்திராடம்',
  Shravana: 'திருவோணம்',
  Dhanishta: 'அவிட்டம்',
  Shatabhisha: 'சதயம்',
  'Purva Bhadrapada': 'பூரட்டாதி',
  'Uttara Bhadrapada': 'உத்திரட்டாதி',
  Revati: 'ரேவதி',
};

export const TAMIL_PLANET_FULL: Record<string, string> = {
  Sun: 'சூரியன்',
  Moon: 'சந்திரன்',
  Mars: 'செவ்வாய்',
  Mercury: 'புதன்',
  Jupiter: 'குரு (வியாழன்)',
  Venus: 'சுக்கிரன்',
  Saturn: 'சனி',
  Rahu: 'ராகு',
  Ketu: 'கேது',
  Lagna: 'இலக்கினம்',
};

export const TAMIL_DIGNITY_FULL: Record<string, string> = {
  Exalted: 'உச்சம்',
  Debilitated: 'நீசம்',
  'Own Sign': 'ஆட்சி',
  Moolatrikona: 'மூலத்திரிகோணம்',
  Friendly: 'நட்பு',
  Enemy: 'பகை',
  Neutral: 'சமம்',
};

const NAKSHATRA_LORDS = ['கேது', 'சுக்கிரன்', 'சூரியன்', 'சந்திரன்', 'செவ்வாய்', 'ராகு', 'குரு', 'சனி', 'புதன்'];
const NAKSHATRA_LIST = Object.keys(TAMIL_NAKSHATRA_FULL);

const YONI_ANIMALS = [
  'குதிரை', 'யானை', 'ஆடு', 'நாகம்', 'நாய்', 'பூனை', 'எலி', 'பசு', 'எருமை',
  'புலி', 'மான்', 'குரங்கு', 'கீரி', 'சிங்கம்',
];
const GANAM_NAMES = ['தேவ கணம்', 'மனுஷ கணம்', 'ராட்சஸ கணம்'];
const NADI_NAMES = ['ஆதி (வாதம்)', 'மத்ய (பித்தம்)', 'அந்த்ய (சிலேத்துமம்)'];
const RAJJU_NAMES = ['பாத ரச்சு', 'தொடை ரச்சு', 'நாபி ரச்சு', 'கழுத்து ரச்சு', 'சிரோ ரச்சு'];
const PAKSHI_NAMES = ['வல்லூறு', 'ஆந்தை', 'காகம்', 'கோழி', 'மயில்'];
const TREES = ['எட்டி', 'நெல்லி', 'அத்தி', 'நாவல்', 'கருங்காலி', 'செங்கருங்காலி', 'மூங்கில்', 'அரசு', 'புன்னை', 'ஆலமரம்', 'பலா', 'வன்னி', 'வேம்பு', 'வில்வம்', 'மருதம்', 'விளா', 'மகிழ்', 'பிராய்', 'மாமரம்', 'வஞ்சி', 'பலாசு', 'எருக்கு', 'வன்னி', 'கடம்பு', 'மாமரம்', 'வேப்பை', 'இலுப்பை'];

const LUCKY_BY_SIGN: Array<{
  num: string; stone: string; dir: string; day: string; color: string; flower: string;
  lagnaTrait: string; houseFacing: string;
}> = [
  { num: '9, 1, 5', stone: 'பவளம்', dir: 'கிழக்கு', day: 'செவ்வாய்', color: 'செம்மை / ஆரஞ்சு', flower: 'செண்பகம்', lagnaTrait: 'துணிச்சலும், தலைமைப் பண்பும், சுறுசுறுப்பும் கொண்டவர். எடுத்த காரியத்தை விடாமுயற்சியுடன் முடிப்பவர்.', houseFacing: 'கிழக்கு மற்றும் வடக்கு பார்த்த மனை நன்மை தரும்.' },
  { num: '6, 5, 8', stone: 'வைரம்', dir: 'தென்கிழக்கு', day: 'வெள்ளி', color: 'வெண்மை / இளநீலம்', flower: 'மல்லிகை', lagnaTrait: 'பொறுமையும், கலைநயமும், செல்வச் சேர்க்கையும் கொண்டவர். குடும்பப் பாசம் மிகுந்தவர்.', houseFacing: 'தெற்கு அல்லது கிழக்கு பார்த்த மனை சிறப்பு.' },
  { num: '5, 3, 6', stone: 'மரகதம்', dir: 'வடக்கு', day: 'புதன்', color: 'பச்சை', flower: 'மல்லி / முல்லை', lagnaTrait: 'அறிவாற்றல், பேச்சுத் திறமை, கல்வி மற்றும் நுண்ணறிவு மிக்கவர். பல துறைகளில் சிறந்து விளங்குவார்.', houseFacing: 'வடக்கு அல்லது கிழக்கு பார்த்த மனை மிகச் சிறந்தது.' },
  { num: '2, 1, 7', stone: 'முத்து', dir: 'வடமேற்கு', day: 'திங்கள்', color: 'வெண்மை / வெளிர்பச்சை', flower: 'தாமரை', lagnaTrait: 'அன்பும், இரக்க குணமும், தாய்ப் பாசமும் மிக்கவர். கற்பனைத் திறனும் நல்வாழ்வும் உடையவர்.', houseFacing: 'வடக்கு பார்த்த மனை நலம் தரும்.' },
  { num: '1, 4, 9', stone: 'மாணிக்கம்', dir: 'கிழக்கு', day: 'ஞாயிறு', color: 'பொன்னிறம் / சிவப்பு', flower: 'செந்தாமரை', lagnaTrait: 'கம்பீரமும், நேர்மையும், உயர்ந்த இலட்சியமும் கொண்டவர். சமூகத்தில் மதிப்புப் பெறுபவர்.', houseFacing: 'கிழக்கு பார்த்த மனை உன்னத பலன் தரும்.' },
  { num: '5, 6, 8', stone: 'மரகதம்', dir: 'வடக்கு', day: 'புதன்', color: 'இளம்பச்சை', flower: 'முல்லை', lagnaTrait: 'திட்டமிட்டுச் செயல்படும் திறனும், கணித/நிர்வாக ஆற்றலும் கொண்டவர். ஒழுக்க நெறி தவறாதவர்.', houseFacing: 'வடக்கு மற்றும் கிழக்கு பார்த்த மனை உத்தமம்.' },
  { num: '6, 5, 8', stone: 'வைரம்', dir: 'மேற்கு', day: 'வெள்ளி', color: 'வெண்பட்டு / வெளிர்மஞ்சள்', flower: 'மல்லி', lagnaTrait: 'நீதியும், சமநிலையும், அழகிய தோற்றமும், நயமான பேச்சும் உடையவர். அனைவரையும் கவரும் குணம் கொண்டவர்.', houseFacing: 'மேற்கு அல்லது வடக்கு பார்த்த மனை நலம் தரும்.' },
  { num: '9, 3, 2', stone: 'பவளம்', dir: 'வடக்கு', day: 'செவ்வாய்', color: 'சிவப்பு / மஞ்சள்', flower: 'செவ்வரளி', lagnaTrait: 'புத்திமானும், தனவானும், எடுத்த காரியத்தை முடிப்பவரும் ஆவார். ஆழமான சிந்தனையும் தைரியமும் மிக்கவர்.', houseFacing: 'வடக்கு மற்றும் கிழக்கு பார்த்த மனை மகா உத்தமம்.' },
  { num: '3, 1, 9', stone: 'புஷ்பராகம்', dir: 'வடகிழக்கு', day: 'வியாழன்', color: 'மஞ்சள்', flower: 'சாமந்தி', lagnaTrait: 'தர்ம சிந்தனையும், ஆன்மீக நாட்டமும், உயர்கல்வி ஆர்வமும் கொண்டவர். பெரியோர்களின் ஆசி பெற்றவர்.', houseFacing: 'வடகிழக்கு அல்லது கிழக்கு பார்த்த மனை சிறப்பு.' },
  { num: '8, 6, 5', stone: 'நீலம்', dir: 'மேற்கு', day: 'சனி', color: 'கருநீலம் / கறுப்பு', flower: 'நீலோற்பலம்', lagnaTrait: 'கடின உழைப்பும், பொறுப்பும், நீண்ட ஆயுளும் கொண்டவர். படிப்படியாக உயர்ந்த நிலையை அடைவார்.', houseFacing: 'மேற்கு அல்லது தெற்கு பார்த்த மனை நலம் தரும்.' },
  { num: '8, 4, 6', stone: 'நீலம்', dir: 'மேற்கு', day: 'சனி', color: 'நீலம் / ஊதா', flower: 'நந்தியாவட்டை', lagnaTrait: 'மனிதநேயமும், நவீன சிந்தனையும், நண்பர்கள் பலமும் கொண்டவர். சுய முயற்சியால் முன்னேறுவார்.', houseFacing: 'மேற்கு அல்லது வடக்கு பார்த்த மனை சிறப்பு.' },
  { num: '3, 7, 2', stone: 'புஷ்பராகம்', dir: 'வடகிழக்கு', day: 'வியாழன்', color: 'மஞ்சள் / வெண்மை', flower: 'பாரிஜாதம்', lagnaTrait: 'சாந்த குணமும், தெய்வ பக்தியும், கலை மற்றும் ஞான ஆர்வமும் மிக்கவர். அமைதியான வாழ்க்கை அமைவர்.', houseFacing: 'வடக்கு மற்றும் கிழக்கு பார்த்த மனை உத்தமம்.' },
];

export interface BhuktiEntry {
  dashaPlanet: string;
  dashaTamil: string;
  bhuktiPlanet: string;
  bhuktiTamil: string;
  durationText: string;
  startDate: string;
  endDate: string;
  predictionText: string;
  remedyText: string;
}

const BHUKTI_SEQUENCE = ['Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury', 'Ketu', 'Venus'];
const PLANET_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

function addDaysToIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

function getBhuktiPrediction(dashaPlanet: string, bhuktiPlanet: string): { pred: string; rem: string } {
  const dName = TAMIL_PLANET_FULL[dashaPlanet] || dashaPlanet;
  const bName = TAMIL_PLANET_FULL[bhuktiPlanet] || bhuktiPlanet;
  if (dashaPlanet === bhuktiPlanet) {
    return {
      pred: `${dName} மகாதிசையில் சுய புத்தி (சொந்த புத்தி) நடைபெறும் காலத்தில் வாழ்க்கையில் புதிய திருப்பங்கள், தொழில் நிலைத்தன்மை மற்றும் குடும்ப நலன் ஏற்படும். முயற்சிகளுக்கு ஏற்ற பலன் கிடைக்கும்.`,
      rem: `${dName} பகவானுக்கு உரிய கிழமைகளில் தீபம் ஏற்றி வழிபடுவது நன்மை தரும்.`,
    };
  }
  if (['Jupiter', 'Venus', 'Mercury', 'Moon'].includes(bhuktiPlanet)) {
    return {
      pred: `${dName} திசையில் ${bName} புத்தி காலத்தில் கல்வி, தொழில், திருமண சுபகாரியங்கள், பொருளாதார வளர்ச்சி மற்றும் உறவினர் ஒத்துழைப்பு மேம்படும். மனதில் மகிழ்ச்சியும் அமைதியும் நிலவும்.`,
      rem: `${bName} கிரகத்திற்குரிய தானம் மற்றும் ஆலய தரிசனம் நற்பலன்களைப் பெருக்கும்.`,
    };
  }
  return {
    pred: `${dName} திசையில் ${bName} புத்தி காலத்தில் பொறுமையுடனும் நிதானத்துடனும் செயல்படுவது அவசியம். கடின உழைப்பால் தடைகளைக் கடந்து முன்னேற்றம் காணலாம்; ஆரோக்கியத்திலும் செலவுகளிலும் கவனம் தேவை.`,
    rem: `விநாயகர் மற்றும் குலதெய்வ வழிபாடு செய்வதுடன் ${bName} சாந்தி பூஜை செய்வது தோஷங்களைக் குறைக்கும்.`,
  };
}

export function buildAll81Bhuktis(chart: JathagamResult): BhuktiEntry[] {
  const entries: BhuktiEntry[] = [];
  for (const dasha of chart.dashas) {
    const startIdx = BHUKTI_SEQUENCE.indexOf(dasha.planet);
    const totalDashaYears = PLANET_YEARS[dasha.planet] || dasha.years || 10;
    const dStart = new Date(`${dasha.startDate}T00:00:00Z`);
    const dEnd = new Date(`${dasha.endDate}T00:00:00Z`);
    const actualSpanDays = Math.max(30, (dEnd.getTime() - dStart.getTime()) / 86400000);
    let cursorDate = dasha.startDate;

    for (let i = 0; i < 9; i++) {
      const bPlanet = BHUKTI_SEQUENCE[(Math.max(0, startIdx) + i) % 9];
      const bWeight = (PLANET_YEARS[bPlanet] || 10) / 120;
      const fullBhuktiMonths = totalDashaYears * bWeight * 12;
      const yrs = Math.floor(fullBhuktiMonths / 12);
      const mos = Math.floor(fullBhuktiMonths % 12);
      const dys = Math.round((fullBhuktiMonths - Math.floor(fullBhuktiMonths)) * 30);

      const segDays = actualSpanDays * bWeight;
      const endDate = i === 8 ? dasha.endDate : addDaysToIso(cursorDate, segDays);
      const { pred, rem } = getBhuktiPrediction(dasha.planet, bPlanet);

      entries.push({
        dashaPlanet: dasha.planet,
        dashaTamil: TAMIL_PLANET_FULL[dasha.planet] || dasha.tamilName,
        bhuktiPlanet: bPlanet,
        bhuktiTamil: TAMIL_PLANET_FULL[bPlanet] || bPlanet,
        durationText: `${yrs} வருடம் ${mos} மாதம் ${dys} நாள்`,
        startDate: cursorDate,
        endDate,
        predictionText: pred,
        remedyText: rem,
      });
      cursorDate = endDate;
    }
  }
  return entries;
}

export function getTraditionalProfile(chart: JathagamResult) {
  const nakName = chart.panchangamAtBirth.nakshatra;
  const nakIdx = Math.max(0, NAKSHATRA_LIST.indexOf(nakName));
  const lagnaIdx = Math.max(0, Math.min(11, chart.lagna.signIndex));
  const lucky = LUCKY_BY_SIGN[lagnaIdx];

  const gregorianYear = Number(chart.input.birthDate.slice(0, 4)) || 2000;
  const sakaYear = gregorianYear - 78;
  const kaliYear = gregorianYear + 3101;
  const kollamYear = gregorianYear - 825;
  const pasaliYear = gregorianYear - 590;

  return {
    nakTamil: TAMIL_NAKSHATRA_FULL[nakName] || nakName,
    animal: YONI_ANIMALS[nakIdx % YONI_ANIMALS.length],
    pakshi: PAKSHI_NAMES[nakIdx % PAKSHI_NAMES.length],
    tree: TREES[nakIdx % TREES.length],
    rajju: RAJJU_NAMES[nakIdx % RAJJU_NAMES.length],
    nadi: NADI_NAMES[nakIdx % NADI_NAMES.length],
    ganam: GANAM_NAMES[nakIdx % GANAM_NAMES.length],
    lucky,
    eras: { sakaYear, kaliYear, kollamYear, pasaliYear },
    padasaram: chart.planets.map((p, idx) => {
      const pNakIdx = Math.max(0, NAKSHATRA_LIST.indexOf(p.nakshatra));
      return {
        no: idx + 1,
        nakTamil: TAMIL_NAKSHATRA_FULL[p.nakshatra] || p.nakshatra,
        pada: p.pada,
        planetTamil: TAMIL_PLANET_FULL[p.planet] || p.planet,
        saram: NAKSHATRA_LORDS[pNakIdx % 9],
      };
    }),
  };
}
