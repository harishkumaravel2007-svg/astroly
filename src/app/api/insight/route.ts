import { NextResponse } from "next/server";
import { generateOptionalTamilInsight } from "@/lib/geminiInsight";
import type { JathagamResult } from "@/lib/vakyaEngine";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { jathagam?: JathagamResult };
    if (!body?.jathagam) {
      return NextResponse.json(
        { available: false, palanTamil: null, pariharamTamil: null, error: "Missing jathagam payload" },
        { status: 400 }
      );
    }
    const result = await generateOptionalTamilInsight(body.jathagam);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { available: false, palanTamil: null, pariharamTamil: null, error: "Invalid request" },
      { status: 400 }
    );
  }
}
