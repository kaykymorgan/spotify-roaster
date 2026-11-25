import { NextResponse, type NextRequest } from "next/server";
import { AiRateLimitError } from "@/lib/ai";
import { kvGet, kvSet } from "@/lib/kv";
import { getLastfmProfile, LastfmError, normalizeUsername } from "@/lib/lastfm";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { generateRoast, type Roast } from "@/lib/roast";

/** Per IP, only for roasts that actually call the AI (cache hits are free). */
const LIMIT = { limit: 5, windowSeconds: 10 * 60 };
/** A shared link shows the same roast, and doesn't spend AI quota, for this long. */
const CACHE_SECONDS = 6 * 60 * 60;

function error(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { user?: unknown } | null;

  try {
    const user = normalizeUsername(typeof body?.user === "string" ? body.user : "");
    const cacheKey = `roast:${user.toLowerCase()}`;

    const cached = await kvGet<Roast>(cacheKey);
    if (cached) return NextResponse.json(cached, { headers: { "X-Roast-Cache": "hit" } });

    const limited = await rateLimit(`roast:${clientIp(request.headers)}`, LIMIT);
    if (!limited.ok) {
      const minutes = Math.ceil(limited.retryAfterSeconds / 60);
      return error(
        `Calma, você já pediu muitos roasts. Tenta de novo em ${minutes} min.`,
        429,
        { "Retry-After": String(limited.retryAfterSeconds) },
      );
    }

    const roast = await generateRoast(await getLastfmProfile(user));
    await kvSet(cacheKey, roast, CACHE_SECONDS);
    return NextResponse.json(roast, { headers: { "X-Roast-Cache": "miss" } });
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
