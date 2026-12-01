import "server-only";
import { listSheetTabs, readSheetMatrix } from "@/lib/sheets";
import { parseTechLibrary } from "./parser";

export async function loadTechLibrary() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID_TECH?.trim();
  if (!spreadsheetId) throw new Error("Missing GOOGLE_SHEET_ID_TECH.");
  const tabs = await listSheetTabs(spreadsheetId);
  const tab = tabs.find((item) => item.title === "Sheet1");
  if (!tab) throw new Error('The configured Tech sheet is missing the "Sheet1" tab.');
  const rows = await readSheetMatrix({
    spreadsheetId,
    range: `'Sheet1'!A1:F${tab.rowCount ?? 500}`,
    revalidate: 60 * 60,
    tags: ["tech"],
  });
  return parseTechLibrary(rows);
}
