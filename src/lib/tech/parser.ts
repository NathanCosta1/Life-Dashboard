import type { TechItem } from "./types";

export function parseTechLibrary(rows: readonly (readonly string[])[]) {
  const headers = (rows[0] ?? []).map((value) => value.trim().toLowerCase());
  const column = (name: string) => headers.indexOf(name);
  const categoryIndex = column("category");
  const nameIndex = column("name");
  const gotIndex = column("got?");
  const priceIndex = column("price");
  const notesIndex = column("notes");
  const specsIndex = column("specs");
  const items: TechItem[] = [];
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index] ?? [];
    if (row.every((value) => !String(value ?? "").trim())) continue;
    const name = String(row[nameIndex] ?? "").trim();
    if (!name) continue;
    const got = String(row[gotIndex] ?? "").trim() || null;
    const rawPrice = String(row[priceIndex] ?? "").trim();
    const priceApproximate = rawPrice.includes("~") || rawPrice.toLowerCase().includes("about");
    const numeric = Number(rawPrice.replace(/[^0-9.]/g, ""));
    items.push({
      category: String(row[categoryIndex] ?? "").trim() || "Other",
      name,
      got,
      price: rawPrice && Number.isFinite(numeric) ? numeric : null,
      priceApproximate,
      notes: String(row[notesIndex] ?? "").trim() || null,
      specs: String(row[specsIndex] ?? "").trim() || null,
      wanted: !got,
    });
  }
  const owned = items.filter((item) => !item.wanted);
  const priced = owned.filter((item) => item.price !== null);
  return {
    items,
    owned,
    wanted: items.filter((item) => item.wanted),
    totalSpent: priced.reduce((sum, item) => sum + item!.price!, 0),
    approximate: priced.some((item) => item.priceApproximate),
  };
}
