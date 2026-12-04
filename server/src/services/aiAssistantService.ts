import { JathagamResult } from '../engines/jathagamService.js';
import { calculatePanchangam } from '../engines/panchangamService.js';
import { getIntegrationsState, updateProviderState } from './integrationConfigService.js';

export type AiLanguageMode = 'ta' | 'en' | 'tanglish';
export type AiProviderUsed = 'GEMINI' | 'OPENAI_FALLBACK' | 'LOCAL_DETERMINISTIC';

export interface AiChatResponse {
  reply: string;
  languageDetected: AiLanguageMode;
  providerUsed: AiProviderUsed;
  isLiveAi: boolean;
  modelUsed?: string;
  fallbackReason?: string | null;
  calculatedFacts: string[];
  traditionalInterpretations: string[];
  caveat: string;
}

function resolveLanguage(explicitLang: string | undefined, text: string): AiLanguageMode {
  if (explicitLang === 'ta' || explicitLang === 'en' || explicitLang === 'tanglish') {
    return explicitLang;
  }
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/\b(eppo|indha|jathagam|jathagathula|nadakkum|epdi|sollu|pannu|enna|irukku|kalyanam|velai|nalla|porutham|rahu|guru|sani)\b/i.test(text)) {
    return 'tanglish';
  }
  return 'en';
}

function stripTamilParen(s: string) {
  return s.replace(/\s*\([\u0B80-\u0BFF][^)]*\)/g, '').trim();
}

function buildSystemPrompt(
  lang: AiLanguageMode,
  facts: string[],
  interps: string[],
  userMsg: string,
  hasChart: boolean,
  traditionLabel: string
): string {
  const langRule =
    lang === 'ta'
      ? 'Respond ONLY in pure Tamil script (தமிழ்). Do NOT mix English words.'
      : lang === 'tanglish'
      ? 'Respond ONLY in Tanglish (Tamil words written strictly in Roman/English letters, e.g., "Ungal Jathaga Vivaram"). Do NOT use Tamil script and do NOT write formal English sentences.'
      : 'Respond ONLY in pure English. Do NOT mix Tamil script or Tamil words.';

  const missingDataRule = hasChart
    ? 'All planetary positions, houses, and Dasha/Bhukti values MUST come strictly from the CALCULATED FACTS below.'
    : 'WARNING: No customer Jathagam chart was supplied. State clearly that chart-specific planetary positions and Dasha/Bhukti data are missing, and answer only using today Panchangam facts below.';

  return `You are VAKYA ASTRO AI Assistant.
LANGUAGE RULE: ${langRule}
CALCULATION TRADITION: ${traditionLabel} (never silently substitute Drik or Prokerala values).
STRICT ACCURACY & GROUNDING RULES:
1. Clearly separate CALCULATED FACTS from TRADITIONAL INTERPRETATIONS in your answer.
2. Never invent planetary positions, signs, houses, degrees, or Dasha/Bhukti dates.
3. ${missingDataRule}
4. Never claim 100% prediction accuracy; frame predictions as traditional Jyotisha guidance.

CALCULATED FACTS:
${facts.map((f) => `- ${f}`).join('\n')}

TRADITIONAL INTERPRETATIONS:
${interps.map((i) => `- ${i}`).join('\n')}

User question: ${userMsg}`;
}

const DEFAULT_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-latest'];

async function callGemini(prompt: string): Promise<{ text: string; model: string }> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error('GEMINI_API_KEY is not configured.');

  const preferred = process.env.GEMINI_MODEL?.trim();
  const candidates = preferred
    ? [preferred, ...DEFAULT_GEMINI_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_GEMINI_MODELS;

  let lastError = 'Gemini API error';
  for (const model of candidates) {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(12_000),
      }
    );

    if (resp.ok) {
      const data = (await resp.json()) as any;
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error(`Gemini (${model}) returned an empty response.`);
      return { text: String(text), model };
    }

    const errText = await resp.text().catch(() => '');
    if (errText.includes('API_KEY_INVALID')) {
      throw new Error(`Gemini API error (HTTP ${resp.status}): Invalid API key`);
    }
    lastError = `Gemini API error (${model}, HTTP ${resp.status})`;
    // Only try next candidate on 404 (deprecated/unavailable model) or 503 (temporary spike)
    if (resp.status !== 404 && resp.status !== 503) {
      throw new Error(lastError);
    }
  }
  throw new Error(lastError);
}

