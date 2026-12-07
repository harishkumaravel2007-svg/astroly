import { PRESET_LOCATIONS } from '../engines/constants.js';

export interface LocationPreset {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface ResolvedLocation extends LocationPreset {
  resolved: boolean;
  source: 'preset' | 'tamil_gazetteer' | 'nominatim' | 'fallback';
}

const EXPANDED_LOCATIONS: Array<LocationPreset & { aliases: string[] }> = [
  { name: 'Theni, India', latitude: 10.0104, longitude: 77.4768, timezone: 'Asia/Kolkata', aliases: ['தேனி', 'குப்பிநாயக்கன்பட்டி', 'போடி', 'கம்பம்', 'பெரியகுளம்', 'ஆண்டிபட்டி'] },
  { name: 'Dindigul, India', latitude: 10.3624, longitude: 77.9695, timezone: 'Asia/Kolkata', aliases: ['திண்டுக்கல்', 'பழனி', 'ஒட்டன்சத்திரம்', 'கொடைக்கானல்'] },
  { name: 'Virudhunagar, India', latitude: 9.568, longitude: 77.9624, timezone: 'Asia/Kolkata', aliases: ['விருதுநகர்', 'சிவகாசி', 'ராஜபாளையம்', 'ஸ்ரீவில்லிபுத்தூர்', 'அருப்புக்கோட்டை'] },
  { name: 'Karur, India', latitude: 10.9601, longitude: 78.0766, timezone: 'Asia/Kolkata', aliases: ['கரூர்', 'குளித்தலை', 'ஆரைச்சாமிபுரம்'] },
  { name: 'Namakkal, India', latitude: 11.2189, longitude: 78.1677, timezone: 'Asia/Kolkata', aliases: ['நாமக்கல்', 'ராசிபுரம்', 'திருச்செங்கோடு'] },
  { name: 'Tiruppur, India', latitude: 11.1085, longitude: 77.3411, timezone: 'Asia/Kolkata', aliases: ['திருப்பூர்', 'பல்லடம்', 'அவிநாசி', 'தாராபுரம்', 'உடுமலைப்பேட்டை'] },
  { name: 'Pollachi, India', latitude: 10.6609, longitude: 77.0048, timezone: 'Asia/Kolkata', aliases: ['பொள்ளாச்சி', 'வால்பாறை'] },
  { name: 'Ooty, India', latitude: 11.4102, longitude: 76.695, timezone: 'Asia/Kolkata', aliases: ['உதகமண்டலம்', 'ஊட்டி', 'நீலகிரி', 'குன்னூர்'] },
  { name: 'Dharmapuri, India', latitude: 12.1211, longitude: 78.1582, timezone: 'Asia/Kolkata', aliases: ['தர்மபுரி', 'தருமபுரி', 'அரூர்'] },
  { name: 'Krishnagiri, India', latitude: 12.5186, longitude: 78.2137, timezone: 'Asia/Kolkata', aliases: ['கிருஷ்ணகிரி', 'ஓசூர்', 'hosur'] },
  { name: 'Tiruvannamalai, India', latitude: 12.2253, longitude: 79.0747, timezone: 'Asia/Kolkata', aliases: ['திருவண்ணாமலை', 'ஆரணி', 'செய்யாறு'] },
  { name: 'Villupuram, India', latitude: 11.9401, longitude: 79.4861, timezone: 'Asia/Kolkata', aliases: ['விழுப்புரம்', 'திண்டிவனம்', 'கள்ளக்குறிச்சி'] },
  { name: 'Cuddalore, India', latitude: 11.748, longitude: 79.7714, timezone: 'Asia/Kolkata', aliases: ['கடலூர்', 'சிதம்பரம்', 'நெய்வேலி', 'விருத்தாச்சலம்'] },
  { name: 'Nagapattinam, India', latitude: 10.7672, longitude: 79.8449, timezone: 'Asia/Kolkata', aliases: ['நாகப்பட்டினம்', 'மயிலாடுதுறை', 'வேதாரண்யம்', 'சீர்காழி'] },
  { name: 'Kumbakonam, India', latitude: 10.9602, longitude: 79.3845, timezone: 'Asia/Kolkata', aliases: ['கும்பகோணம்', 'திருவாரூர்', 'மன்னார்குடி'] },
  { name: 'Ramanathapuram, India', latitude: 9.3639, longitude: 78.8395, timezone: 'Asia/Kolkata', aliases: ['ராமநாதபுரம்', 'ராமேஸ்வரம்', 'பரமக்குடி'] },
  { name: 'Thoothukudi, India', latitude: 8.7642, longitude: 78.1348, timezone: 'Asia/Kolkata', aliases: ['தூத்துக்குடி', 'கோவில்பட்டி', 'திருச்செந்தூர்'] },
  { name: 'Sivaganga, India', latitude: 9.8433, longitude: 78.4809, timezone: 'Asia/Kolkata', aliases: ['சிவகங்கை', 'காரைக்குடி', 'தேவகோட்டை'] },
  { name: 'Pudukkottai, India', latitude: 10.3833, longitude: 78.8001, timezone: 'Asia/Kolkata', aliases: ['புதுக்கோட்டை', 'அறந்தாங்கி'] },
  { name: 'Ariyalur, India', latitude: 11.14, longitude: 79.0786, timezone: 'Asia/Kolkata', aliases: ['அரியலூர்', 'பெரம்பலூர்'] },
  { name: 'Nagercoil, India', latitude: 8.1833, longitude: 77.4119, timezone: 'Asia/Kolkata', aliases: ['நாகர்கோவில்', 'மார்த்தாண்டம்', 'குளச்சல்'] },
  { name: 'Tenkasi, India', latitude: 8.9598, longitude: 77.3152, timezone: 'Asia/Kolkata', aliases: ['தென்காசி', 'செங்கோட்டை', 'சங்கரன்கோவில்'] },
  { name: 'Chengalpattu, India', latitude: 12.6921, longitude: 79.976, timezone: 'Asia/Kolkata', aliases: ['செங்கல்பட்டு', 'தாம்பரம்', 'மகாபலிபுரம்'] },
  { name: 'Ranipet, India', latitude: 12.9229, longitude: 79.3333, timezone: 'Asia/Kolkata', aliases: ['ராணிப்பேட்டை', 'திருப்பத்தூர்', 'ஆம்பூர்', 'வாணியம்பாடி'] },
  { name: 'Hyderabad, India', latitude: 17.385, longitude: 78.4867, timezone: 'Asia/Kolkata', aliases: ['ஹைதராபாத்'] },
  { name: 'Kochi, India', latitude: 9.9312, longitude: 76.2673, timezone: 'Asia/Kolkata', aliases: ['கொச்சி', 'எர்ணாகுளம்'] },
  { name: 'Thiruvananthapuram, India', latitude: 8.5241, longitude: 76.9366, timezone: 'Asia/Kolkata', aliases: ['திருவனந்தபுரம்'] },
  { name: 'Dubai, UAE', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai', aliases: ['துபாய்'] },
];

const PRESET_TAMIL_ALIASES: Record<string, string[]> = {
  'Chennai, India': ['சென்னை', 'chennai', 'madras'],
  'Madurai, India': ['மதுரை', 'madurai'],
  'Coimbatore, India': ['கோயம்புத்தூர்', 'கோவை', 'coimbatore'],
  'Tiruchirappalli, India': ['திருச்சி', 'திருச்சிராப்பள்ளி', 'trichy'],
  'Thanjavur, India': ['தஞ்சாவூர்', 'தஞ்சை', 'thanjavur'],
  'Kanchipuram, India': ['காஞ்சிபுரம்', 'kanchipuram'],
  'Tirunelveli, India': ['திருநெல்வேலி', 'நெல்லை', 'tirunelveli'],
  'Salem, India': ['சேலம்', 'salem'],
  'Erode, India': ['ஈரோடு', 'erode'],
  'Vellore, India': ['வேலூர்', 'vellore'],
  'Kanyakumari, India': ['கன்னியாகுமரி', 'kanyakumari'],
  'Puducherry, India': ['புதுச்சேரி', 'பாண்டிச்சேரி', 'puducherry', 'pondicherry'],
  'Bengaluru, India': ['பெங்களூரு', 'பெங்களூர்', 'bengaluru', 'bangalore'],
  'Mumbai, India': ['மும்பை', 'mumbai'],
  'New Delhi, India': ['புது தில்லி', 'டெல்லி', 'delhi'],
  'Jaffna, Sri Lanka': ['யாழ்ப்பாணம்', 'jaffna'],
  'Singapore': ['சிங்கப்பூர்', 'singapore'],
  'Kuala Lumpur, Malaysia': ['கோலாலம்பூர்', 'kuala lumpur', 'malaysia'],
  'London, UK': ['லண்டன்', 'london'],
  'New York, USA': ['நியூயார்க்', 'new york'],
};

const geocodeCache = new Map<string, ResolvedLocation[]>();

export async function searchLocations(query: string): Promise<ResolvedLocation[]> {
  const q = (query || '').trim();
  if (!q) {
    return PRESET_LOCATIONS.map((l) => ({ ...l, resolved: true, source: 'preset' }));
  }

  const lower = q.toLowerCase();
  const matches: ResolvedLocation[] = [];

  for (const p of PRESET_LOCATIONS) {
    const aliases = PRESET_TAMIL_ALIASES[p.name] || [];
    if (p.name.toLowerCase().includes(lower) || aliases.some((a) => a.toLowerCase().includes(lower) || lower.includes(a.toLowerCase()))) {
      matches.push({ ...p, resolved: true, source: 'preset' });
    }
  }

  for (const ex of EXPANDED_LOCATIONS) {
    if (ex.name.toLowerCase().includes(lower) || ex.aliases.some((a: string) => a.toLowerCase().includes(lower) || lower.includes(a.toLowerCase()))) {
      matches.push({
        name: ex.name,
        latitude: ex.latitude,
        longitude: ex.longitude,
        timezone: ex.timezone,
        resolved: true,
        source: 'tamil_gazetteer',
      });
    }
  }

  if (matches.length > 0) return matches.slice(0, 10);

  if (geocodeCache.has(lower)) return geocodeCache.get(lower)!;

  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`,
      {
        headers: { 'User-Agent': 'VakyaAstroPro/1.0' },
        signal: AbortSignal.timeout(3500),
      }
    );
    if (resp.ok) {
      const data = (await resp.json()) as Array<{ display_name: string; lat: string; lon: string }>;
      const remote: ResolvedLocation[] = data.map((d) => ({
        name: d.display_name,
        latitude: Number(d.lat),
        longitude: Number(d.lon),
        timezone: 'Asia/Kolkata',
        resolved: true,
        source: 'nominatim',
      }));
      geocodeCache.set(lower, remote);
      return remote;
    }
  } catch {
    // Offline or timeout — manual entry still works
  }

  return [];
}

export async function resolveBirthPlaceCoordinates(birthPlace: string): Promise<ResolvedLocation> {
  const results = await searchLocations(birthPlace);
  if (results.length > 0) return results[0];
  return {
    name: birthPlace,
    latitude: 11.1271,
    longitude: 78.6569,
    timezone: 'Asia/Kolkata',
    resolved: false,
    source: 'fallback',
  };
}
