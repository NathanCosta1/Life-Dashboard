"use client";

import { useEffect, useState } from "react";

type ArtworkStatus = "loading" | "ready" | "missing" | "error";

export function SongArtwork({
  line,
  year,
  variant,
}: {
  line: string;
  year: number;
  variant: "feature" | "list";
}) {
  const [lookup, setLookup] = useState<{
    line: string;
    artworkUrl: string | null;
    status: ArtworkStatus;
  }>({ line, artworkUrl: null, status: "loading" });
  const isCurrentLine = lookup.line === line;
  const artworkUrl = isCurrentLine ? lookup.artworkUrl : null;
  const status = isCurrentLine ? lookup.status : "loading";

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void fetch(`/api/music/artwork?track=${encodeURIComponent(line)}&version=2`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Song artwork request failed (${response.status}).`);
        }
        const payload = await response.json() as { artworkUrl?: string | null };
        return payload.artworkUrl ?? null;
      })
      .then((url) => {
        if (!active) return;
        setLookup({
          line,
          artworkUrl: url,
          status: url ? "ready" : "missing",
        });
      })
      .catch(() => {
        if (active) setLookup({ line, artworkUrl: null, status: "error" });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [line]);

  const className = `maddy-song-artwork maddy-song-artwork-${variant}`;
  const fallbackMessage = {
    loading: "Finding cover",
    ready: "",
    missing: "No exact cover match",
    error: "Cover lookup failed",
  }[status];

  return (
    <div className={className} aria-busy={status === "loading"}>
      {status === "ready" && artworkUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={artworkUrl}
          alt={`${year} Song of the Year cover art`}
          width={600}
          height={600}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setLookup((current) =>
            current.line === line ? { ...current, status: "error" } : current,
          )}
        />
      ) : (
        <div className="maddy-song-artwork-fallback" role="status">
          <span aria-hidden="true">✳</span>
          <small>{fallbackMessage}</small>
        </div>
      )}
    </div>
  );
}
