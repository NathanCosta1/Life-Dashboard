import { google } from "googleapis";

const spreadsheetId = process.env.GOOGLE_SHEET_ID_QUOTES;
const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!spreadsheetId) throw new Error("Missing GOOGLE_SHEET_ID_QUOTES.");
if (!clientEmail || !privateKey) throw new Error("Missing Google service-account credentials.");

const auth = new google.auth.JWT({
  email: clientEmail,
  key: privateKey,
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
});
const sheets = google.sheets({ version: "v4", auth });
const metadata = await sheets.spreadsheets.get({
  spreadsheetId,
  fields: "sheets(properties(title,gridProperties(rowCount,columnCount)))",
});

const tabs = [];
for (const tab of metadata.data.sheets ?? []) {
  const title = tab.properties?.title;
  if (!title) continue;

  const rowLimit = Math.max(
    1,
    Math.min(tab.properties?.gridProperties?.rowCount ?? 2000, 2000),
  );
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${title.replaceAll("'", "''")}'!A1:Z${rowLimit}`,
    majorDimension: "ROWS",
  });
  const rows = response.data.values ?? [];
  const headers = rows[0] ?? [];
  const quoteColumn = headers.findIndex(
    (header) => String(header ?? "").trim().toLocaleLowerCase() === "quote",
  );
  const populatedRows = rows.slice(1).filter((row) =>
    row.some((cell) => String(cell ?? "").trim()),
  );
  const quoteRows = quoteColumn === -1
    ? 0
    : populatedRows.filter((row) => String(row[quoteColumn] ?? "").trim()).length;

  tabs.push({
    title,
    declaredRows: tab.properties?.gridProperties?.rowCount ?? null,
    declaredColumns: tab.properties?.gridProperties?.columnCount ?? null,
    returnedRows: rows.length,
    populatedRows: populatedRows.length,
    quoteRows,
    rowsMissingQuote: quoteColumn === -1
      ? populatedRows.length
      : populatedRows.filter((row) => !String(row[quoteColumn] ?? "").trim()).length,
    headers: headers.map((header) => String(header ?? "").trim()).filter(Boolean),
  });
}

console.log(JSON.stringify({ tabs }, null, 2));
