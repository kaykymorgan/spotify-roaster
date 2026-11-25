import "server-only";

const API_URL = "https://ws.audioscrobbler.com/2.0/";
const CACHE_SECONDS = 600;
const PERIOD = "6month";

export type LastfmProfile = {
  user: {
    name: string;
    realName: string | null;
    image: string | null;
    url: string;
    scrobbles: number;
    registeredYear: number | null;
    country: string | null;
  };
  /** `tags` (genre-like tags, best first) is filled for the 5 most played artists. */
  topArtists: { name: string; plays: number; tags?: string[] }[];
  topTracks: { name: string; artist: string; plays: number }[];
  recentTracks: { name: string; artist: string }[];
  genres: string[];
};

export type LastfmErrorCode =
  | "INVALID_USERNAME"
  | "USER_NOT_FOUND"
  | "NO_SCROBBLES"
  | "API_ERROR";

const MESSAGES: Record<LastfmErrorCode, string> = {
  INVALID_USERNAME: "Digite um username do Last.fm válido.",
  USER_NOT_FOUND:
    "Não achamos esse usuário no Last.fm. Confere se o username está certo.",
  NO_SCROBBLES:
    "Essa conta não tem scrobbles nos últimos 6 meses. Sem música, sem roast.",
  API_ERROR:
    "O Last.fm não respondeu direito agora. Tenta de novo daqui a pouco.",
};

const STATUS: Record<LastfmErrorCode, number> = {
  INVALID_USERNAME: 400,
  USER_NOT_FOUND: 404,
  NO_SCROBBLES: 422,
  API_ERROR: 502,
};

export class LastfmError extends Error {
  readonly status: number;
  constructor(readonly code: LastfmErrorCode) {
    super(MESSAGES[code]);
    this.status = STATUS[code];
  }
}

/** Last.fm usernames: 2–15 chars, letters, digits, "_" or "-". Kept a bit looser for legacy accounts. */
const USERNAME_RE = /^[A-Za-z0-9][\w.-]{0,31}$/;

export function normalizeUsername(raw: string | null | undefined): string {
  const name = (raw ?? "").trim().replace(/^@+/, "");
  if (!USERNAME_RE.test(name)) throw new LastfmError("INVALID_USERNAME");
  return name;
}

// ---- raw API helpers -------------------------------------------------------

type Json = Record<string, unknown>;

/** Last.fm returns a single object instead of an array when there is one item. */
function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function toInt(value: unknown): number {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(n) ? n : 0;
}

class LastfmApiError extends Error {
  constructor(readonly apiCode: number, message: string) {
    super(message);
  }
}

async function call(method: string, params: Record<string, string>): Promise<Json> {
  const apiKey = process.env.LASTFM_API_KEY;
  if (!apiKey) throw new Error("LASTFM_API_KEY não configurada");

  const url = new URL(API_URL);
  url.search = new URLSearchParams({
    method,
    api_key: apiKey,
    format: "json",
    ...params,
  }).toString();

  const res = await fetch(url, { next: { revalidate: CACHE_SECONDS } });
  const data = (await res.json().catch(() => null)) as Json | null;

  if (data && typeof data.error === "number") {
    throw new LastfmApiError(data.error, String(data.message ?? ""));
  }
  if (!res.ok || !data) {
    throw new LastfmApiError(res.status, `HTTP ${res.status}`);
  }
  return data;
}

// ---- genre inference -------------------------------------------------------

const NON_GENRE_TAGS = new Set([
  "seen live",
  "favorites",
  "favourite",
  "favorite",
  "favourites",
  "my favorite",
  "love",
  "beautiful",
  "awesome",
  "cool",
  "male vocalists",
  "female vocalists",
  "female vocalist",
  "male vocalist",
  "singer-songwriter",
  "under 2000 listeners",
  "all",
  "spotify",
]);

