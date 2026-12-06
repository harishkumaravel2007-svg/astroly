const GEMINI_VISION_MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-latest'];

export interface ExtractedBirthDetails {
  name?: string;
  birthDate?: string; // YYYY-MM-DD
  birthTime?: string; // HH:MM (24h)
  birthPlace?: string;
  gender?: 'Male' | 'Female' | 'Other' | '';
  notes?: string;
}

export interface HoroscopeExtractionResult {
  rawText: string;
  parsed: ExtractedBirthDetails;
  uncertainFields: string[];
  needsReview: true;
  providerUsed: 'GEMINI' | 'LOCAL_PARSER';
  warning?: string;
}

const TAMIL_CITY_ALIASES: Array<{ patterns: RegExp; canonical: string }> = [
  { patterns: /சென்னை|chennai|madras/i, canonical: 'Chennai, India' },
  { patterns: /மதுரை|madurai/i, canonical: 'Madurai, India' },
  { patterns: /கோயம்புத்தூர்|கோவை|coimbatore|kovai/i, canonical: 'Coimbatore, India' },
  { patterns: /திருச்சி|திருச்சிராப்பள்ளி|trichy|tiruchirappalli/i, canonical: 'Tiruchirappalli, India' },
  { patterns: /சேலம்|salem/i, canonical: 'Salem, India' },
  { patterns: /திருநெல்வேலி|நெல்லை|tirunelveli/i, canonical: 'Tirunelveli, India' },
  { patterns: /தஞ்சாவூர்|தஞ்சை|thanjavur/i, canonical: 'Thanjavur, India' },
  { patterns: /ஈரோடு|erode/i, canonical: 'Erode, India' },
  { patterns: /வேலூர்|vellore/i, canonical: 'Vellore, India' },
  { patterns: /கன்னியாகுமரி|நாகர்கோவில்|kanyakumari|nagercoil/i, canonical: 'Kanyakumari, India' },
  { patterns: /காஞ்சிபுரம்|kanchipuram/i, canonical: 'Kanchipuram, India' },
  { patterns: /புதுச்சேரி|பாண்டிச்சேரி|puducherry|pondicherry/i, canonical: 'Puducherry, India' },
  { patterns: /பெங்களூரு|பெங்களூர்|bengaluru|bangalore/i, canonical: 'Bengaluru, India' },
  { patterns: /மும்பை|mumbai/i, canonical: 'Mumbai, India' },
  { patterns: /யாழ்ப்பாணம்|jaffna/i, canonical: 'Jaffna, Sri Lanka' },
];

const MONTH_NAME_MAP: Record<string, string> = {
  jan: '01', january: '01', ஜனவரி: '01',
  feb: '02', february: '02', பிப்ரவரி: '02',
  mar: '03', march: '03', மார்ச்: '03',
  apr: '04', april: '04', ஏப்ரல்: '04',
  may: '05', மே: '05',
  jun: '06', june: '06', ஜூன்: '06',
  jul: '07', july: '07', ஜூலை: '07',
  aug: '08', august: '08', ஆகஸ்ட்: '08',
  sep: '09', sept: '09', september: '09', செப்டம்பர்: '09',
  oct: '10', october: '10', அக்டோபர்: '10',
  nov: '11', november: '11', நவம்பர்: '11',
  dec: '12', december: '12', டிசம்பர்: '12',
};

