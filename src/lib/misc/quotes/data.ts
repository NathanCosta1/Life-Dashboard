import "server-only";
import { listSheetTabs, readSheetMatrix } from "@/lib/sheets";
import { parseQuotesSheet } from "./parser";
import { getQuotesSpreadsheetId, quotesSource } from "./sources";

export async function loadQuotesLibrary() {
  const spreadsheetId = getQuotesSpreadsheetId();
  const tabs = await listSheetTabs(spreadsheetId);
  const tab = tabs.find((item) => item.title === quotesSource.tab);
  if (!tab) {
    throw new Error(`The configured Quotes sheet is missing the "${quotesSource.tab}" tab.`);
  }

  const rowLimit = Math.max(
    1,
    Math.min(tab.rowCount ?? quotesSource.maxRows, quotesSource.maxRows),
  );
  const rows = await readSheetMatrix({
    spreadsheetId,
    range: `'${quotesSource.tab.replaceAll("'", "''")}'!A1:D${rowLimit}`,
    revalidate: quotesSource.revalidateSeconds,
    tags: ["misc", "misc:quotes"],
  });
  const library = parseQuotesSheet(rows, quotesSource.tab);
  if (library.issues.some((issue) => issue.field === "Quote" && issue.message.startsWith("Missing required"))) {
    throw new Error('The configured Quotes sheet must contain a "Quote" header.');
  }
  return library;
}
