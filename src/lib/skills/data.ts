import { loadGoogleDocument } from "@/lib/google-doc";
import { getProgressDetail } from "./parser";

export async function loadSkillsLibrary() {
  const loader = loadGoogleDocument("GOOGLE_DOC_ID_COOL_THINGS", "cool-things-v1");
  const doc = await loader();
  const completed: Array<{ name: string; before: string | null; after: string | null; duration: string | null; year: number | null; sourceOrder: number }> = [];
  const inProgress: Array<{ name: string; detail: string | null; sourceOrder: number }> = [];
  let inSkills = false;
  let current: (typeof completed)[number] | null = null;
  for (let index = 0; index < doc.blocks.length; index += 1) {
    const block = doc.blocks[index];
    const text = block.text.trim();
    if (block.style === "HEADING_1" && text === "Skills") {
      inSkills = true;
      continue;
    }
    if (inSkills && block.style === "HEADING_1" && text !== "Skills") {
      inSkills = false;
    }
    if (!inSkills) continue;
    if (text.endsWith(":") || text === "Getting Over It") {
      if (current) completed.push(current);
      const name = text.replace(/:$/, "").trim();
      current = { name, before: null, after: null, duration: null, year: null, sourceOrder: index };
      continue;
    }
    if (!current) continue;
    if (!current.duration && /^(?:\d+\s+(?:day|days|month|months|year|years)(?:\s*,.*)?)/i.test(text)) {
      current.duration = text;
      continue;
    }
    if (/^Before\b/i.test(text)) current.before = text.replace(/^Before\s*(?:\([^)]+\))?\s*/i, "").trim() || text;
    if (/^After\b/i.test(text)) {
      current.after = text.replace(/^After\s*(?:\([^)]+\))?\s*/i, "").trim() || text;
      const dateYear = text.match(/\/(\d{4})\)|\/(\d{2})\)$/);
      if (dateYear) current.year = Number(dateYear[1] ?? `20${dateYear[2]}`);
      const yearOnly = text.match(/\b(20\d{2}|19\d{2})\b/);
      if (yearOnly) current.year = Number(yearOnly[1]);
    }
  }
  if (current) completed.push(current);
  const inProgressNames = ["Front Split", "LeetCode", "Spinning a Basketball on One Finger (LEFT HAND)", "Handstand", "Around the World", "Dead Hang"];
  for (const name of inProgressNames) {
    if (doc.blocks.some((block) => block.text.includes(name))) {
      const blockIndex = doc.blocks.findIndex((block) => block.text.includes(name));
      const detail = getProgressDetail(doc.blocks, blockIndex);
      inProgress.push({ name: name.replace(/\s*\(.*\)$/, ""), detail, sourceOrder: blockIndex });
    }
  }
  const normalizedProgress = new Set(inProgressNames.map((name) => name.toLowerCase()));
  const filteredCompleted = completed.filter((item) => {
    const normalized = item.name.toLocaleLowerCase();
    return ![...normalizedProgress].some((name) => normalized.includes(name) || name.includes(normalized));
  });
  return { completed: filteredCompleted, inProgress, title: doc.title, dataSource: "Google Doc" };
}
