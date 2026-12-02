import { loadGoogleDocument } from "@/lib/google-doc";
import { loadVacationData } from "@/lib/finance/vacations-data";
import { parseTripsDocument } from "./parser";

export async function loadTripsLibrary() {
  const docLoader = loadGoogleDocument("GOOGLE_DOC_ID_ALL_VACATIONS", "all-vacations-v1");
  const [doc, finances] = await Promise.all([docLoader(), loadVacationData()]);
  return {
    ...parseTripsDocument(doc.title, doc.blocks, finances.trips),
    issues: finances.issues,
  };
}