async function inferGenres(
  artists: string[],
): Promise<{ genres: string[]; tagsByArtist: string[][] }> {
  const results = await Promise.allSettled(
    artists.map((artist) =>
      call("artist.gettoptags", { artist, autocorrect: "1" }),
    ),
  );

  const scores = new Map<string, number>();
  const tagsByArtist: string[][] = artists.map(() => []);
  results.forEach((result, rank) => {
    if (result.status !== "fulfilled") return;
    const toptags = result.value.toptags as Json | undefined;
    const tags = asArray(toptags?.tag as Json | Json[] | undefined).slice(0, 6);
    const artistName = artists[rank].toLowerCase();
    const weight = artists.length - rank; // most-played artist counts more

    for (const tag of tags) {
      const name = String(tag.name ?? "").trim().toLowerCase();
      if (!name || NON_GENRE_TAGS.has(name) || name === artistName) continue;
      if (/^\d{2,4}s?$/.test(name)) continue; // "2010s", "90s"
      tagsByArtist[rank].push(name);
      const count = toInt(tag.count) || 1;
      scores.set(name, (scores.get(name) ?? 0) + weight * count);
    }
  });

  const genres = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);
  return { genres, tagsByArtist: tagsByArtist.map((t) => t.slice(0, 3)) };
}

// ---- public API ------------------------------------------------------------

function pickImage(images: unknown): string | null {
  const list = asArray(images as Json | Json[]);
  const best = [...list].reverse().find((img) => String(img["#text"] ?? ""));
  return best ? String(best["#text"]) : null;
}

export async function getLastfmProfile(username: string): Promise<LastfmProfile> {
  const user = normalizeUsername(username);

  try {
    const [info, artists, tracks, recent] = await Promise.all([
      call("user.getinfo", { user }),
      call("user.gettopartists", { user, period: PERIOD, limit: "15" }),
      call("user.gettoptracks", { user, period: PERIOD, limit: "15" }),
      // Private listening history returns error 17: treat as empty.
      call("user.getrecenttracks", { user, limit: "30" }).catch(() => null),
    ]);

    const u = info.user as Json;
    const scrobbles = toInt(u.playcount);

    const topArtists = asArray(
      (artists.topartists as Json | undefined)?.artist as Json | Json[],
    ).map((a): LastfmProfile["topArtists"][number] => ({
      name: String(a.name),
      plays: toInt(a.playcount),
    }));

    if (scrobbles === 0 || topArtists.length === 0) {
      throw new LastfmError("NO_SCROBBLES");
    }

    const topTracks = asArray(
      (tracks.toptracks as Json | undefined)?.track as Json | Json[],
    ).map((t) => ({
      name: String(t.name),
      artist: String((t.artist as Json | undefined)?.name ?? ""),
      plays: toInt(t.playcount),
    }));

    const recentTracks = asArray(
      (recent?.recenttracks as Json | undefined)?.track as Json | Json[],
    ).map((t) => ({
      name: String(t.name),
      artist: String((t.artist as Json | undefined)?.["#text"] ?? ""),
    }));

    const { genres, tagsByArtist } = await inferGenres(
      topArtists.slice(0, 5).map((a) => a.name),
    );
    tagsByArtist.forEach((tags, i) => {
      if (tags.length > 0) topArtists[i].tags = tags;
    });

    const registered = toInt((u.registered as Json | undefined)?.unixtime);
    const country = String(u.country ?? "");

    return {
      user: {
        name: String(u.name),
        realName: String(u.realname ?? "") || null,
        image: pickImage(u.image),
        url: String(u.url ?? `https://www.last.fm/user/${user}`),
        scrobbles,
        registeredYear: registered
          ? new Date(registered * 1000).getUTCFullYear()
          : null,
        country: country && country !== "None" ? country : null,
      },
      topArtists,
      topTracks,
      recentTracks,
      genres,
    };
  } catch (err) {
    if (err instanceof LastfmError) throw err;
    if (err instanceof LastfmApiError && err.apiCode === 6) {
      throw new LastfmError("USER_NOT_FOUND");
    }
    console.error("[lastfm]", err);
    throw new LastfmError("API_ERROR");
  }
}
