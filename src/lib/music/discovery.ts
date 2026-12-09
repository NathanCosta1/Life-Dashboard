import type { AnnualMusicList, MusicTrack } from "./types";

export type ListeningMapArtist = {
  name: string;
  years: number[];
  playlistCount: number;
};

export type ListeningMapTrack = {
  title: string;
  artist: string;
  years: number[];
  playlistCount: number;
};

export type ListeningMap = {
  artistCount: number;
  trackCount: number;
  yearCount: number;
  years: number[];
  featuredArtists: ListeningMapArtist[];
  artists: ListeningMapArtist[];
  tracks: ListeningMapTrack[];
};

export type MusicRecommendationInput = {
  seeds: string[];
  direction: "nearby" | "adventurous";
  request: string;
};

export type MusicRecommendation = {
  artist: string;
  album: string;
  reason: string | null;
  startWith: string | null;
};

type ArtistAccumulator = {
  name: string;
  years: Set<number>;
  playlists: Set<string>;
};

type TrackAccumulator = {
  title: string;
  artist: string;
  years: Set<number>;
  playlists: Set<string>;
};

function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase();
}

function compareArtists(left: ListeningMapArtist, right: ListeningMapArtist): number {
  return right.years.length - left.years.length ||
    right.playlistCount - left.playlistCount ||
    left.name.localeCompare(right.name);
}

function compareTracks(left: ListeningMapTrack, right: ListeningMapTrack): number {
  return right.years.length - left.years.length ||
    right.playlistCount - left.playlistCount ||
    left.title.localeCompare(right.title) ||
    left.artist.localeCompare(right.artist);
}

export function buildListeningMap(
  lists: readonly AnnualMusicList[],
  additionalTracks: readonly MusicTrack[] = [],
): ListeningMap {
  const artistAccumulators = new Map<string, ArtistAccumulator>();
  const trackAccumulators = new Map<string, TrackAccumulator>();
  const years = new Set<number>();

  function addArtist(name: string, playlistName: string, year?: number) {
    const trimmedName = name.trim();
    const key = normalize(trimmedName);
    if (!key) {
      return;
    }
    const artist = artistAccumulators.get(key) ?? {
      name: trimmedName,
      years: new Set<number>(),
      playlists: new Set<string>(),
    };
    artist.playlists.add(playlistName);
    if (year !== undefined) {
      artist.years.add(year);
    }
    artistAccumulators.set(key, artist);
  }

  function addTrack(track: MusicTrack, year?: number) {
    const title = track.title.trim();
    const artist = track.artist.trim();
    if (!title || !artist) {
      return;
    }
    const key = `${normalize(title)}\u0000${normalize(artist)}`;
    const accumulator = trackAccumulators.get(key) ?? {
      title,
      artist,
      years: new Set<number>(),
      playlists: new Set<string>(),
    };
    accumulator.playlists.add(track.playlistName);
    if (year !== undefined) {
      accumulator.years.add(year);
    }
    trackAccumulators.set(key, accumulator);
  }

  for (const list of lists) {
    years.add(list.year);
    for (const track of list.tracks) {
      addArtist(track.artist, list.name, list.year);
      addTrack(track, list.year);
    }
  }

  for (const track of additionalTracks) {
    addArtist(track.artist, track.playlistName);
    addTrack(track);
  }

  const artists = [...artistAccumulators.values()].map((artist) => ({
    name: artist.name,
    years: [...artist.years].sort((left, right) => left - right),
    playlistCount: artist.playlists.size,
  })).sort(compareArtists);
  const tracks = [...trackAccumulators.values()].map((track) => ({
    title: track.title,
    artist: track.artist,
    years: [...track.years].sort((left, right) => left - right),
    playlistCount: track.playlists.size,
  })).sort(compareTracks);

  return {
    artistCount: artists.length,
    trackCount: tracks.length,
    yearCount: years.size,
    years: [...years].sort((left, right) => left - right),
    featuredArtists: artists.filter((artist) => artist.years.length > 0).slice(0, 8),
    artists,
    tracks,
  };
}

export function parseMusicRecommendationInput(value: unknown): MusicRecommendationInput | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const input = value as Record<string, unknown>;
  if (
    !Array.isArray(input.seeds) ||
    input.seeds.length < 1 ||
    input.seeds.length > 5 ||
    (input.direction !== "nearby" && input.direction !== "adventurous") ||
    typeof input.request !== "string" ||
    input.request.length > 300
  ) {
    return null;
  }

  const seeds: string[] = [];
  const seen = new Set<string>();
  for (const value of input.seeds) {
    if (typeof value !== "string") {
      return null;
    }
    const seed = value.trim();
    const key = normalize(seed);
    if (!seed || seed.length > 100 || seen.has(key)) {
      return null;
    }
    seen.add(key);
    seeds.push(seed);
  }

  return {
    seeds,
    direction: input.direction,
    request: input.request.trim(),
  };
}

