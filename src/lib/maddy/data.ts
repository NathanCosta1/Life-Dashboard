import { loadGoogleDocument } from "@/lib/google-doc";
import { parseTowelAnimals } from "./towel-animals";

export async function loadMaddyLibrary() {
  const towelsLoader = loadGoogleDocument("GOOGLE_DOC_ID_MF_TOWELS", "maddy-towels-v1");
  const songsLoader = loadGoogleDocument("GOOGLE_DOC_ID_MF_SONG_OF_YEAR", "maddy-songs-v1");
  const [towelsDoc, songsDoc] = await Promise.all([towelsLoader(), songsLoader()]);
  const songs = songsDoc.blocks
    .map((block) => block.text.trim())
    .filter(Boolean)
    .map((line, index) => {
      const match = line.match(/^(\d{4})\s*:\s*(.+)$/);
      return match ? { year: Number(match[1]), line: match[2].trim(), sourceOrder: index } : null;
    })
    .filter((item): item is { year: number; line: string; sourceOrder: number } => item !== null);
  return { towelAnimals: parseTowelAnimals(towelsDoc.blocks), songs };
}
