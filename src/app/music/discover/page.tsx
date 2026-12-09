import type { Metadata } from "next";
import { MusicDiscovery } from "@/components/music/music-discovery";
import { buildListeningMap, loadMusicLibrary } from "@/lib/music";

export const metadata: Metadata = {
  title: "Discovery | Music",
};

export default async function MusicDiscoveryPage() {
  const data = await loadMusicLibrary();
  const listeningMap = buildListeningMap(data.annualLists, data.albumTracks);

  return (
    <div className="pt-6">
      <MusicDiscovery listeningMap={listeningMap} />
    </div>
  );
}
