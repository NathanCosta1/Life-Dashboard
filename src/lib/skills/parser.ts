export type SkillBlock = { text: string };

export function getProgressDetail(blocks: readonly SkillBlock[], sourceIndex: number): string | null {
  const next = blocks[sourceIndex + 1]?.text.trim();
  return next && !next.endsWith(":") && next !== "Getting Over It" ? next : null;
}
