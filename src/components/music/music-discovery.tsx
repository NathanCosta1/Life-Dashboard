"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import type {
  ListeningMap,
  ListeningMapArtist,
  ListeningMapTrack,
  MusicRecommendation,
} from "@/lib/music/discovery";

type SelectedSeed = {
  key: string;
  label: string;
  value: string;
};

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function isMusicRecommendation(value: unknown): value is MusicRecommendation {
  if (!value || typeof value !== "object") {
    return false;
  }
  const recommendation = value as Record<string, unknown>;
  return (
    typeof recommendation.artist === "string" &&
    typeof recommendation.album === "string" &&
    (typeof recommendation.reason === "string" || recommendation.reason === null) &&
    (typeof recommendation.startWith === "string" || recommendation.startWith === null)
  );
}

function artistSeed(artist: ListeningMapArtist): SelectedSeed {
  return {
    key: `artist:${normalized(artist.name)}`,
    label: artist.name,
    value: artist.name,
  };
}

function trackSeed(track: ListeningMapTrack): SelectedSeed {
  return {
    key: `track:${normalized(track.title)}:${normalized(track.artist)}`,
    label: `${track.title} — ${track.artist}`,
    value: `Track: ${track.title} — ${track.artist}`,
  };
}

export function MusicDiscovery({ listeningMap }: { listeningMap: ListeningMap }) {
  const [seeds, setSeeds] = useState<SelectedSeed[]>([]);
  const [customSeed, setCustomSeed] = useState("");
  const [seedSearch, setSeedSearch] = useState("");
  const [direction, setDirection] = useState<"nearby" | "adventurous">("nearby");
  const [request, setRequest] = useState("");
  const [consented, setConsented] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recommendations, setRecommendations] = useState<MusicRecommendation[]>([]);
  const [providerModel, setProviderModel] = useState("");

  const searchTerm = normalized(seedSearch);
  const matchingArtists = searchTerm
    ? listeningMap.artists.filter((artist) => normalized(artist.name).includes(searchTerm)).slice(0, 6)
    : listeningMap.featuredArtists;
  const matchingTracks = searchTerm
    ? listeningMap.tracks.filter((track) =>
        normalized(`${track.title} ${track.artist}`).includes(searchTerm),
      ).slice(0, 6)
    : [];

  function toggleSeed(seed: SelectedSeed) {
    setError("");
    const existing = seeds.find(
      (current) => current.key === seed.key || normalized(current.value) === normalized(seed.value),
    );
    if (existing) {
      setSeeds((current) => current.filter((currentSeed) => currentSeed.key !== existing.key));
      return;
    }
    if (seeds.length >= 5) {
      setError("Choose up to five seeds.");
      return;
    }
    setSeeds((current) => [...current, seed]);
  }

  function addCustomSeed() {
    const seed = customSeed.trim().replace(/\s+/g, " ");
    if (!seed) {
      return;
    }
    const selectedSeed = { key: `custom:${normalized(seed)}`, label: seed, value: seed };
    if (seeds.some((current) => normalized(current.value) === normalized(selectedSeed.value))) {
      setError("That seed is already selected.");
      return;
    }
    if (seeds.length >= 5) {
      setError("Choose up to five seeds.");
      return;
    }
    setSeeds((current) => [...current, selectedSeed]);
    setCustomSeed("");
    setError("");
  }

  function handleSeedKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomSeed();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!consented || seeds.length === 0 || loading) {
      return;
    }

    setLoading(true);
    setError("");
    setRecommendations([]);
    setProviderModel("");
    try {
      const response = await fetch("/api/music/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seeds: seeds.map((seed) => seed.value), direction, request }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          result && typeof result === "object" && "error" in result &&
          typeof result.error === "string"
            ? result.error
            : "Recommendations could not be generated.";
        throw new Error(message);
      }
      if (
        !result ||
        typeof result !== "object" ||
        !("recommendations" in result) ||
        !Array.isArray(result.recommendations) ||
        !result.recommendations.every(isMusicRecommendation)
      ) {
        throw new Error("The recommendation service returned an unexpected response.");
      }
      setRecommendations(result.recommendations);
      setProviderModel(
        "model" in result && typeof result.model === "string" ? result.model : "",
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Recommendations could not be generated. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="music-discovery space-y-8 pb-12">
      <header className="relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-[#10181b] px-6 py-8 shadow-2xl shadow-black/20 sm:px-10 sm:py-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-32 -z-10 size-[22rem] rounded-full border border-emerald-100/10 bg-[radial-gradient(circle_at_45%_45%,rgba(164,255,194,0.2),rgba(7,22,25,0)_67%)]"
        />
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.24em] text-emerald-200/80 uppercase">
              Music / discovery
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl">
              Follow the sound outward.
            </h1>
            <p className="mt-4 max-w-xl leading-7 text-slate-300">
              Search your saved artists and tracks, then branch out from a few
              seeds you choose.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 md:min-w-72">
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">Artists</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-100">{listeningMap.artistCount}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">Tracks</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-100">{listeningMap.trackCount}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">Years</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-100">{listeningMap.yearCount}</p>
            </div>
          </div>
        </div>
        {listeningMap.years.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2" aria-label="Years represented">
            {listeningMap.years.map((year, index) => (
              <span key={year} className="inline-flex items-center gap-2">
                <span className="rounded-full border border-emerald-100/15 bg-emerald-100/5 px-3 py-1 font-mono text-xs text-emerald-100/85">
                  {year}
                </span>
                {index < listeningMap.years.length - 1 && (
                  <span aria-hidden="true" className="h-px w-3 bg-emerald-100/20" />
                )}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <section
          aria-labelledby="listening-map-title"
          className="rounded-[1.75rem] border border-emerald-100/10 bg-[#0d1315] p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] tracking-[0.22em] text-emerald-200/70 uppercase">
                Annual playlist presence
              </p>
              <h2 id="listening-map-title" className="mt-2 text-2xl font-semibold tracking-tight text-white">
                Listening map
              </h2>
            </div>
            <p className="font-mono text-xs text-slate-500">Search every saved artist and track</p>
          </div>

          <div className="mt-6">
            <label htmlFor="listening-map-search" className="text-sm font-medium text-slate-100">
              Search your saved listening lists
            </label>
            <input
              id="listening-map-search"
              type="search"
              value={seedSearch}
              onChange={(event) => setSeedSearch(event.target.value)}
              placeholder="Search artists or tracks"
              className="mt-2 w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
            />
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {listeningMap.artistCount} artists and {listeningMap.trackCount} distinct tracks are searchable.
              {searchTerm ? " Showing up to six matches in each group." : ""}
            </p>
          </div>

          <div className="mt-7 space-y-7">
            {!searchTerm && matchingArtists.length > 0 && (
              <p className="font-mono text-[10px] leading-5 text-slate-500">
                Most recurring artists, ranked by years present and then number of lists.
              </p>
            )}
            {matchingArtists.length > 0 && (
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <span className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">
                    {searchTerm ? "Artists" : "Most recurring"}
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {matchingArtists.map((artist) => {
                    const seed = artistSeed(artist);
                    const selected = seeds.some((current) => current.key === seed.key);
                    return (
                      <button
                        key={seed.key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleSeed(seed)}
                        className={`rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 ${
                          selected
                            ? "border-emerald-200/60 bg-emerald-100/15 text-emerald-50"
                            : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-emerald-100/30 hover:bg-emerald-100/[0.07]"
                        }`}
                      >
                        <span className="block text-sm font-medium">{artist.name}</span>
                        <span className="mt-1 block font-mono text-[10px] text-slate-400">
                          {artist.years.length > 0 ? `${artist.years.join(" · ")} / ` : ""}
                          {artist.playlistCount} lists
                        </span>
                        <span className="sr-only">
                          {selected ? "Selected as a recommendation seed" : "Add as a recommendation seed"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {matchingTracks.length > 0 && (
              <div>
                <div className="mb-3 flex items-center gap-3">
                  <span className="font-mono text-[10px] tracking-[0.18em] text-slate-400 uppercase">Tracks</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {matchingTracks.map((track) => {
                    const seed = trackSeed(track);
                    const selected = seeds.some((current) => current.key === seed.key);
                    return (
                      <button
                        key={seed.key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleSeed(seed)}
                        className={`rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 ${
                          selected
                            ? "border-emerald-200/60 bg-emerald-100/15 text-emerald-50"
                            : "border-white/10 bg-white/[0.03] text-slate-200 hover:border-emerald-100/30 hover:bg-emerald-100/[0.07]"
                        }`}
                      >
                        <span className="block text-sm font-medium">{track.title}</span>
                        <span className="mt-1 block font-mono text-[10px] text-slate-400">
                          {track.artist} {track.years.length > 0 ? ` / ${track.years.join(" · ")}` : ""}
                        </span>
                        <span className="sr-only">
                          {selected ? "Selected as a recommendation seed" : "Add as a recommendation seed"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {searchTerm && matchingArtists.length === 0 && matchingTracks.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">
                No saved-list matches. You can add a custom artist or track in the recommendation form.
              </p>
            )}
            {!searchTerm && matchingArtists.length === 0 && (
              <p className="rounded-xl border border-dashed border-white/15 p-4 text-sm text-slate-400">
                No annual-list artists are available yet. Add a custom seed in the recommendation form.
              </p>
            )}
          </div>
        </section>

        <section
          aria-labelledby="recommendation-title"
          className="rounded-[1.75rem] border border-emerald-100/15 bg-[linear-gradient(145deg,#17211f,#101718_60%,#111316)] p-5 shadow-xl shadow-black/20 sm:p-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] tracking-[0.22em] text-emerald-200/70 uppercase">
                Optional AI session
              </p>
              <h2 id="recommendation-title" className="mt-2 text-2xl font-semibold tracking-tight text-white">
                Find a new branch
              </h2>
            </div>
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full border border-emerald-100/20 text-xl text-emerald-100">
              ↗
            </span>
          </div>

          <form className="mt-6 space-y-5" onSubmit={submit}>
            <div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="music-seed" className="text-sm font-medium text-slate-100">
                  Seed artists or tracks
                </label>
                <span className="font-mono text-xs text-slate-400">{seeds.length}/5</span>
              </div>
              {seeds.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Selected seeds">
                  {seeds.map((seed) => (
                    <li key={seed.key}>
                      <button
                        type="button"
                        onClick={() => toggleSeed(seed)}
                        className="rounded-full border border-emerald-100/25 bg-emerald-100/10 px-3 py-1.5 text-xs text-emerald-50 hover:bg-emerald-100/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
                        aria-label={`Remove ${seed.label} seed`}
                      >
                        {seed.label} <span aria-hidden="true">×</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex gap-2">
                <input
                  id="music-seed"
                  value={customSeed}
                  onChange={(event) => setCustomSeed(event.target.value)}
                  onKeyDown={handleSeedKeyDown}
                  maxLength={100}
                  placeholder="Add a name not shown on the map"
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
                />
                <button
                  type="button"
                  onClick={addCustomSeed}
                  disabled={!customSeed.trim() || seeds.length >= 5}
                  className="rounded-xl border border-white/15 px-4 text-sm font-medium text-slate-100 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
                >
                  Add
                </button>
              </div>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-slate-100">How far to branch?</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {([
                  ["nearby", "Stay nearby"],
                  ["adventurous", "Go further"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={direction === value}
                    onClick={() => setDirection(value)}
                    className={`rounded-xl border px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 ${
                      direction === value
                        ? "border-emerald-100/45 bg-emerald-100/10 text-emerald-50"
                        : "border-white/10 text-slate-400 hover:bg-white/5"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="music-preferences" className="text-sm font-medium text-slate-100">
                Mood or constraints <span className="font-normal text-slate-500">· optional</span>
              </label>
              <textarea
                id="music-preferences"
                value={request}
                onChange={(event) => setRequest(event.target.value)}
                maxLength={300}
                rows={3}
                placeholder="A decade, sound, mood, or anything to avoid"
                className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              />
              <p className="mt-1 text-right font-mono text-[10px] text-slate-500">{request.length}/300</p>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-300">
              <input
                type="checkbox"
                checked={consented}
                onChange={(event) => setConsented(event.target.checked)}
                className="mt-0.5 size-4 accent-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              />
              <span>
                When submitted, only these seeds and preferences go to OpenRouter, not the full library or map. The configured model sets pricing and availability; this public endpoint has per-process request limits.
              </span>
            </label>

            {error && (
              <p role="alert" className="rounded-lg border border-rose-300/20 bg-rose-950/30 px-3 py-2 text-sm text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!consented || seeds.length === 0 || loading}
              className="w-full rounded-xl bg-emerald-200 px-4 py-3 text-sm font-semibold text-[#10201a] transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:bg-emerald-100/20 disabled:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-100"
            >
              {loading ? "Finding recommendations…" : "Find recommendations"}
            </button>
          </form>

          {recommendations.length > 0 && (
            <section aria-labelledby="music-results-title" aria-live="polite" className="mt-7 border-t border-white/10 pt-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 id="music-results-title" className="text-lg font-semibold text-white">
                  {recommendations.length} records to explore
                </h3>
                <span className="font-mono text-[10px] text-slate-500">
                  {providerModel ? `Model: ${providerModel}` : "AI-generated"} · verify details
                </span>
              </div>
              <ol className="mt-4 space-y-3">
                {recommendations.map((recommendation, index) => (
                  <li
                    key={`${recommendation.artist}-${recommendation.album}`}
                    className="rounded-xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="flex gap-3">
                      <span className="font-mono text-xs text-emerald-200/70">0{index + 1}</span>
                      <div className="min-w-0">
                        <p className="font-medium text-white">{recommendation.album}</p>
                        <p className="mt-0.5 text-sm text-emerald-100/80">{recommendation.artist}</p>
                        {recommendation.reason && (
                          <p className="mt-2 text-sm leading-6 text-slate-300">{recommendation.reason}</p>
                        )}
                        {recommendation.startWith && (
                          <p className="mt-2 text-xs text-slate-400">
                            Start with <span className="text-slate-200">{recommendation.startWith}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </section>
      </div>
    </div>
  );
}