export function parseBirthDetailsFromText(rawText: string): {
  parsed: ExtractedBirthDetails;
  uncertainFields: string[];
} {
  const text = (rawText || '').trim();
  const parsed: ExtractedBirthDetails = {};

  // 1. Name
  const nameMatch = text.match(/(?:பெயர்|name)\s*[:\-–]?\s*([^\n,;•|]{2,50})/i);
  if (nameMatch?.[1]) {
    parsed.name = nameMatch[1].replace(/(?:பிறந்த|date|dob|time|ஊர்|இடம்).*$/i, '').trim();
  }

  // 2. Date (YYYY-MM-DD or DD-MM-YYYY or DD/MM/YYYY or DD Month YYYY)
  const isoDate = text.match(/\b(19\d{2}|20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  const dmyDate = text.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](19\d{2}|20\d{2})\b/);
  const namedDate = text.match(/\b(0?[1-9]|[12]\d|3[01])\s+([\u0B80-\u0BFFa-zA-Z]+)\s+(19\d{2}|20\d{2})\b/);

  if (isoDate) {
    parsed.birthDate = `${isoDate[1]}-${isoDate[2].padStart(2, '0')}-${isoDate[3].padStart(2, '0')}`;
  } else if (dmyDate) {
    parsed.birthDate = `${dmyDate[3]}-${dmyDate[2].padStart(2, '0')}-${dmyDate[1].padStart(2, '0')}`;
  } else if (namedDate) {
    const mm = MONTH_NAME_MAP[namedDate[2].toLowerCase()] || MONTH_NAME_MAP[namedDate[2]];
    if (mm) {
      parsed.birthDate = `${namedDate[3]}-${mm}-${namedDate[1].padStart(2, '0')}`;
    }
  }

  // 3. Time (supports AM/PM and Tamil காலை/மதியம்/மாலை/இரவு)
  const timeMatch = text.match(/(?:(காலை|மதியம்|பிற்பகல்|மாலை|இரவு)\s*)?(\d{1,2})\s*(?::|மணி|\.)\s*(\d{1,2})?(?:\s*நிமிடம்)?\s*(AM|PM|am|pm)?/);
  if (timeMatch) {
    let hr = Number(timeMatch[2]);
    const min = Number(timeMatch[3] || '0');
    const taPeriod = timeMatch[1] || '';
    const enPeriod = (timeMatch[4] || '').toUpperCase();
    if (hr >= 0 && hr <= 23 && min >= 0 && min <= 59) {
      if ((enPeriod === 'PM' || /மதியம்|பிற்பகல்|மாலை|இரவு/.test(taPeriod)) && hr < 12) {
        if (!(/மதியம்/.test(taPeriod) && hr === 12)) hr += 12;
      } else if ((enPeriod === 'AM' || /காலை/.test(taPeriod)) && hr === 12) {
        hr = 0;
      }
      parsed.birthTime = `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    }
  }

  // 4. Birth Place
  for (const city of TAMIL_CITY_ALIASES) {
    if (city.patterns.test(text)) {
      parsed.birthPlace = city.canonical;
      break;
    }
  }
  if (!parsed.birthPlace) {
    const placeMatch = text.match(/(?:பிறந்த\s*இடம்|பிறந்த\s*ஊர்|ஊர்|இடம்|place)\s*[:\-–]?\s*([^\n,;•|]{2,40})/i);
    if (placeMatch?.[1]) {
      parsed.birthPlace = placeMatch[1].trim();
    }
  }

  // 5. Gender (avoid ASCII \b around Tamil Unicode characters)
  if (/(?:^|[\s,:;-])(ஆண்|male|boy)(?=$|[\s,:;-])/i.test(text)) parsed.gender = 'Male';
  else if (/(?:^|[\s,:;-])(பெண்|female|girl)(?=$|[\s,:;-])/i.test(text)) parsed.gender = 'Female';

  const uncertainFields: string[] = [];
  if (!parsed.name) uncertainFields.push('name');
  if (!parsed.birthDate) uncertainFields.push('birthDate');
  if (!parsed.birthTime) uncertainFields.push('birthTime');
  if (!parsed.birthPlace) uncertainFields.push('birthPlace');

  return { parsed, uncertainFields };
}

async function callGeminiMultimodal(parts: Array<Record<string, unknown>>): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;

  const preferred = process.env.GEMINI_MODEL?.trim();
  const candidates = preferred
    ? [preferred, ...GEMINI_VISION_MODELS.filter((m) => m !== preferred)]
    : GEMINI_VISION_MODELS;

  for (const model of candidates) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts }] }),
          signal: AbortSignal.timeout(20_000),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return String(text);
      }
      if (resp.status !== 404 && resp.status !== 503) break;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function parseGeminiJsonPayload(aiText: string): {
  rawText?: string;
  parsed?: ExtractedBirthDetails;
  uncertainFields?: string[];
} | null {
  const cleaned = aiText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

export async function extractBirthDetailsFromDocument(params: {
  mimeType: string;
  contentBase64: string;
}): Promise<HoroscopeExtractionResult> {
  const prompt = `You are a Tamil + English astrology document OCR extractor.
Extract birth details from this scanned horoscope paper or birth note image/PDF.
Return ONLY valid JSON with this exact shape:
{
  "rawText": "full transcribed text in Tamil/English",
  "parsed": {
    "name": "person name or empty string",
    "birthDate": "YYYY-MM-DD or empty string",
    "birthTime": "HH:MM in 24-hour format or empty string",
    "birthPlace": "city/town name or empty string",
    "gender": "Male or Female or empty string",
    "notes": "any extra horoscope notes (star, rasi, lagnam) in Tamil"
  },
  "uncertainFields": ["list any field names from name, birthDate, birthTime, birthPlace that are unclear or missing"]
}
Never guess unclear dates, times, or places; put them in uncertainFields and leave them empty.`;

  const aiReply = await callGeminiMultimodal([
    { text: prompt },
    { inlineData: { mimeType: params.mimeType, data: params.contentBase64 } },
  ]);

  if (aiReply) {
    const json = parseGeminiJsonPayload(aiReply);
    if (json?.parsed) {
      const fallback = parseBirthDetailsFromText(json.rawText || '');
      const parsed: ExtractedBirthDetails = {
        name: json.parsed.name || fallback.parsed.name || '',
        birthDate: json.parsed.birthDate || fallback.parsed.birthDate || '',
        birthTime: json.parsed.birthTime || fallback.parsed.birthTime || '',
        birthPlace: json.parsed.birthPlace || fallback.parsed.birthPlace || '',
        gender: json.parsed.gender || fallback.parsed.gender || '',
        notes: json.parsed.notes || '',
      };
      const uncertainFields = Array.isArray(json.uncertainFields)
        ? json.uncertainFields
        : fallback.uncertainFields;
      return {
        rawText: json.rawText || '',
        parsed,
        uncertainFields,
        needsReview: true,
        providerUsed: 'GEMINI',
      };
    }
  }

  return {
    rawText: '',
    parsed: {},
    uncertainFields: ['name', 'birthDate', 'birthTime', 'birthPlace'],
    needsReview: true,
    providerUsed: 'LOCAL_PARSER',
    warning: 'தானியங்கி OCR சேவை கிடைக்கவில்லை; படத்தைப் பார்த்து விவரங்களை கைமுறையாகச் சரிபார்க்கவும்.',
  };
}

export async function transcribeAndParseTamilVoice(params: {
  mimeType?: string;
  audioBase64?: string;
  transcriptText?: string;
}): Promise<HoroscopeExtractionResult> {
  if (params.audioBase64 && params.mimeType) {
    const prompt = `You are a Tamil speech-to-text and astrology birth-detail extractor.
Transcribe the Tamil/English spoken audio accurately, handling Tamil names, dates, times (காலை/மதியம்/மாலை/இரவு), and Tamil town names.
Return ONLY valid JSON:
{
  "rawText": "exact Tamil transcription",
  "parsed": {
    "name": "person name or empty string",
    "birthDate": "YYYY-MM-DD or empty string",
    "birthTime": "HH:MM in 24-hour format or empty string",
    "birthPlace": "city/town name or empty string",
    "gender": "Male or Female or empty string",
    "notes": "any extra spoken notes in Tamil"
  },
  "uncertainFields": ["list any field names from name, birthDate, birthTime, birthPlace that are unclear or missing"]
}
Never guess unclear dates, times, or places.`;

    const aiReply = await callGeminiMultimodal([
      { text: prompt },
      { inlineData: { mimeType: params.mimeType, data: params.audioBase64 } },
    ]);

    if (aiReply) {
      const json = parseGeminiJsonPayload(aiReply);
      if (json) {
        const rawText = json.rawText || params.transcriptText || '';
        const fallback = parseBirthDetailsFromText(rawText);
        const parsed: ExtractedBirthDetails = {
          name: json.parsed?.name || fallback.parsed.name || '',
          birthDate: json.parsed?.birthDate || fallback.parsed.birthDate || '',
          birthTime: json.parsed?.birthTime || fallback.parsed.birthTime || '',
          birthPlace: json.parsed?.birthPlace || fallback.parsed.birthPlace || '',
          gender: json.parsed?.gender || fallback.parsed.gender || '',
          notes: json.parsed?.notes || '',
        };
        const uncertainFields = Array.isArray(json.uncertainFields)
          ? json.uncertainFields
          : fallback.uncertainFields;
        return {
          rawText,
          parsed,
          uncertainFields,
          needsReview: true,
          providerUsed: 'GEMINI',
        };
      }
    }
  }

  const rawText = (params.transcriptText || '').trim();
  const { parsed, uncertainFields } = parseBirthDetailsFromText(rawText);
  return {
    rawText,
    parsed,
    uncertainFields,
    needsReview: true,
    providerUsed: 'LOCAL_PARSER',
  };
}
