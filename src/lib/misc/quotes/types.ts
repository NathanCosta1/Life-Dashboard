export type QuoteEntry = {
  id: string;
  text: string;
  foundWhere: string | null;
  explanation: string | null;
  notes: string | null;
  sourceRowNumber: number;
};

export type QuoteIssue = {
  tab: string;
  rowNumber: number;
  field: string;
  message: string;
};

export type QuotesLibrary = {
  quotes: QuoteEntry[];
  issues: QuoteIssue[];
};
