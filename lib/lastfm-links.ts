/** Last.fm catalogue page for an artist or a track (its API terms ask for these links). */
export function lastfmMusicUrl(artist: string, track?: string): string {
  const part = (s: string) => encodeURIComponent(s).replace(/%20/g, "+");
  return `https://www.last.fm/music/${part(artist)}${track ? `/_/${part(track)}` : ""}`;
}
