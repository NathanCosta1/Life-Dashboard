import { google } from "googleapis";

const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");
if (!clientEmail || !privateKey) throw new Error("Missing Google service-account credentials.");
const auth = new google.auth.JWT({
  email: clientEmail,
  key: privateKey,
  scopes: ["https://www.googleapis.com/auth/documents.readonly"],
});
const docs = google.docs({ version: "v1", auth });

async function inspect(name, environmentVariable) {
  const documentId = process.env[environmentVariable]?.trim();
  if (!documentId) return { name, error: `Missing ${environmentVariable}.` };
  const response = await docs.documents.get({
    documentId,
    suggestionsViewMode: "PREVIEW_WITHOUT_SUGGESTIONS",
  });
  const blocks = [];
  for (const element of response.data.body?.content ?? []) {
    const paragraph = element.paragraph;
    if (!paragraph) continue;
    const text = (paragraph.elements ?? [])
      .map((item) => item.textRun?.content ?? "")
      .join("")
      .replace(/\r/g, "")
      .replace(/\s+$/g, "");
    if (text.trim()) blocks.push({
      style: paragraph.paragraphStyle?.namedStyleType ?? null,
      text,
    });
  }
  return { name, title: response.data.title, blockCount: blocks.length, blocks: blocks.slice(0, 500) };
}

console.log(JSON.stringify({
  trips: await inspect("Trips", "GOOGLE_DOC_ID_ALL_VACATIONS"),
  skills: await inspect("Skills", "GOOGLE_DOC_ID_COOL_THINGS"),
  towels: await inspect("Towels", "GOOGLE_DOC_ID_MF_TOWELS"),
  songs: await inspect("Song of the Year", "GOOGLE_DOC_ID_MF_SONG_OF_YEAR"),
  races: await inspect("Races", "GOOGLE_DOC_ID_RACES"),
  lifts: await inspect("Lifts", "GOOGLE_DOC_ID_LIFTS"),
}, null, 2));
