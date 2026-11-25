import "server-only";

/**
 * Tiny key-value store shared by the roast cache and the rate limiter.
 *
 * With UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (or the KV_REST_API_*
 * names the Vercel integration creates) it uses Upstash Redis over REST, so
 * every server instance sees the same data. Without them it falls back to
 * process memory, which is fine locally but per instance in serverless.
 *
 * Store errors never break a request: reads miss and writes are skipped.
 */
interface Store {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
  /** Increments a counter whose window starts on the first hit. */
  incr(key: string, ttlSeconds: number): Promise<{ count: number; ttlSeconds: number }>;
}

class UpstashStore implements Store {
  constructor(
    private url: string,
    private token: string,
  ) {}

  private async send(path: string, body: unknown): Promise<unknown> {
    const res = await fetch(`${this.url}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    return res.json();
  }

  async get(key: string) {
    const { result } = (await this.send("", ["GET", key])) as { result: string | null };
    return result;
  }

  async set(key: string, value: string, ttlSeconds: number) {
    await this.send("", ["SET", key, value, "EX", ttlSeconds]);
  }

  async incr(key: string, ttlSeconds: number) {
    const [count, , ttl] = (await this.send("/pipeline", [
      ["INCR", key],
      ["EXPIRE", key, ttlSeconds, "NX"],
      ["TTL", key],
    ])) as { result: number }[];
    return { count: count.result, ttlSeconds: Math.max(ttl.result, 0) };
  }
}

class MemoryStore implements Store {
  private data = new Map<string, { value: string; expiresAt: number }>();

  private live(key: string) {
    const entry = this.data.get(key);
    if (entry && entry.expiresAt <= Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }

  async get(key: string) {
    return this.live(key)?.value ?? null;
  }

  async set(key: string, value: string, ttlSeconds: number) {
    if (this.data.size > 5000) {
      for (const k of this.data.keys()) this.live(k);
    }
    this.data.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  async incr(key: string, ttlSeconds: number) {
    const entry = this.live(key);
    const count = Number(entry?.value ?? 0) + 1;
    const expiresAt = entry?.expiresAt ?? Date.now() + ttlSeconds * 1000;
    this.data.set(key, { value: String(count), expiresAt });
    return { count, ttlSeconds: Math.ceil((expiresAt - Date.now()) / 1000) };
  }
}

function createStore(): Store {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) return new UpstashStore(url.replace(/\/$/, ""), token);
  if (process.env.NODE_ENV === "production") {
    console.warn("[kv] Upstash não configurado: cache e rate limit ficam só na memória desta instância");
  }
  return new MemoryStore();
}

const store = createStore();

export async function kvGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await store.get(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch (err) {
    console.error("[kv] get falhou:", (err as Error).message);
    return null;
  }
}

export async function kvSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    await store.set(key, JSON.stringify(value), ttlSeconds);
  } catch (err) {
    console.error("[kv] set falhou:", (err as Error).message);
  }
}

/** Returns null when the store is unavailable, so callers can fail open. */
export async function kvIncr(
  key: string,
  ttlSeconds: number,
): Promise<{ count: number; ttlSeconds: number } | null> {
  try {
    return await store.incr(key, ttlSeconds);
  } catch (err) {
    console.error("[kv] incr falhou:", (err as Error).message);
    return null;
  }
}