const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

export class OpenAiProviderError extends Error {
  status: number;
  errorCode: string;
  retryable: boolean;

  constructor(message: string, status: number, errorCode: string, retryable: boolean) {
    super(message);
    this.name = 'OpenAiProviderError';
    this.status = status;
    this.errorCode = errorCode;
    this.retryable = retryable;
  }
}

function classifyOpenAiHttpError(status: number, body: any): OpenAiProviderError {
  const errType = typeof body?.error?.type === 'string' ? body.error.type : '';
  const errCode = typeof body?.error?.code === 'string' ? body.error.code : '';
  const rawMessage = typeof body?.error?.message === 'string' ? body.error.message : '';
  const normalizedCode = errCode || errType || `http_${status}`;

  if (status === 429) {
    if (
      errType === 'insufficient_quota' ||
      errCode === 'insufficient_quota' ||
      errCode === 'credit_balance_exhausted' ||
      /credit|quota/i.test(rawMessage)
    ) {
      return new OpenAiProviderError(
        `OpenAI quota exhausted (${normalizedCode}): Add billing credits or use Gemini.`,
        status,
        normalizedCode,
        false
      );
    }
    if (errCode === 'billing_hard_limit_reached' || errType === 'billing_hard_limit_reached') {
      return new OpenAiProviderError(
        `OpenAI billing hard limit reached (${normalizedCode}).`,
        status,
        normalizedCode,
        false
      );
    }
    return new OpenAiProviderError(
      `OpenAI rate limit exceeded (HTTP 429, ${normalizedCode}). Please retry shortly.`,
      status,
      normalizedCode,
      true
    );
  }

  if (status === 401 || errCode === 'invalid_api_key') {
    return new OpenAiProviderError(
      `OpenAI authentication failed (HTTP ${status}): Invalid or revoked API key.`,
      status,
      errCode || 'invalid_api_key',
      false
    );
  }

  if (status === 404 || errCode === 'model_not_found') {
    return new OpenAiProviderError(
      `OpenAI model unavailable (HTTP ${status}, ${normalizedCode}).`,
      status,
      normalizedCode,
      false
    );
  }

  const retryable = status === 408 || status >= 500;
  return new OpenAiProviderError(
    `OpenAI API error (HTTP ${status}${normalizedCode ? `, ${normalizedCode}` : ''})`,
    status,
    normalizedCode,
    retryable
  );
}

async function sleepMs(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function callOpenAi(prompt: string, maxRetries = 2): Promise<{ text: string; model: string }> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) throw new Error('OPENAI_API_KEY is not configured.');

  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (resp.ok) {
      const data = (await resp.json()) as any;
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error(`OpenAI (${model}) returned an empty response.`);
      return { text: String(text), model };
    }

    const errBody = await resp.json().catch(() => null);
    const classified = classifyOpenAiHttpError(resp.status, errBody);
    if (!classified.retryable || attempt >= maxRetries) {
      throw classified;
    }

    const retryAfterSec = Number(resp.headers.get('retry-after'));
    const backoffMs =
      Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(retryAfterSec * 1000, 3000)
        : 400 * 2 ** attempt;
    await sleepMs(backoffMs);
  }

  throw new Error('OpenAI request failed after retries.');
}

export async function testGeminiConnection() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    await updateProviderState('gemini', { status: 'NOT_CONFIGURED', lastError: 'GEMINI_API_KEY not set.' });
    return { connected: false, status: 'NOT_CONFIGURED', error: 'GEMINI_API_KEY is not configured.' };
  }
  try {
    const started = Date.now();
    const res = await callGemini('Reply with OK.');
    const testedAt = new Date().toISOString();
    await updateProviderState('gemini', { status: 'CONNECTED', lastSuccessfulTestAt: testedAt, lastError: null });
    return { connected: true, status: 'CONNECTED', model: res.model, latencyMs: Date.now() - started, testedAt };
  } catch (err: any) {
    const msg = err?.message || 'Gemini connection failed';
    await updateProviderState('gemini', { status: 'ERROR', lastError: msg });
    return { connected: false, status: 'ERROR', error: msg };
  }
}

