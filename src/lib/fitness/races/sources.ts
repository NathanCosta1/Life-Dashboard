export const racesSource = {
  environmentVariable: "GOOGLE_DOC_ID_RACES",
  tab: "Races Doc",
  maxRows: 1000,
  revalidateSeconds: 60 * 60,
} as const;

export function getRacesDocumentId(): string {
  const documentId = process.env[racesSource.environmentVariable];
  if (!documentId?.trim()) {
    throw new Error(`Missing ${racesSource.environmentVariable}.`);
  }
  return documentId;
}
