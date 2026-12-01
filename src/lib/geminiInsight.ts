/**
 * Optional Gemini API Integration for Traditional Tamil Palan & Pariharam Notes.
 * Runs strictly server-side when process.env.GEMINI_API_KEY is configured.
 * Offline Arcot Vakya Panchangam calculations never depend on this module.
 */

import { GoogleGenAI } from "@google/genai";
import type { JathagamResult } from "./vakyaEngine";

export interface GeminiInsightResponse {
  available: boolean;
  palanTamil: string | null;
  pariharamTamil: string | null;
  error?: string;
}

export async function generateOptionalTamilInsight(
  jathagam: JathagamResult
): Promise<GeminiInsightResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      available: false,
      palanTamil: null,
      pariharamTamil: null,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const planetSummary = jathagam.planets
      .map((p) => `${p.tamilName}: ${p.rasiTamil} (${p.nakshatraTamil} ${p.padham})`)
      .join(", ");

    const prompt = `நீங்கள் ஒரு பாரம்பரிய ஆற்காடு வாக்கிய பஞ்சாங்க ஜோதிடர். கீழே உள்ள ஜாதக விவரங்களுக்கு பொதுவான பலன்கள் மற்றும் எளிய ஆன்மீக பரிகாரங்களைத் தமிழில் சுருக்கமாகவும் மரியாதையுடனும் வழங்கவும்.

பெயர்: ${jathagam.input.name}
தமிழ் ஆண்டு & மாதம்: ${jathagam.calendar.tamilYear.tamil} (${jathagam.calendar.tamilMonth.tamil} ${jathagam.calendar.tamilDay})
ஜென்ம லக்னம்: ${jathagam.janmaLagnam} | சந்திர லக்னம் (ராசி): ${jathagam.chandraLagnam}
நட்சத்திரம்: ${jathagam.nakshatram.nameTamil} (பாதம் ${jathagam.nakshatram.padham})
திதி: ${jathagam.thithi.nameTamil} | யோகம்: ${jathagam.namayogam.nameTamil}
திசை இருப்பு: ${jathagam.dasaBalance.formattedBanner}
கிரக நிலைகள்: ${planetSummary}

JSON வடிவத்தில் மட்டும் பதில் அளிக்கவும்:
{"palanTamil": "...", "pariharamTamil": "..."}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return {
        available: true,
        palanTamil: null,
        pariharamTamil: null,
        error: "Empty response from Gemini",
      };
    }

    const parsed = JSON.parse(rawText) as {
      palanTamil?: string;
      pariharamTamil?: string;
    };

    return {
      available: true,
      palanTamil: parsed.palanTamil ?? null,
      pariharamTamil: parsed.pariharamTamil ?? null,
    };
  } catch (err) {
    return {
      available: true,
      palanTamil: null,
      pariharamTamil: null,
      error: err instanceof Error ? err.message : "Gemini request failed",
    };
  }
}
