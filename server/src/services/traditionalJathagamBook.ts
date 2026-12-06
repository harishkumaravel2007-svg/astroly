import { RASIS } from '../engines/constants.js';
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
const TREES = [
  'எட்டி', 'நெல்லி', 'அத்தி', 'நாவல்', 'கருங்காலி', 'செங்கருங்காலி', 'மூங்கில்', 'அரசு', 'புன்னை',
  'ஆலமரம்', 'பலா', 'வன்னி', 'வேம்பு', 'வில்வம்', 'மருதம்', 'விளா', 'மகிழ்', 'பிராய்',
  'மாமரம்', 'வஞ்சி', 'பலாசு', 'எருக்கு', 'வன்னி', 'கடம்பு', 'மாமரம்', 'வேப்பை', 'இலுப்பை',
];

const LUCKY_BY_SIGN = [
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

const HOUSE_TOPICS: Array<{ house: number; name: string; domain: string }> = [
  { house: 1, name: '1-ஆம் பாவகம் (இலக்கினம் / தனு ஸ்தானம்)', domain: 'உடல் நலம், ஆளுமை, தோற்றம் மற்றும் சுய முயற்சி' },
  { house: 2, name: '2-ஆம் பாவகம் (தன, குடும்ப, வாக்கு ஸ்தானம்)', domain: 'தனம், குடும்ப ஒற்றுமை, பேச்சுத் திறன் மற்றும் ஆரம்பக் கல்வி' },
  { house: 3, name: '3-ஆம் பாவகம் (தைரிய, சகோதர ஸ்தானம்)', domain: 'துணிச்சல், இளைய சகோதரம், தகவல் தொடர்பு மற்றும் குறுகிய பயணங்கள்' },
  { house: 4, name: '4-ஆம் பாவகம் (சுக, மாதுர், வாகனம் ஸ்தானம்)', domain: 'தாயார் நலம், வீடு, நிலம், வாகனம் மற்றும் கல்வி நிலை' },
  { house: 5, name: '5-ஆம் பாவகம் (பூர்வ புண்ணிய, புத்திர ஸ்தானம்)', domain: 'பூர்வ புண்ணியம், குழந்தைகள், அறிவு மற்றும் ஆன்மீக நாட்டம்' },
  { house: 6, name: '6-ஆம் பாவகம் (ரோக, ருண, சத்ரு ஸ்தானம்)', domain: 'உழைப்பு, போட்டி வெற்றி, கடன் மற்றும் உடல் நலப் பாதுகாப்பு' },
  { house: 7, name: '7-ஆம் பாவகம் (களத்திர, கூட்டுத் தொழில் ஸ்தானம்)', domain: 'திருமண வாழ்க்கை, வாழ்க்கைத் துணை மற்றும் கூட்டாண்மை' },
  { house: 8, name: '8-ஆம் பாவகம் (ஆயுள், அஷ்டம ஸ்தானம்)', domain: 'ஆயுள் பலம், திடீர் மாற்றங்கள் மற்றும் ஆராய்ச்சித் திறன்' },
  { house: 9, name: '9-ஆம் பாவகம் (பாக்கிய, பிதுர், தர்ம ஸ்தானம்)', domain: 'தந்தை நலம், அதிர்ஷ்டம், உயர்கல்வி, தர்மம் மற்றும் தொலைதூரப் பயணம்' },
  { house: 10, name: '10-ஆம் பாவகம் (கர்ம, தொழில் ஸ்தானம்)', domain: 'தொழில், உத்தியோகம், அந்தஸ்து மற்றும் சமூகப் புகழ்' },
  { house: 11, name: '11-ஆம் பாவகம் (லாப, ஆசை ஸ்தானம்)', domain: 'வருமானம், லாபம், மூத்த சகோதரம் மற்றும் விருப்ப நிறைவேற்றம்' },
  { house: 12, name: '12-ஆம் பாவகம் (விரய, மோட்ச ஸ்தானம்)', domain: 'செலவு கட்டுப்பாடு, வெளிநாட்டுத் தொடர்பு மற்றும் ஆன்மீக மோட்ச சிந்தனை' },
];

export interface BhuktiEntry {
  dashaPlanet: string;
  dashaTamil: string;
  bhuktiPlanet: string;
  bhuktiTamil: string;
  durationText: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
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

function getChartLinkedBhuktiPrediction(
  chart: JathagamResult,
  dashaPlanet: string,
  bhuktiPlanet: string
): { pred: string; rem: string } {
  const dName = TAMIL_PLANET_FULL[dashaPlanet] || dashaPlanet;
  const bName = TAMIL_PLANET_FULL[bhuktiPlanet] || bhuktiPlanet;
  const bInfo = chart.planets.find((p) => p.planet === bhuktiPlanet);
  const dInfo = chart.planets.find((p) => p.planet === dashaPlanet);

  const bHouse = bInfo ? `${bInfo.houseNumber}-ஆம் பாவகம் (${bInfo.signTamil})` : 'அதன் நிலை';
  const bDig = bInfo ? (TAMIL_DIGNITY_FULL[bInfo.dignity] || bInfo.dignity) : 'சமம்';
  const dHouse = dInfo ? `${dInfo.houseNumber}-ஆம் பாவகம்` : 'தசை நிலை';
  const bRetro = bInfo?.isRetrograde ? ' வக்ர கதியில் இருப்பதால் நிதானம் தேவை.' : '';
  const bCombust = bInfo?.isCombust ? ' அஸ்தங்கம் பெற்றிருப்பதால் கூடுதல் முயற்சி அவசியம்.' : '';

  const houseFocus =
    bInfo && [1, 5, 9].includes(bInfo.houseNumber)
      ? 'அதிர்ஷ்டம், கல்வி, ஆன்மீகம் மற்றும் சுய முன்னேற்றத்தில் நற்பலன்கள் கூடும்.'
      : bInfo && [2, 10, 11].includes(bInfo.houseNumber)
      ? 'தொழில் வளர்ச்சி, தன வரவு மற்றும் லாப வாய்ப்புகள் பிரகாசமாக அமையும்.'
      : bInfo && [4, 7].includes(bInfo.houseNumber)
      ? 'குடும்ப ஒற்றுமை, வீடு/வாகன சுகம் மற்றும் சுபகாரியங்கள் கைகூடும்.'
      : 'உழைப்புக்கு ஏற்ற பலனும், பொறுமையால் தடை நீக்கமும் உண்டாகும்.';

  const pred =
    dashaPlanet === bhuktiPlanet
      ? `${dName} மகாதிசையில் சுய புத்தி நடைபெறும் இக்காலத்தில் ${dName} ஜாதகத்தில் ${dHouse} (${bDig}) நிலையில் அமைந்துள்ளதால், ${houseFocus}${bRetro}${bCombust}`
      : `${dName} (${dHouse}) மகாதிசையில் ${bName} புத்தி நடைபெறும் போது, ${bName} உங்கள் ஜாதகத்தில் ${bHouse} இடத்தில் ${bDig} பலத்துடன் இருப்பதால் ${houseFocus}${bRetro}${bCombust}`;

  const rem =
    bInfo?.dignity === 'Debilitated' || bInfo?.isCombust
      ? `${bName} பகவானுக்கு உரிய கிழமையில் தீபம் ஏற்றி வழிபடுவதும், ஏழைகளுக்கு அன்னதானம் செய்வதும் பலத்தை அதிகரிக்கும்.`
      : `${dName} மற்றும் ${bName} அருளால் நலம் பெருக குலதெய்வ வழிபாடு செய்வது சிறந்தது.`;

  return { pred, rem };
}

export function buildAll81Bhuktis(chart: JathagamResult): BhuktiEntry[] {
  const todayIso = new Date().toISOString().slice(0, 10);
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
      const isCurrent = todayIso >= cursorDate && todayIso <= endDate;
      const { pred, rem } = getChartLinkedBhuktiPrediction(chart, dasha.planet, bPlanet);

      entries.push({
        dashaPlanet: dasha.planet,
        dashaTamil: TAMIL_PLANET_FULL[dasha.planet] || dasha.tamilName,
        bhuktiPlanet: bPlanet,
        bhuktiTamil: TAMIL_PLANET_FULL[bPlanet] || bPlanet,
        durationText: `${yrs} வருடம் ${mos} மாதம் ${dys} நாள்`,
        startDate: cursorDate,
        endDate,
        isCurrent,
        predictionText: pred,
        remedyText: rem,
      });
      cursorDate = endDate;
    }
  }
  return entries;
}

