import { NextResponse, type NextRequest } from "next/server";
import { AiRateLimitError } from "@/lib/ai";
import { getLastfmProfile, LastfmError } from "@/lib/lastfm";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { generateRoast } from "@/lib/roast";

const LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };

function error(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(`roast:${clientIp(request.headers)}`, LIMIT);
  if (!limited.ok) {
    const minutes = Math.ceil(limited.retryAfterSeconds / 60);
    return error(
      `Calma, você já pediu muitos roasts. Tenta de novo em ${minutes} min.`,
      429,
      { "Retry-After": String(limited.retryAfterSeconds) },
    );
  }

  const body = (await request.json().catch(() => null)) as { user?: unknown } | null;

  try {
    const profile = await getLastfmProfile(
      typeof body?.user === "string" ? body.user : "",
    );
    return NextResponse.json(await generateRoast(profile));
  } catch (err) {
    if (err instanceof LastfmError) return error(err.message, err.status);
    if (err instanceof AiRateLimitError) {
      return error(
        "Muita gente sendo roastada agora, tenta em 1 minuto.",
        429,
        { "Retry-After": "60" },
      );
    }
    console.error("[roast]", err);
    return error("A IA engasgou com tanto mau gosto. Tenta de novo.", 500);
  }
}
