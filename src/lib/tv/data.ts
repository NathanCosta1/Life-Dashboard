import "server-only";
import { listSheetTabs, readSheetMatrix } from "@/lib/sheets";
import { parseTvLibrary } from "./parser";

export async function loadTvLibrary() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID_TV?.trim();
  if (!spreadsheetId) throw new Error("Missing GOOGLE_SHEET_ID_TV.");
  const tabs = await listSheetTabs(spreadsheetId);
  const tabNames = ["Watched", "To Watch", "Nostalgia Shows"];
  const values: Record<string, readonly (readonly string[])[]> = {};
  for (const tabName of tabNames) {
    const tab = tabs.find((item) => item.title === tabName);
    if (!tab) throw new Error(`The configured TV sheet is missing the "${tabName}" tab.`);
    values[tabName] = await readSheetMatrix({
      spreadsheetId,
      range: `'${tabName}'!A1:F${tab.rowCount ?? 500}`,
      revalidate: 60 * 60,
      tags: ["tv"],
    });
  }
  return parseTvLibrary(values);
}
