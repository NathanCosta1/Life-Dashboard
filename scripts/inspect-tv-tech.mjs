import { google } from "googleapis";

const credentials = {
  email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
  key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
};
if (!credentials.email || !credentials.key) throw new Error("Missing Google service-account credentials.");

const auth = new google.auth.JWT({
  email: credentials.email,
  key: credentials.key,
  scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly", "https://www.googleapis.com/auth/documents.readonly"],
});
const sheets = google.sheets({ version: "v4", auth });

async function inspectSheet(name, id) {
  if (!id) return { name, error: `Missing ${name} spreadsheet ID.` };
  const metadata = await sheets.spreadsheets.get({ spreadsheetId: id, includeGridData: false });
  const tabs = metadata.data.sheets ?? [];
  const inspected = [];
  for (const tab of tabs) {
    const title = tab.properties?.title;
    if (!title) continue;
    const rows = await sheets.spreadsheets.values.get({
      spreadsheetId: id,
      range: `'${title.replaceAll("'", "''")}'!A1:Z500`,
    });
    const values = rows.data.values ?? [];
    inspected.push({
      title,
      returnedRows: values.length,
      headers: values[0] ?? [],
      sampleRows: values.slice(1, 8),
    });
  }
  return { name, title: metadata.data.properties?.title, tabs: inspected };
}

console.log(JSON.stringify({
  tv: await inspectSheet("TV", process.env.GOOGLE_SHEET_ID_TV),
  tech: await inspectSheet("TECH", process.env.GOOGLE_SHEET_ID_TECH),
}, null, 2));
