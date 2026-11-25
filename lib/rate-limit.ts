import "server-only";
import { kvIncr } from "./kv";

/**
 * Fixed-window rate limiter on the shared store (global across instances when
 * Upstash is configured). Fails open if the store is down.
 */
export async function rateLimit(
  key: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
): Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }> {
  const hit = await kvIncr(`ratelimit:${key}`, windowSeconds);
  if (!hit || hit.count <= limit) return { ok: true };
  return { ok: false, retryAfterSeconds: hit.ttlSeconds || windowSeconds };
}

/**
 * Client IP as reported by the platform proxy. Trustworthy on Vercel (it sets
 * these headers); behind no proxy, clients could spoof them.
 */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}