export function buildTwelveHousesAnalysis(chart: JathagamResult): Array<{
  house: number;
  title: string;
  signTamil: string;
  occupants: string;
  interpretation: string;
}> {
  return HOUSE_TOPICS.map((ht) => {
    const signIdx = (chart.lagna.signIndex + ht.house - 1) % 12;
    const signTamil = RASIS[signIdx].tamilName;
    const occ = chart.planets.filter((p) => p.houseNumber === ht.house);
    const occNames = occ.length
      ? occ.map((p) => `${TAMIL_PLANET_FULL[p.planet] || p.planet} (${TAMIL_DIGNITY_FULL[p.dignity] || p.dignity})`).join(', ')
      : 'கிரகங்கள் இல்லை (காலி பாவகம்)';

    let detail = `${signTamil} இராசியில் அமைந்துள்ள இந்தப் பாவகம் ${ht.domain} ஆகியவற்றைக் குறிக்கிறது. `;
    if (occ.length > 0) {
      const hasBenefic = occ.some((p) => ['Jupiter', 'Venus', 'Mercury', 'Moon'].includes(p.planet));
      const hasMalefic = occ.some((p) => ['Saturn', 'Mars', 'Rahu', 'Ketu', 'Sun'].includes(p.planet));
      if (hasBenefic) {
        detail += `இங்கு சுப கிரக அமைப்பு இருப்பதால் ${ht.domain} துறைகளில் இயல்பான வளர்ச்சியும் நல்வாய்ப்புகளும் உருவாகும். `;
      }
      if (hasMalefic) {
        detail += `அனுபவ கிரகங்களின் சேர்க்கையால் கடின உழைப்பும் பொறுமையும் பின்னாளில் உறுதியான வெற்றியைத் தரும்.`;
      }
    } else {
      detail += `இங்கு நேரடி கிரகங்கள் இல்லாததால், ${signTamil} இராசி அதிபதியின் பலம் மற்றும் சுபப் பார்வையைப் பொறுத்துப் பலன்கள் அமையும்.`;
    }
    return {
      house: ht.house,
      title: ht.name,
      signTamil,
      occupants: occNames,
      interpretation: detail.trim(),
    };
  });
}

