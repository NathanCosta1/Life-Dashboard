import Link from "next/link";
import { loadSkillsLibrary } from "@/lib/skills/data";

export default async function SkillsPage() {
  const data = await loadSkillsLibrary();
  const longest = data.completed.find((item) => item.duration?.toLowerCase().includes("6 years")) ?? null;
  const shortest = data.completed.find((item) => item.duration === "2 days") ?? null;
  return (
    <main className="skills-page">
      <Link href="/misc" className="skills-back">← MISC</Link>
      <header className="skills-header"><div><p>Quest archive / cool things</p><h1>Skills</h1></div><div className="skills-seal"><strong>{data.completed.length}</strong><span>logged quests</span></div></header>
      {data.inProgress.length > 0 && <section className="skills-progress"><header><p>In progress</p><span>Active quests</span></header><div>{data.inProgress.map((item) => <article key={`${item.sourceOrder}-${item.name}`}><span>{String(item.sourceOrder).padStart(2,"0")}</span><div><h2>{item.name}</h2>{item.detail && <p>{item.detail}</p>}</div></article>)}</div></section>}
      <section className="skills-stats"><article><span>Longest quest</span><strong>{longest?.name ?? "Not listed"}</strong><small>{longest?.duration ?? "Duration not provided"}</small></article><article><span>Shortest quest</span><strong>{shortest?.name ?? "Not listed"}</strong><small>{shortest?.duration ?? "Duration not provided"}</small></article></section>
      <section className="skills-timeline"><header><p>Completed</p><span>Newest source entry shown first</span></header><ol>{[...data.completed].reverse().map((item) => <li key={`${item.sourceOrder}-${item.name}`}><span className="skills-node" /><div><h2>{item.name}</h2><dl>{item.before && <div><dt>Before</dt><dd>{item.before}</dd></div>}<div><dt>After</dt><dd>{item.after ?? "Recorded in source"}</dd></div>{item.duration && <div><dt>Duration</dt><dd>{item.duration}</dd></div>}</dl></div></li>)}</ol></section>
    </main>
  );
}
