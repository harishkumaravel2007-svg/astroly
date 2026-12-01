import { JathagamResult } from '../engines/jathagamService.js';
import { calculatePanchangam } from '../engines/panchangamService.js';

export interface AiChatResponse {
  reply: string;
  languageDetected: 'ta' | 'en' | 'tanglish';
  calculatedFacts: string[];
  traditionalInterpretations: string[];
  caveat: string;
}

function detectLanguage(text: string): 'ta' | 'en' | 'tanglish' {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/\b(eppo|indha|jathagam|jathagathula|nadakkum|epdi|sollu|pannu|enna|irukku|kalyanam|velai|nalla|porutham|rahu|guru|sani)\b/i.test(text)) {
    return 'tanglish';
  }
  return 'en';
}

export async function generateAstroAiResponse(params: {
  message: string;
  language?: string;
  module?: string;
  chart?: JathagamResult | null;
}): Promise<AiChatResponse> {
  const { message, chart } = params;
  const detected = detectLanguage(message);
  const lower = message.toLowerCase();

  const today = new Date().toISOString().slice(0, 10);
  const todayPanchangam = calculatePanchangam({
    date: today,
    locationName: chart?.input.birthPlace ?? 'Chennai, India',
    latitude: chart?.input.latitude ?? 13.0827,
    longitude: chart?.input.longitude ?? 80.2707,
    timezone: chart?.input.timezone ?? 'Asia/Kolkata',
    method: chart?.calculationMethod ?? 'VAKYA',
  });

  const calculatedFacts: string[] = [];
  const traditionalInterpretations: string[] = [];

  if (chart) {
    const activeDasha =
      chart.dashas.find((d) => today >= d.startDate && today <= d.endDate) ?? chart.dashas[0];
    const activeBhukti =
      activeDasha.bhuktis.find((b) => today >= b.startDate && today <= b.endDate) ?? activeDasha.bhuktis[0];
    const house7 = chart.houses[6];
    const house10 = chart.houses[9];
    const venus = chart.planets.find((p) => p.planet === 'Venus')!;
    const jupiter = chart.planets.find((p) => p.planet === 'Jupiter')!;
    const saturn = chart.planets.find((p) => p.planet === 'Saturn')!;

    calculatedFacts.push(
      `Method: ${chart.calculationMethod} (${chart.ayanamsa} ${chart.ayanamsaDeg}°)`,
      `Lagna: ${chart.lagna.signName} | Janma Rasi: ${chart.moonSign.name} | Nakshatra: ${chart.panchangamAtBirth.nakshatra}`,
      `Current Dasha/Bhukti: ${activeDasha.planet} Mahadasha (${activeDasha.startDate}–${activeDasha.endDate}) / ${activeBhukti.planet} Bhukti (${activeBhukti.startDate}–${activeBhukti.endDate})`
    );

    if (/marriage|kalyanam|wedding|திருமணம்|spouse|7th/.test(lower)) {
      calculatedFacts.push(
        `7th House: ${house7.signName} (Lord ${house7.lord} in House ${house7.lordHouse})`,
        `Venus in House ${venus.houseNumber} (${venus.dignity}), Jupiter in House ${jupiter.houseNumber} (${jupiter.dignity})`
      );
      traditionalInterpretations.push(
        `Marriage timing is traditionally evaluated when Dasha/Bhukti lords connect with the 7th house (${house7.lord}), Venus, or Jupiter, alongside favorable Jupiter Gochara.`,
        `Current ${activeDasha.planet}–${activeBhukti.planet} period should be checked against Navamsa (D9) 7th house and 10 Porutham before finalizing dates.`
      );
    } else if (/career|job|velai|business|தொழில்|வேலை|10th/.test(lower)) {
      calculatedFacts.push(
        `10th House (Karma): ${house10.signName} (Lord ${house10.lord} in House ${house10.lordHouse})`,
        `Saturn in House ${saturn.houseNumber} (${saturn.dignity}), Jupiter in House ${jupiter.houseNumber}`
      );
      traditionalInterpretations.push(
        `Career progression follows the 10th lord (${house10.lord}) and Dasamsa (D10) strength during ${activeDasha.planet} Mahadasha.`
      );
    } else {
      traditionalInterpretations.push(
        `Under ${activeDasha.planet} Mahadasha and ${activeBhukti.planet} Bhukti, themes of House ${
          chart.planets.find((p) => p.planet === activeDasha.planet)?.houseNumber ?? 1
        } are emphasized.`,
        `Today's ${todayPanchangam.calculationMethod} Panchangam: ${todayPanchangam.tithi.name}, ${todayPanchangam.nakshatram.name}.`
      );
    }
  } else {
    calculatedFacts.push(
      `Today (${today}) ${todayPanchangam.calculationMethod} Panchangam: ${todayPanchangam.tamilYear.en} • ${todayPanchangam.tamilMonth.en} ${todayPanchangam.tamilDay}`,
      `Tithi: ${todayPanchangam.tithi.name} | Nakshatram: ${todayPanchangam.nakshatram.name} (${todayPanchangam.nakshatram.tamilName})`,
      `Rahu Kalam: ${todayPanchangam.rahuKalam} | Abhijit: ${todayPanchangam.abhijitMuhurtham}`
    );
    traditionalInterpretations.push(
      'Select or generate a customer Jathagam to receive chart-specific Dasha, Bhukti, and house-lord analysis.'
    );
  }

  // Optional Gemini API enhancement if GEMINI_API_KEY is configured
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt = `You are VAKYA ASTRO AI Assistant. Reply in ${
        detected === 'ta' ? 'Tamil' : detected === 'tanglish' ? 'clear Tanglish + English' : 'English'
      }.
STRICT RULES:
1. Clearly separate CALCULATED FACTS from TRADITIONAL INTERPRETATIONS.
2. Never invent chart values or claim 100% prediction accuracy.
3. Use ONLY these verified calculated facts:\n${calculatedFacts.join('\n')}\n
Traditional context:\n${traditionalInterpretations.join('\n')}\n
User question: ${message}`;

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as any;
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return {
            reply: text,
            languageDetected: detected,
            calculatedFacts,
            traditionalInterpretations,
            caveat: 'Astrological interpretations are traditional guidance, not guaranteed outcomes.',
          };
        }
      }
    } catch {
      // Fall back to deterministic structured response below
    }
  }

  const intro =
    detected === 'ta'
      ? 'வணக்கம்! உங்கள் ஜாதகக் கணக்கீடுகளின் அடிப்படையில்:'
      : detected === 'tanglish'
      ? 'Vanakkam! Ungal jathaga kanakkugal (Calculated Facts) & Traditional Interpretation:'
      : 'Based on your verified astrological calculations:';

  const reply = [
    intro,
    '',
    '**Calculated Facts:**',
    ...calculatedFacts.map((f) => `• ${f}`),
    '',
    '**Traditional Interpretation:**',
    ...traditionalInterpretations.map((t) => `• ${t}`),
  ].join('\n');

  return {
    reply,
    languageDetected: detected,
    calculatedFacts,
    traditionalInterpretations,
    caveat: 'Traditional Jyotisha guidance only — not a guaranteed 100% prediction.',
  };
}
