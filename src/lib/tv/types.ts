export type TvShow = {
  name: string;
  shelf: "watched" | "to-watch" | "nostalgia";
  favorite: boolean;
  withMaddy: boolean | null;
  finished: boolean | null;
  notes: string | null;
  service: string | null;
  sourceRow: number;
};

export type TvLibrary = {
  shows: TvShow[];
  watched: TvShow[];
  toWatch: TvShow[];
  favorites: TvShow[];
  nostalgia: TvShow[];
  services: string[];
  issues: Array<{ tab: string; rowNumber: number; field: string; message: string }>;
};
