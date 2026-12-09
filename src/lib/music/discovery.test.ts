import { describe, expect, it } from "vitest";
import {
  buildListeningMap,
  buildMusicRecommendationPrompt,
  extractMusicRecommendations,
  parseMusicRecommendationInput,
} from "./discovery";
import { allowMusicRecommendationRequest } from "./rate-limit";
import type { AnnualMusicList } from "./types";

function list(name: string, year: number, artists: string[]): AnnualMusicList {
  return {
    name,
    year,
    kind: "replay",
    tracks: artists.map((artist, index) => ({
      id: `${name}-${index}`,
      title: `Track ${index}`,
      artist,
      album: `Album ${index}`,
      isrc: null,
      playlistName: name,
      source: { source: "music", tab: "library", rowNumber: index + 2 },
    })),
  };
}

describe("buildListeningMap", () => {
  it("counts artists once per list, ranks recurrent artists, and ignores blanks", () => {
    const map = buildListeningMap([
      list("Replay 2023", 2023, ["Returning Artist", " Anchor ", "", "Anchor"]),
      list("Everything 2024", 2024, ["returning artist", "Anchor", "One-Year"]),
      list("Replay 2025", 2025, ["Anchor"]),
      list("Replay 2026", 2026, ["Anchor"]),
    ]);

    expect(map.artistCount).toBe(3);
    expect(map.yearCount).toBe(4);
    expect(map.featuredArtists).toEqual([
      { name: "Anchor", years: [2023, 2024, 2025, 2026], playlistCount: 4 },
      { name: "Returning Artist", years: [2023, 2024], playlistCount: 2 },
      { name: "One-Year", years: [2024], playlistCount: 1 },
    ]);
    expect(map.artists).toHaveLength(3);
    expect(map.tracks.length).toBeGreaterThan(0);
  });

  it("keeps the complete searchable catalog beyond the featured artist list", () => {
    const names = Array.from({ length: 12 }, (_, index) => `Artist ${index + 1}`);
    const map = buildListeningMap([list("Replay 2026", 2026, names)]);

    expect(map.featuredArtists).toHaveLength(8);
    expect(map.artists).toHaveLength(12);
    expect(map.artists.some((artist) => artist.name === "Artist 12")).toBe(true);
  });

  it("includes distinct tracks and artists from the album list", () => {
    const map = buildListeningMap([], [{
      id: "album-1",
      title: "Deep Cut",
      artist: "Album Artist",
      album: "Album",
      isrc: null,
      playlistName: "Albums to Listen",
      source: { source: "music", tab: "library", rowNumber: 2 },
    }]);

    expect(map.artists).toEqual([
      { name: "Album Artist", years: [], playlistCount: 1 },
    ]);
    expect(map.tracks).toEqual([
      { title: "Deep Cut", artist: "Album Artist", years: [], playlistCount: 1 },
    ]);
  });
});

describe("music recommendation request", () => {
  it("accepts only a small, distinct set of selected seeds and keeps the prompt scoped", () => {
    const input = parseMusicRecommendationInput({
      seeds: ["Artist A", "Track B"],
      direction: "adventurous",
      request: "Something warm and guitar-led",
    });

    expect(input).toEqual({
      seeds: ["Artist A", "Track B"],
      direction: "adventurous",
      request: "Something warm and guitar-led",
    });
    expect(buildMusicRecommendationPrompt(input!)).toBe(JSON.stringify({
      selectedSeeds: ["Artist A", "Track B"],
      exploration: "adventurous",
      preferences: "Something warm and guitar-led",
    }));
    expect(parseMusicRecommendationInput({
      seeds: ["Artist A", "artist a"],
      direction: "nearby",
      request: "",
    })).toBeNull();
    expect(parseMusicRecommendationInput({
      seeds: ["Artist A", "Artist B", "Artist C", "Artist D", "Artist E", "Artist F"],
      direction: "nearby",
      request: "",
    })).toBeNull();
  });

  it("extracts recommendations from fenced JSON inside content blocks", () => {
    const recommendations = Array.from({ length: 4 }, (_, index) => ({
      artist: `Artist ${index}`,
      album: `Album ${index}`,
      reason: "A distinct connection to the selected sound.",
      startWith: `Track ${index}`,
    }));
    const response = {
      choices: [{
        message: {
          content: [{
            type: "text",
            text: `Here are your picks:\n\`\`\`json\n${JSON.stringify({ recommendations })}\n\`\`\`\nHope you find something new.`,
          }],
        },
      }],
    };

    expect(extractMusicRecommendations(response)).toEqual(recommendations);
  });

  it("keeps usable partial results, accepts common field aliases, and ignores malformed or duplicate entries", () => {
    expect(extractMusicRecommendations({
      choices: [{
        message: {
          content: JSON.stringify({
            items: [
              { artist_name: "Artist A", album_title: "Album A", why: "An adjacent sound." },
              { artist: "", album: "Bad entry" },
              { artist: "Artist B", album: "Album B", startingTrack: "First track" },
              { artist: "artist a", album: "album a" },
            ],
          }),
        },
      }],
    })).toEqual([
      { artist: "Artist A", album: "Album A", reason: "An adjacent sound.", startWith: null },
      { artist: "Artist B", album: "Album B", reason: null, startWith: "First track" },
    ]);
  });

  it("limits extra records and rejects responses without any usable recommendations", () => {
    const recommendations = Array.from({ length: 5 }, (_, index) => ({
      artist: `Artist ${index}`,
      album: `Album ${index}`,
      reason: "A distinct connection.",
      startWith: `Track ${index}`,
    }));

    expect(extractMusicRecommendations({
      choices: [{ message: { content: JSON.stringify({ recommendations }) } }],
    })).toHaveLength(4);
    expect(extractMusicRecommendations({
      choices: [{ message: { content: "No structured recommendations available." } }],
    })).toBeNull();
  });
});

describe("allowMusicRecommendationRequest", () => {
  it("allows five requests per client window and then resets", () => {
    const key = `rate-limit-test-${Date.now()}`;
    const start = Date.now();

    for (let request = 0; request < 5; request += 1) {
      expect(allowMusicRecommendationRequest(key, start)).toBe(true);
    }
    expect(allowMusicRecommendationRequest(key, start)).toBe(false);
    expect(allowMusicRecommendationRequest(key, start + 10 * 60 * 1000)).toBe(true);
  });
});