export function buildPlanetaryAspectsList(chart: JathagamResult): string[] {
  const lines: string[] = [];
  for (const p of chart.planets) {
    const pTam = TAMIL_PLANET_FULL[p.planet] || p.planet;
    const aspectOffsets =
      p.planet === 'Mars' ? [4, 7, 8] :
      p.planet === 'Jupiter' || p.planet === 'Rahu' || p.planet === 'Ketu' ? [5, 7, 9] :
      p.planet === 'Saturn' ? [3, 7, 10] : [7];

    const targetHouses = aspectOffsets.map((off) => ((p.houseNumber - 1 + off - 1) % 12) + 1);
    const targetSigns = aspectOffsets.map((off) => RASIS[(p.signIndex + off - 1) % 12].tamilName);
    lines.push(
      `${pTam} (${p.houseNumber}-ஆம் பாவகம், ${p.signTamil}): ${targetHouses.map((h, i) => `${h}-ஆம் பாவகம் (${targetSigns[i]})`).join(', ')} ஆகிய இடங்களைப் பார்க்கிறார்.`
    );
  }
  return lines;
}

export function buildLifePredictionChapters(chart: JathagamResult): Array<{ title: string; body: string }> {
  const findP = (name: string) => chart.planets.find((p) => p.planet === name);
  const merc = findP('Mercury');
  const jup = findP('Jupiter');
  const ven = findP('Venus');
  const sat = findP('Saturn');
  const sun = findP('Sun');
  const moon = findP('Moon');
  const rahu = findP('Rahu');
  const ketu = findP('Ketu');
  const kuja = chart.doshas.find((d) => /kuja|mangal|செவ்வாய்/i.test(d.name));

  return [
    {
      title: '1. கல்வி மற்றும் உயர்கல்வி',
      body: `புதன் ${merc?.houseNumber || 1}-ஆம் பாவகத்திலும் (${merc?.signTamil || ''}, ${TAMIL_DIGNITY_FULL[merc?.dignity || ''] || 'சமம்'}), குரு ${jup?.houseNumber || 1}-ஆம் பாவகத்திலும் அமைந்துள்ளனர். கணிதம், தொழில்நுட்பம், நிர்வாகம் மற்றும் பாரம்பரிய கலைகளில் ஆர்வமும் தேர்ச்சியும் பெறும் அமைப்பு உள்ளது.`,
    },
    {
      title: '2. தொழில் மற்றும் உத்தியோகம்',
      body: `சூரியன் ${sun?.houseNumber || 1}-ஆம் பாவகத்திலும், சனி ${sat?.houseNumber || 1}-ஆம் பாவகத்திலும் (${TAMIL_DIGNITY_FULL[sat?.dignity || ''] || 'சமம்'}) உள்ளனர். 10-ஆம் பாவக அமைப்பின்படி ஒழுங்கு, பொறுப்புணர்வு மற்றும் நீடித்த உழைப்பின் மூலம் பதவி உயர்வும் தொழில் நிலைத்தன்மையும் கிடைக்கும்.`,
    },
    {
      title: '3. வணிகம் மற்றும் பொருளாதார நிலை',
      body: `தன காரகனான குரு (${jup?.signTamil || ''}) மற்றும் சுக்கிரன் (${ven?.signTamil || ''}) ஆகியோரின் பலத்திற்கேற்ப சேமிப்பு, முதலீடு மற்றும் வணிக வளர்ச்சி படிப்படியாக உயரும். அவசர முதலீடுகளைத் தவிர்த்து திட்டமிட்ட நிதி மேலாண்மை மேற்கொள்வது நன்மை தரும்.`,
    },
    {
      title: '4. குடும்பம் மற்றும் உறவுகள்',
      body: `மனோகாரகன் சந்திரன் ${moon?.houseNumber || 1}-ஆம் பாவகத்தில் (${moon?.signTamil || ''}) அமைந்துள்ளதால் குடும்பப் பாசமும் அன்பும் மிகுந்திருக்கும். பெற்றோர் மற்றும் சகோதரர்களுடன் நல்லிணக்கமும் ஒத்துழைப்பும் நிலைக்கும்.`,
    },
    {
      title: '5. திருமணம் மற்றும் தம்பதியர் ஒற்றுமை',
      body: `களத்திர காரகன் சுக்கிரன் ${ven?.houseNumber || 7}-ஆம் பாவகத்தில் (${TAMIL_DIGNITY_FULL[ven?.dignity || ''] || 'சமம்'}) உள்ளார். ${kuja?.present ? `ஜாதகத்தில் செவ்வாய் தோஷ ஆய்வு (${kuja.severity}) கவனம் செலுத்தப்பட வேண்டியதாக உள்ளதால்` : 'செவ்வாய் தோஷத் தடை இல்லாததால்'} தச பொருத்தம் பார்த்துத் திருமணம் செய்வது மகிழ்ச்சியான இல்லறத்தைத் தரும்.`,
    },
    {
      title: '6. பயணம் மற்றும் வெளிநாட்டு வாய்ப்புகள்',
      body: `ராகு ${rahu?.houseNumber || 9}-ஆம் பாவகத்திலும் (${rahu?.signTamil || ''}) சந்திரன் ${moon?.signTamil || ''} இராசியிலும் உள்ளதால் கல்வி, பணி அல்லது ஆன்மீக நோக்கிலான வெளியூர் மற்றும் வெளிநாட்டுப் பயண வாய்ப்புகள் தக்க தசா புத்தியில் உருவாகும்.`,
    },
    {
      title: '7. ஆன்மீகம் மற்றும் தர்ம சிந்தனை',
      body: `ஞானகாரகன் கேது ${ketu?.houseNumber || 12}-ஆம் பாவகத்தில் (${ketu?.signTamil || ''}) மற்றும் குரு ${jup?.houseNumber || 5}-ஆம் பாவகத்தில் அமைந்துள்ளதால் தியானம், ஆலய வழிபாடு, தர்ம சிந்தனை மற்றும் மன அமைதி வாழ்வில் வளர்ச்சி அடையும்.`,
    },
  ];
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
