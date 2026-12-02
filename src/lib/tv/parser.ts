import type { TvLibrary, TvShow } from "./types";

function yes(value: unknown): boolean | null {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (!normalized) return null;
  if (/^(y|yes|true)$/.test(normalized)) return true;
  if (/^(n|no|false)$/.test(normalized)) return false;
  return null;
}

export function parseTvLibrary(
  tabValues: Record<string, readonly (readonly string[])[]>,
): TvLibrary {
  const issues: TvLibrary["issues"] = [];
  const shows: TvShow[] = [];
  const readTab = (tab: string, shelf: TvShow["shelf"]) => {
    const rows = tabValues[tab] ?? [];
    const headers = (rows[0] ?? []).map((value) => value.trim().toLowerCase());
    const column = (name: string) => headers.findIndex((value) => value.replace(/\s+/g, " ") === name);
    for (let index = 1; index < rows.length; index += 1) {
      const row = rows[index] ?? [];
      if (row.every((value) => !String(value ?? "").trim())) continue;
      const nameIndex = column("name");
      const name = String(row[nameIndex] ?? "").trim();
      if (!name) {
        issues.push({ tab, rowNumber: index + 1, field: "Name", message: "Show name is missing." });
        continue;
      }
      const favoriteIndex = column("favorite?");
      const maddyIndex = column("with maddy?");
      const finishedIndex = column("completely finished?");
      const notesIndex = column("notes");
      const serviceIndex = headers.findIndex((header) => ["service", "streaming service", "platform"].includes(header.replace(/\s+/g, " ")));
      const favorite = shelf === "watched" ? yes(row[favoriteIndex]) === true : false;
      const sourceNotes = notesIndex >= 0 ? String(row[notesIndex] ?? "").trim() : "";
      shows.push({
        name,
        shelf,
        favorite,
        withMaddy: maddyIndex >= 0 ? yes(row[maddyIndex]) : null,
        finished: finishedIndex >= 0 ? yes(row[finishedIndex]) : null,
        notes: name.toLocaleLowerCase() === "survivor" && /^https?:\/\/\S+$/i.test(sourceNotes)
          ? null
          : sourceNotes || null,
        service: serviceIndex >= 0 ? String(row[serviceIndex] ?? "").trim() || null : null,
        sourceRow: index + 1,
      });
    }
  };
  readTab("Watched", "watched");
  readTab("To Watch", "to-watch");
  readTab("Nostalgia Shows", "nostalgia");
  const watched = shows.filter((show) => show.shelf === "watched");
  const toWatch = shows.filter((show) => show.shelf === "to-watch");
  const nostalgia = shows.filter((show) => show.shelf === "nostalgia");
  return {
    shows,
    watched,
    toWatch,
    favorites: watched.filter((show) => show.favorite),
    nostalgia,
    services: [...new Set(shows.flatMap((show) => show.service ? [show.service] : []))],
    issues,
  };
}