let inFlightOpenAiTest: Promise<{
  connected: boolean;
  status: string;
  model?: string;
  latencyMs?: number;
  testedAt?: string;
  error?: string;
  errorCode?: string;
}> | null = null;

export async function testOpenAiConnection() {
  if (inFlightOpenAiTest) return inFlightOpenAiTest;

  inFlightOpenAiTest = (async () => {
    try {
      const key = process.env.OPENAI_API_KEY?.trim();
      if (!key) {
        await updateProviderState('openai', { status: 'NOT_CONFIGURED', lastError: 'OPENAI_API_KEY not set.' });
        return {
          connected: false,
          status: 'NOT_CONFIGURED',
          error: 'OPENAI_API_KEY is not configured.',
          errorCode: 'not_configured',
        };
      }
      const started = Date.now();
      const res = await callOpenAi('Reply with OK.');
      const testedAt = new Date().toISOString();
      await updateProviderState('openai', { status: 'CONNECTED', lastSuccessfulTestAt: testedAt, lastError: null });
      return {
        connected: true,
        status: 'CONNECTED',
        model: res.model,
        latencyMs: Date.now() - started,
        testedAt,
      };
    } catch (err: any) {
      const msg = err?.message || 'OpenAI connection failed';
      const errorCode = err instanceof OpenAiProviderError ? err.errorCode : 'openai_error';
      await updateProviderState('openai', { status: 'ERROR', lastError: msg });
      return { connected: false, status: 'ERROR', error: msg, errorCode };
    } finally {
      inFlightOpenAiTest = null;
    }
  })();

  return inFlightOpenAiTest;
}

