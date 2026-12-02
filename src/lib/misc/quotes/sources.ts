export const quotesSource = {
  environmentVariable: "GOOGLE_SHEET_ID_QUOTES",
  tab: "Sheet1",
  maxRows: 2000,
  revalidateSeconds: 60 * 60,
} as const;

export function getQuotesSpreadsheetId(): string {
  const spreadsheetId = process.env[quotesSource.environmentVariable];
  if (!spreadsheetId?.trim()) {
    throw new Error(`Missing ${quotesSource.environmentVariable}.`);
  }
  return spreadsheetId;
}
