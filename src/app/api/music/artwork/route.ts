import { unstable_cache } from "next/cache";
import { fetchAlbumArtwork, fetchSongArtwork } from "@/lib/music/itunes";

export const runtime = "nodejs";
export const revalidate = 86_400;

const getCachedSongArtwork = unstable_cache(
  async (sourceLine: string) => fetchSongArtwork(sourceLine),
  ["maddy-song-artwork-v2"],
  { revalidate: 30 * 86_400, tags: ["music-artwork"] },
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const track = searchParams.get("track")?.trim() ?? "";
  if (track) {
    if (track.length > 200) {
      return Response.json({ error: "Song line is too long." }, { status: 400 });
    }
    try {
      const artworkUrl = await getCachedSongArtwork(track);
      return Response.json(
        { artworkUrl },
        {
          headers: {
            "Cache-Control": "public, s-maxage=2592000, stale-while-revalidate=604800",
          },
        },
      );
    } catch (error) {
      console.error(
        "Maddy song artwork lookup failed.",
        error instanceof Error ? error.name : "Unknown error",
      );
      return Response.json({ error: "Song artwork lookup failed." }, { status: 502 });
    }
  }

  const album = searchParams.get("album")?.trim() ?? "";
  const artist = searchParams.get("artist")?.trim() ?? "";
  if (!album || !artist) {
    return Response.json({ artworkUrl: null }, { status: 400 });
  }

  const artworkUrl = await fetchAlbumArtwork(album, artist);
  return Response.json(
    { artworkUrl },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}