export async function generateAstroAiResponse(params: {
  message: string;
  language?: string;
  module?: string;
  chart?: JathagamResult | null;
}): Promise<AiChatResponse> {
  const { message, chart } = params;
  const lang = resolveLanguage(params.language, message);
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
    const activeDasha = chart.dashas.find((d) => today >= d.startDate && today <= d.endDate) ?? chart.dashas[0];
    const activeBhukti = activeDasha.bhuktis.find((b) => today >= b.startDate && today <= b.endDate) ?? activeDasha.bhuktis[0];
    const house7 = chart.houses[6];
    const house10 = chart.houses[9];
    const venus = chart.planets.find((p) => p.planet === 'Venus')!;
    const jupiter = chart.planets.find((p) => p.planet === 'Jupiter')!;
    const saturn = chart.planets.find((p) => p.planet === 'Saturn')!;

    if (lang === 'ta') {
      calculatedFacts.push(
        `கணித முறை: ${chart.calculationMethod === 'VAKYA' ? 'வாக்கிய பஞ்சாங்கம்' : 'திருக்கணிதம்'} (${chart.ayanamsaDeg}°)`,
        `லக்னம்: ${chart.lagna.signTamil} | ராசி: ${chart.moonSign.tamilName} | நட்சத்திரம்: ${chart.panchangamAtBirth.nakshatra}`,
        `தற்போதைய தசா புக்தி: ${activeDasha.tamilName} மகா தசை (${activeDasha.startDate} – ${activeDasha.endDate}) / ${activeBhukti.planet} புக்தி`
      );
      if (/marriage|kalyanam|wedding|திருமணம்|7th/.test(lower)) {
        calculatedFacts.push(
          `ஏழாம் பாவம்: ${house7.signTamil} (அதிபதி ${house7.lord} பாவம் ${house7.lordHouse}-ல்)`,
          `சுக்கிரன் பாவம் ${venus.houseNumber}-ல், குரு பாவம் ${jupiter.houseNumber}-ல்`
        );
        traditionalInterpretations.push(
          `ஏழாம் பாவாதிபதி, சுக்கிரன் மற்றும் குரு ஆகியோருடன் தொடர்பு கொள்ளும் தசா புக்தி காலங்களில் திருமண யோகம் கைகூடும்.`,
          `நவாம்சம் மற்றும் பத்து பொருத்தங்களை சரிபார்த்து முடிவு செய்வது சிறந்தது.`
        );
      } else if (/career|job|velai|business|தொழில்|வேலை|10th/.test(lower)) {
        calculatedFacts.push(
          `பத்தாம் பாவம்: ${house10.signTamil} (அதிபதி ${house10.lord} பாவம் ${house10.lordHouse}-ல்)`,
          `சனி பாவம் ${saturn.houseNumber}-ல், குரு பாவம் ${jupiter.houseNumber}-ல்`
        );
        traditionalInterpretations.push(
          `தற்போதைய ${activeDasha.tamilName} மகா தசை காலத்தில் பத்தாம் பாவாதிபதி மற்றும் தசாம்ச பலத்தின் அடிப்படையில் தொழில் வளர்ச்சி அமையும்.`
        );
      } else {
        traditionalInterpretations.push(
          `${activeDasha.tamilName} தசை மற்றும் ${activeBhukti.planet} புக்தி காலத்தில் தொடர்புடைய பாவ பலன்கள் செயல்படும்.`,
          `இன்றைய பஞ்சாங்கம்: ${todayPanchangam.tithi.name}, ${todayPanchangam.nakshatram.tamilName}.`
        );
      }
    } else if (lang === 'tanglish') {
      calculatedFacts.push(
        `Kanitha Murai: ${chart.calculationMethod} (${chart.ayanamsaDeg}°)`,
        `Lagnam: ${chart.lagna.signName} | Rasi: ${chart.moonSign.name} | Nakshatram: ${chart.panchangamAtBirth.nakshatra}`,
        `Ippodhaiya Dasha Bhukti: ${activeDasha.planet} Maha Dasha (${activeDasha.startDate} – ${activeDasha.endDate}) / ${activeBhukti.planet} Bhukti`
      );
      if (/marriage|kalyanam|wedding|திருமணம்|7th/.test(lower)) {
        calculatedFacts.push(
          `7-aam Bhavam: ${house7.signName} (Adhipathi ${house7.lord} Bhavam ${house7.lordHouse}-il)`,
          `Sukkiran Bhavam ${venus.houseNumber}-il, Guru Bhavam ${jupiter.houseNumber}-il`
        );
        traditionalInterpretations.push(
          `7-aam bhavadhipathi, Sukkiran matrum Guru udaiya Dasha Bhukti kaalangalil thirumana yogam nadakkum vaippu ulladhu.`,
          `Navamsam (D9) matrum 10 Porutham saripaarththu mudivu seivathu nalladhu.`
        );
      } else if (/career|job|velai|business|தொழில்|வேலை|10th/.test(lower)) {
        calculatedFacts.push(
          `10-aam Bhavam: ${house10.signName} (Adhipathi ${house10.lord} Bhavam ${house10.lordHouse}-il)`,
          `Sani Bhavam ${saturn.houseNumber}-il, Guru Bhavam ${jupiter.houseNumber}-il`
        );
        traditionalInterpretations.push(
          `${activeDasha.planet} Maha Dasha kaalathil 10-aam bhavadhipathi matrum Dasamsam (D10) balam adippadaiyil velai matrum thozhil valarchi irukkum.`
        );
      } else {
        traditionalInterpretations.push(
          `${activeDasha.planet} Dasha matrum ${activeBhukti.planet} Bhukti kaalathil thodarbudaiya bhava palangal nadakkum.`,
          `Indraya Panchangam: ${todayPanchangam.tithi.name}, ${todayPanchangam.nakshatram.name}.`
        );
      }
    } else {
      calculatedFacts.push(
        `Method: ${chart.calculationMethod} (${chart.ayanamsa} ${chart.ayanamsaDeg}°)`,
        `Lagna: ${chart.lagna.signName} | Moon Sign: ${chart.moonSign.name} | Nakshatra: ${chart.panchangamAtBirth.nakshatra}`,
        `Current Dasha/Bhukti: ${activeDasha.planet} Mahadasha (${activeDasha.startDate} to ${activeDasha.endDate}) / ${activeBhukti.planet} Bhukti (${activeBhukti.startDate} to ${activeBhukti.endDate})`
      );
      if (/marriage|kalyanam|wedding|திருமணம்|spouse|7th/.test(lower)) {
        calculatedFacts.push(
          `7th House: ${house7.signName} (Lord ${house7.lord} in House ${house7.lordHouse})`,
          `Venus in House ${venus.houseNumber} (${venus.dignity}), Jupiter in House ${jupiter.houseNumber} (${jupiter.dignity})`
        );
        traditionalInterpretations.push(
          `Marriage timing is traditionally evaluated when Dasha/Bhukti lords connect with the 7th house (${house7.lord}), Venus, or Jupiter, alongside favorable Jupiter transit.`,
          `Review Navamsa (D9) 7th house and 10 Porutham before finalizing dates.`
        );
      } else if (/career|job|velai|business|தொழில்|வேலை|10th/.test(lower)) {
        calculatedFacts.push(
          `10th House: ${house10.signName} (Lord ${house10.lord} in House ${house10.lordHouse})`,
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
    }
  } else {
    if (lang === 'ta') {
      calculatedFacts.push(
        `இன்றைய (${today}) பஞ்சாங்கம்: ${todayPanchangam.tamilYear.ta} • ${todayPanchangam.tamilMonth.ta} ${todayPanchangam.tamilDay}`,
        `திதி: ${todayPanchangam.tithi.name} | நட்சத்திரம்: ${todayPanchangam.nakshatram.tamilName}`,
        `ராகு காலம்: ${todayPanchangam.rahuKalam} | அபிஜித்: ${todayPanchangam.abhijitMuhurtham}`
      );
      traditionalInterpretations.push('ஜாதக ரீதியான பலன்களுக்கு முதலில் ஒரு வாடிக்கையாளர் ஜாதகத்தைக் கணிக்கவும்.');
    } else if (lang === 'tanglish') {
      calculatedFacts.push(
        `Indraya (${today}) Panchangam: ${todayPanchangam.tamilYear.en} • ${todayPanchangam.tamilMonth.en} ${todayPanchangam.tamilDay}`,
        `Thithi: ${todayPanchangam.tithi.name} | Nakshatram: ${todayPanchangam.nakshatram.name}`,
        `Rahu Kaalam: ${todayPanchangam.rahuKalam} | Abhijit: ${todayPanchangam.abhijitMuhurtham}`
      );
      traditionalInterpretations.push('Jathaga vivarangalukku mudhalil oru vaadikkaiyalar jathagam kanikkavum.');
    } else {
      calculatedFacts.push(
        `Today (${today}) ${todayPanchangam.calculationMethod} Panchangam: ${todayPanchangam.tamilYear.en} • ${todayPanchangam.tamilMonth.en} ${todayPanchangam.tamilDay}`,
        `Tithi: ${todayPanchangam.tithi.name} | Nakshatram: ${todayPanchangam.nakshatram.name}`,
        `Rahu Kalam: ${todayPanchangam.rahuKalam} | Abhijit: ${todayPanchangam.abhijitMuhurtham}`
      );
      traditionalInterpretations.push('Select or generate a customer Jathagam to receive chart-specific Dasha, Bhukti, and house-lord analysis.');
    }
  }

  const cleanFacts = calculatedFacts.map((f) => (lang === 'ta' ? f : stripTamilParen(f)));
  const cleanInterp = traditionalInterpretations.map((t) => (lang === 'ta' ? t : stripTamilParen(t)));
  const traditionLabel =
    (chart?.calculationMethod ?? todayPanchangam.calculationMethod) === 'VAKYA'
      ? 'Native Vakya Panchangam'
      : 'Drik Ganita';

  if (chart && Array.isArray(chart.planets) && chart.planets.length > 0) {
    const planetSummary = chart.planets
      .map((p) => `${p.planet}: ${p.signName} H${p.houseNumber} (${p.dignity}${p.isRetrograde ? ', R' : ''})`)
      .join(' | ');
    cleanFacts.push(`Grahas: ${planetSummary}`);
  }

  const caveat =
    lang === 'ta'
      ? 'குறிப்பு: இது பாரம்பரிய ஜோதிட வழிகாட்டுதல் மட்டுமே; நூறு சதவீத உறுதியான கணிப்பு அல்ல.'
      : lang === 'tanglish'
      ? 'Kurippu: Idhu paarambariya jothida vazhikaattudhal mattume; 100% urudhiyaana kanippu alla.'
      : 'Note: Traditional Jyotisha guidance only — not a guaranteed 100% prediction.';

  const state = await getIntegrationsState();
  const prompt = buildSystemPrompt(lang, cleanFacts, cleanInterp, message, Boolean(chart), traditionLabel);
  let fallbackReason: string | null = null;

  // 1. Try Gemini first if configured & enabled
  if (state.gemini.configured && state.gemini.enabled) {
    try {
      const geminiRes = await callGemini(prompt);
      await updateProviderState('gemini', { status: 'CONNECTED', lastSuccessfulTestAt: new Date().toISOString(), lastError: null });
      return {
        reply: geminiRes.text,
        languageDetected: lang,
        providerUsed: 'GEMINI',
        isLiveAi: true,
        modelUsed: geminiRes.model,
        calculatedFacts: cleanFacts,
        traditionalInterpretations: cleanInterp,
        caveat,
      };
    } catch (err: any) {
      fallbackReason = err?.message || 'Gemini unavailable';
      await updateProviderState('gemini', { status: 'ERROR', lastError: fallbackReason });
    }
  } else {
    fallbackReason = state.gemini.configured ? 'Gemini disabled by Owner' : 'Gemini not configured';
  }

  // 2. Controlled OpenAI fallback ONLY when configured & enabled
  if (state.openai.configured && state.openai.enabled) {
    try {
      const openaiRes = await callOpenAi(prompt);
      await updateProviderState('openai', { status: 'CONNECTED', lastSuccessfulTestAt: new Date().toISOString(), lastError: null });
      return {
        reply: openaiRes.text,
        languageDetected: lang,
        providerUsed: 'OPENAI_FALLBACK',
        isLiveAi: true,
        modelUsed: openaiRes.model,
        fallbackReason,
        calculatedFacts: cleanFacts,
        traditionalInterpretations: cleanInterp,
        caveat,
      };
    } catch (err: any) {
      const oaErr = err?.message || 'OpenAI fallback failed';
      await updateProviderState('openai', { status: 'ERROR', lastError: oaErr });
      fallbackReason = `${fallbackReason}; OpenAI fallback failed: ${oaErr}`;
    }
  }

  // 3. Deterministic local astro-interpreter fallback (never crashes)
  const headerFacts =
    lang === 'ta' ? 'கணிக்கப்பட்ட உண்மைகள்:' : lang === 'tanglish' ? 'Kanikkappatta Unmaigal:' : 'Calculated Facts:';
  const headerInterp =
    lang === 'ta' ? 'பாரம்பரிய விளக்கம்:' : lang === 'tanglish' ? 'Paarambariya Vilakkam:' : 'Traditional Interpretation:';
  const intro =
    lang === 'ta'
      ? 'வணக்கம்! உங்கள் ஜாதகக் கணக்கீடுகளின் அடிப்படையில்:'
      : lang === 'tanglish'
      ? 'Vanakkam! Ungal jathaga kanakkugal adippadaiyil:'
      : 'Based on your verified astrological calculations:';

  const reply = [
    intro,
    '',
    `**${headerFacts}**`,
    ...cleanFacts.map((f) => `• ${f}`),
    '',
    `**${headerInterp}**`,
    ...cleanInterp.map((t) => `• ${t}`),
  ].join('\n');

  return {
    reply,
    languageDetected: lang,
    providerUsed: 'LOCAL_DETERMINISTIC',
    isLiveAi: false,
    fallbackReason,
    calculatedFacts: cleanFacts,
    traditionalInterpretations: cleanInterp,
    caveat,
  };
}
