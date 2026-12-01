import "server-only";
import { loadGoogleDocument } from "@/lib/google-doc";
import { parseRaceDocument } from "./parser";

export async function loadRaceLibrary() {
  const loader = loadGoogleDocument("GOOGLE_DOC_ID_RACES", "fitness-races-doc-v1", 60 * 60);
  const doc = await loader();
  return parseRaceDocument(doc.blocks);
}
