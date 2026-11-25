import type { LastfmProfile } from "@/lib/lastfm";
import { lastfmMusicUrl } from "@/lib/lastfm-links";

const fmt = new Intl.NumberFormat("pt-BR");

export default function EvidencePanel({ profile }: { profile: LastfmProfile }) {
  const artist = profile.topArtists[0];
  const track = profile.topTracks[0];

  const items = [
    {
      label: "Artista mais ouvido",
      value: artist.name,
      href: lastfmMusicUrl(artist.name),
      detail: `${fmt.format(artist.plays)} plays em 6 meses`,
    },
    {
      label: "Música mais repetida",
      value: track ? track.name : "—",
      href: track ? lastfmMusicUrl(track.artist, track.name) : undefined,
      detail: track ? `${track.artist} · ${fmt.format(track.plays)} plays` : "",
    },
    {
      label: "Gêneros dominantes",
      value: profile.genres.length ? profile.genres.slice(0, 3).join(", ") : "—",
      detail: "",
    },
    {
      label: "Total de scrobbles",
      value: fmt.format(profile.user.scrobbles),
      detail: profile.user.registeredYear
        ? `desde ${profile.user.registeredYear}`
        : "",
    },
  ];

  return (
    <section aria-labelledby="evidence-title">
      <h3
        id="evidence-title"
        className="mb-3 text-xs font-semibold uppercase tracking-widest text-zinc-400"
      >
        Painel de evidências
      </h3>
      <dl className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
          >
            <dt className="text-xs text-zinc-400">{item.label}</dt>
            <dd className="mt-1 font-semibold wrap-break-word">
              {"href" in item && item.href ? (
                <a href={item.href} target="_blank" rel="noreferrer" className="hover:underline">
                  {item.value}
                </a>
              ) : (
                item.value
              )}
            </dd>
            {item.detail && (
              <dd className="text-xs text-zinc-500">{item.detail}</dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