export function buildMusicRecommendationPrompt(input: MusicRecommendationInput): string {
  return JSON.stringify({
    selectedSeeds: input.seeds,
    exploration: input.direction,
    preferences: input.request || "No additional preferences.",
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export const musicRecommendationResponseFormat = {
  type: "json_schema",
  json_schema: {
    name: "music_recommendations",
    strict: true,
    schema: {
      type: "object",
      properties: {
        recommendations: {
          type: "array",
          items: {
            type: "object",
            properties: {
              artist: { type: "string" },
              album: { type: "string" },
              reason: { type: "string" },
              startWith: { type: "string" },
            },
            required: ["artist", "album", "reason", "startWith"],
            additionalProperties: false,
          },
        },
      },
      required: ["recommendations"],
      additionalProperties: false,
    },
  },
} as const;

function assistantContentText(content: unknown): string | null {
  if (typeof content === "string") {
    return content;
  }
  if (!Array.isArray(content)) {
    return null;
  }

  const text = content
    .filter(isRecord)
    .map((part) => typeof part.text === "string" ? part.text : "")
    .filter(Boolean)
    .join("\n");
  return text || null;
}

function findBalancedJson(value: string): string | null {
  let start = -1;
  const closers: string[] = [];
  let inString = false;
  let escaped = false;

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (start === -1) {
      if (character === "{" || character === "[") {
        start = index;
        closers.push(character === "{" ? "}" : "]");
      }
      continue;
    }

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === "\"") {
        inString = false;
      }
      continue;
    }

    if (character === "\"") {
      inString = true;
    } else if (character === "{" || character === "[") {
      closers.push(character === "{" ? "}" : "]");
    } else if (character === closers[closers.length - 1]) {
      closers.pop();
      if (closers.length === 0) {
        return value.slice(start, index + 1);
      }
    } else if (character === "}" || character === "]") {
      return null;
    }
  }

  return null;
}

function parseAssistantJson(content: unknown): unknown | null {
  const text = assistantContentText(content);
  if (!text) {
    return null;
  }

  const candidates = [
    ...Array.from(text.matchAll(/```(?:json)?\s*([\s\S]*?)\s*```/gi), (match) => match[1]),
    text,
  ];
  for (const candidate of candidates) {
    for (const jsonText of [candidate.trim(), findBalancedJson(candidate)]) {
      if (!jsonText) {
        continue;
      }
      try {
        return JSON.parse(jsonText) as unknown;
      } catch {
        continue;
      }
    }
  }
  return null;
}

function firstBoundedString(
  value: Record<string, unknown>,
  keys: string[],
  maxLength: number,
): string | null {
  for (const key of keys) {
    const candidate = value[key];
    if (typeof candidate === "string") {
      const trimmed = candidate.trim();
      if (trimmed && trimmed.length <= maxLength) {
        return trimmed;
      }
    }
  }
  return null;
}

export function extractMusicRecommendations(value: unknown): MusicRecommendation[] | null {
  if (!isRecord(value) || !Array.isArray(value.choices)) {
    return null;
  }
  const firstChoice = value.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    return null;
  }
  const parsed = parseAssistantJson(firstChoice.message.content);
  const rawRecommendations = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed)
      ? parsed.recommendations ?? parsed.items
      : null;
  if (!Array.isArray(rawRecommendations)) {
    return null;
  }

  const recommendations: MusicRecommendation[] = [];
  const seen = new Set<string>();
  for (const item of rawRecommendations) {
    if (!isRecord(item)) {
      continue;
    }
    const artist = firstBoundedString(item, ["artist", "artistName", "artist_name"], 100);
    const album = firstBoundedString(item, ["album", "albumTitle", "album_title"], 120);
    if (!artist || !album) {
      continue;
    }

    const key = `${normalize(artist)}\u0000${normalize(album)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    recommendations.push({
      artist,
      album,
      reason: firstBoundedString(item, ["reason", "why", "connection"], 400),
      startWith: firstBoundedString(item, ["startWith", "start_with", "startingTrack", "track"], 120),
    });
    if (recommendations.length === 4) {
      break;
    }
  }

  return recommendations.length > 0 ? recommendations : null;
}

export const musicRecommendationSystemPrompt = [
  "You are a concise, knowledgeable music discovery curator.",
  "Use only the selected seed names and preferences in the user message; you do not have access to their music library.",
  "For nearby, choose adjacent sounds; for adventurous, make a plausible but less obvious jump.",
  "Suggest exactly four real artist and album pairings. Do not recommend a seed artist as the main artist.",
  "Make each recommendation distinct and explain the connection without claiming the user has or has not heard it.",
  "Keep each reason to one concise sentence and name a real starting track from the album.",
  "Return a JSON object with a recommendations array. Each item must have string fields artist, album, reason, and startWith.",
].join(" ");
