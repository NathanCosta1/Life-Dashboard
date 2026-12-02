export type ITunesFetch = typeof fetch;

const artworkCache = new Map<string, Promise<string | null>>();

type ITunesAlbumResult = {
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
};

type ITunesSongResult = {
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
};

type MusicBrainzRecording = {
  title?: string;
  "artist-credit"?: Array<{ name?: string; artist?: { name?: string } }>;
  releases?: Array<{ id?: string }>;
};

function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ");
}

export function getHighResolutionArtworkUrl(artworkUrl100: string | null | undefined): string | null {
  if (!artworkUrl100) return null;
  return artworkUrl100
    .replace(/100x100bb\.(jpg|png)/i, "600x600bb.$1")
    .replace(/100x100bb/i, "600x600bb")
    .replace(/100x100/i, "600x600");
}

export function findSongArtworkUrl(
  sourceLine: string,
  results: readonly ITunesSongResult[],
): string | null {
  const normalizedLine = normalize(sourceLine);
  if (!normalizedLine) return null;

  const exactMatch = results.find((result) => {
    const title = normalize(result.trackName ?? "");
    const artist = normalize(result.artistName ?? "");
    return title.length > 0 && artist.length > 0 && (
      normalize(`${title} ${artist}`) === normalizedLine ||
      normalize(`${artist} ${title}`) === normalizedLine
    );
  });

  return getHighResolutionArtworkUrl(exactMatch?.artworkUrl100);
}

function getSongIdentityCandidates(sourceLine: string): Array<{ title: string; artist: string }> {
  const parts = sourceLine.split(/\s+-\s+/).map((part) => part.trim());
  if (parts.length !== 2 || !parts[0] || !parts[1]) return [];
  return [
    { title: parts[0], artist: parts[1] },
    { title: parts[1], artist: parts[0] },
  ];
}

async function fetchMusicBrainzSongArtwork(
  sourceLine: string,
  fetcher: ITunesFetch,
  signal: AbortSignal,
): Promise<string | null> {
  for (const { title, artist } of getSongIdentityCandidates(sourceLine)) {
    const escapeQueryValue = (value: string) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const query = new URLSearchParams({
      query: `recording:"${escapeQueryValue(title)}" AND artist:"${escapeQueryValue(artist)}"`,
      fmt: "json",
      limit: "5",
    });
    const response = await fetcher(
      `https://musicbrainz.org/ws/2/recording/?${query.toString()}`,
      {
        signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "Life-Dashboard/1.0 (personal dashboard)",
        },
      },
    );
    if (!response.ok) {
      throw new Error(`MusicBrainz song lookup failed (${response.status}).`);
    }

    const payload = await response.json() as { recordings?: MusicBrainzRecording[] };
    if (!Array.isArray(payload.recordings)) {
      throw new Error("MusicBrainz returned an invalid song response.");
    }
    const recording = payload.recordings.find((result) =>
      normalize(result.title ?? "") === normalize(title) &&
      result["artist-credit"]?.some((credit) =>
        normalize(credit.name ?? credit.artist?.name ?? "") === normalize(artist),
      ),
    );
    const releases = recording?.releases ?? [];

    for (const release of releases) {
      if (!release.id) continue;
      const coverUrl = `https://coverartarchive.org/release/${encodeURIComponent(release.id)}/front-500`;
      const coverResponse = await fetcher(coverUrl, {
        signal,
        headers: { "User-Agent": "Life-Dashboard/1.0 (personal dashboard)" },
      });
      if (coverResponse.ok) return coverUrl;
      if (coverResponse.status !== 404) {
        throw new Error(`Cover Art Archive lookup failed (${coverResponse.status}).`);
      }
    }
  }

  return null;
}

export async function fetchSongArtwork(
  sourceLine: string,
  fetcher: ITunesFetch = fetch,
): Promise<string | null> {
  if (!sourceLine.trim()) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const query = new URLSearchParams({
      term: sourceLine,
      media: "music",
      entity: "song",
      limit: "50",
      country: "us",
    });
    const response = await fetcher(`https://itunes.apple.com/search?${query.toString()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "Life-Dashboard/1.0" },
    });
    if (!response.ok) {
      throw new Error(`iTunes song artwork lookup failed (${response.status}).`);
    }

    const payload = await response.json() as { results?: ITunesSongResult[] };
    if (!Array.isArray(payload.results)) {
      throw new Error("iTunes returned an invalid song artwork response.");
    }

    const artworkUrl = findSongArtworkUrl(sourceLine, payload.results);
    return artworkUrl ?? await fetchMusicBrainzSongArtwork(sourceLine, fetcher, controller.signal);
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchAlbumArtwork(
  album: string,
  artist: string,
  fetcher: ITunesFetch = fetch,
): Promise<string | null> {
  if (!album.trim() || !artist.trim()) return null;
  const cacheKey = `${normalize(album)}\u0000${normalize(artist)}`;
  const usesProductionFetch = fetcher === fetch;
  if (usesProductionFetch) {
    const cached = artworkCache.get(cacheKey);
    if (cached) return cached;
  }

  const lookup = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5_000);
    try {
    const normalizedAlbum = normalize(album);
    const normalizedArtist = normalize(artist);
    const queries = [`${album} ${artist}`, album];

    for (const term of queries) {
      const query = new URLSearchParams({
        term,
        media: "music",
        entity: "album",
        limit: "25",
        country: "us",
      });
      const response = await fetcher(`https://itunes.apple.com/search?${query.toString()}`, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": "Life-Dashboard/1.0" },
      });
      if (!response.ok) continue;
      const payload = await response.json() as { results?: ITunesAlbumResult[] };
      const results = payload.results ?? [];
      const exact = results.find((result) =>
        normalize(result.collectionName ?? "") === normalizedAlbum &&
        normalize(result.artistName ?? "") === normalizedArtist,
      );
      const albumMatch = exact ?? results.find((result) =>
        normalize(result.collectionName ?? "") === normalizedAlbum,
      );
      const closeAlbumMatch = albumMatch ?? results.find((result) => {
        const resultAlbum = normalize(result.collectionName ?? "");
        return resultAlbum.includes(normalizedAlbum) || normalizedAlbum.includes(resultAlbum);
      });
      if (closeAlbumMatch?.artworkUrl100) {
        return getHighResolutionArtworkUrl(closeAlbumMatch.artworkUrl100);
      }
    }
    if (usesProductionFetch) {
      const musicBrainzQuery = new URLSearchParams({
        query: `release:"${album}" AND artist:"${artist}"`,
        fmt: "json",
        limit: "5",
      });
      const response = await fetcher(
        `https://musicbrainz.org/ws/2/release/?${musicBrainzQuery.toString()}`,
        {
          signal: controller.signal,
          headers: {
            Accept: "application/json",
            "User-Agent": "Life-Dashboard/1.0 (personal dashboard)",
          },
        },
      );
      if (response.ok) {
        const payload = await response.json() as {
          releases?: Array<{ id?: string }>;
        };
        const releaseId = payload.releases?.find((release) => release.id)?.id;
        if (releaseId) {
          return `https://coverartarchive.org/release/${releaseId}/front-500`;
        }
      }
    }
    return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  })();
  if (usesProductionFetch) {
    artworkCache.set(cacheKey, lookup);
  }
  return lookup;
}
