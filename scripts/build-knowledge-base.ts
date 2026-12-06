import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { CERTIFICATES } from "../src/data/certificates.ts";
import { EDUCATION } from "../src/data/education.ts";
import { EXPERIENCE } from "../src/data/experience.ts";
import { PROJECTS_SHOWCASE } from "../src/data/projects.ts";
import { CATEGORIES, PRACTICES, SKILLS } from "../src/data/skills.ts";
import { PORTFOLIO_LINKS } from "../src/lib/ai/chat-contract.ts";
import type { ChatReference } from "../src/lib/ai/chat-contract.ts";
import type { KnowledgeBase, KnowledgeEntry, Language, Topic } from "../src/lib/ai/knowledge/types.ts";
import { cvPeriod, extractCv, professionalText } from "./portfolio-cv.ts";

const destination = new URL("../src/lib/ai/knowledge/knowledge-base.generated.json", import.meta.url);
const documents = [
  { id: "cv-en", label: "English CV", href: PORTFOLIO_LINKS.cvEn, language: "en" },
  { id: "cv-da", label: "Danish CV", href: PORTFOLIO_LINKS.cvDa, language: "da" },
] as const;

const key = (text: string) => text.normalize("NFKD").toLowerCase().replace(/ø/g, "o").replace(/æ/g, "ae").replace(/\p{M}|[^a-z0-9]/gu, "");

export async function buildKnowledgeBase(): Promise<KnowledgeBase> {
  const sources: ChatReference[] = [
    ...documents.map(({ id, label, href }) => ({ id, label, href })),
    { id: "work", label: "Work experience", href: "/work" },
    { id: "education", label: "Education", href: "/education" },
    { id: "projects", label: "Projects", href: PORTFOLIO_LINKS.projects },
    { id: "skills", label: "Skills", href: "/skills" },
    { id: "certificates", label: "Certificates", href: "/skills#certs-heading" },
    { id: "about", label: "About Philip", href: "/about" },
  ];
  const entries = new Map<string, KnowledgeEntry>();
  const periods = new Map<string, string>();
  const add = (topic: Topic, id: string, title: string, text: string[], sourceIds: string[] = [topic]) => {
    entries.set(id, { id, topic, title, canonical: { text: professionalText(text.join(" ")), sourceIds } });
  };
  for (const role of EXPERIENCE) {
    const id = `work-${role.id}`;
    periods.set(id, `${role.start}/${role.end}`);
    add("work", id, role.company, [
      `${role.title} at ${role.company}, ${role.start} to ${role.end} (${role.kind}).`, role.summary,
      ...role.highlights.map((text) => `${text}.`), `Technologies: ${role.tech.join(", ")}.`,
    ]);
  }
  for (const course of EDUCATION) {
    const id = `education-${course.id}`;
    periods.set(id, `${course.start}/${course.status === "in-progress" ? "ongoing" : course.end}`);
    add("education", id, course.institution, [
      `${course.degree}, ${course.institution}. ${course.status === "in-progress"
        ? `Ongoing since ${course.start}; expected end ${course.end}.`
        : `Completed: ${course.start} to ${course.end}.`}`,
      course.summary, ...course.highlights.map((text) => `${text}.`), `Focus: ${course.focus.join(", ")}.`,
    ]);
  }
  for (const project of PROJECTS_SHOWCASE) {
    const sourceIds = ["projects"];
    for (const link of project.links) {
      if (link.kind !== "github") continue;
      if (!/^https:\/\/github\.com\/[\w-]+\/[\w.-]+\/?$/.test(link.href)) throw new Error(`Unapproved GitHub reference: ${project.id}`);
      const id = `github-${link.href.split("/").filter(Boolean).slice(-2).join("--").toLowerCase().replace(/\./g, "-")}`;
      if (!sources.some((source) => source.id === id)) {
        sources.push({ id, label: `${project.title} · ${link.label === "Source" || link.label === "GitHub" ? "GitHub" : link.label}`, href: link.href });
      }
      sourceIds.push(id);
    }
    const id = `project-${project.id}`;
    const period = cvPeriod(project.period);
    if (period) periods.set(id, period);
    add("projects", id, project.title, [
      `${project.title}: ${project.type}. ${project.period}${project.status ? ` (${project.status})` : ""}.`,
      project.description, ...(project.highlights ?? []).map((text) => `${text}.`), `Technologies: ${project.tech.join(", ")}.`,
    ], sourceIds);
  }
  for (const category of CATEGORIES) {
    if (category.id === "homelab") continue;
    const skills = SKILLS.filter((skill) => skill.category === category.id);
    add("skills", `skills-${category.id}`, category.title, [category.description,
      ...(["core", "practical", "learning"] as const).flatMap((level) => {
        const names = skills.filter((skill) => skill.level === level).map((skill) => skill.name);
        return names.length ? [`${level}: ${names.join(", ")}.`] : [];
      }),
    ]);
  }
  add("skills", "skills-practices", "Software architecture and development practices", PRACTICES);
  for (const certificate of CERTIFICATES) {
    add("certificates", `certificate-${certificate.id}`, certificate.title, [
      `${certificate.title}, ${certificate.issuer} course completion, issued ${certificate.issued}.`,
      certificate.description, `Skills: ${certificate.skills.join(", ")}.`,
    ]);
  }

  const aliases: Record<string, string> = {
    lodsalgssystemtilfdf: "project-fdf-tickets", raffleticketsalessystemforfdf: "project-fdf-tickets",
    gamingcomputerstore: "project-shark-gaming",
    kogebusinesscollegedtu: "education-supplementary", kogehandelsskoledtu: "education-supplementary",
    ekerhvervsakademikobenhavn: "education-ek",
  };
  const extracted = await Promise.all(documents.map(async (doc) => ({
    ...doc, records: await extractCv(fileURLToPath(new URL(`../public${doc.href}`, import.meta.url)), doc.language),
  })));
  for (const doc of extracted) for (const row of doc.records) {
    const normalized = key(row.title);
    const named = [...entries.values()].find((entry) => {
      if (!row.period || row.topic !== entry.topic || !entry.canonical) return false;
      const title = key(entry.title);
      return normalized === title || (row.topic === "education" && title.slice(0, 7) === normalized.slice(0, 7));
    });
    const matchingPeriod = row.period && [...entries.values()].find((entry) =>
      entry.topic === row.topic && !entry.canonical && periods.get(entry.id) === row.period);
    const alias = normalized.startsWith("ekcopenhagenbusinessacademy") ? "education-ek" : aliases[normalized];
    const id = alias ?? named?.id ?? (matchingPeriod || undefined)?.id
      ?? `cv-${row.topic}${row.period ? `-${normalized}` : ""}`;
    let entry = entries.get(id);
    if (!entry) {
      entry = { id, topic: row.topic, title: row.title };
      entries.set(id, entry);
      if (row.period) periods.set(id, row.period);
    }
    const cv = entry.cv ??= {};
    if (cv[doc.language]) throw new Error(`Ambiguous CV entry: ${id} (${doc.language})`);
    cv[doc.language] = { text: row.text, sourceIds: [doc.id] };
  }

  for (const entry of entries.values()) {
    if (!entry.cv) continue;
    const versions = Object.entries(entry.cv) as [Language, NonNullable<KnowledgeEntry["canonical"]>][];
    const dates = versions.flatMap(([, evidence]) => {
      const period = cvPeriod(evidence.text);
      return period ? [{ period, source: evidence.sourceIds[0] }] : [];
    });
    if (entry.canonical && periods.has(entry.id)) dates.unshift({ period: periods.get(entry.id)!, source: entry.canonical.sourceIds[0] });
    if (new Set(dates.map(({ period }) => period)).size > 1) {
      const note = `Documented dates differ: ${dates.map(({ source, period }) => `${source} lists ${period.replace("/", " to ")}`).join("; ")}. State the discrepancy rather than choosing a date.`;
      for (const evidence of [entry.canonical, ...versions.map(([, evidence]) => evidence)]) {
        if (!evidence) continue;
        evidence.text += ` ${note}`;
        evidence.sourceIds = [...new Set([...evidence.sourceIds, ...dates.map(({ source }) => source)])];
      }
    }
  }
  return { sources, entries: [...entries.values()] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const knowledge = await buildKnowledgeBase();
  await writeFile(destination, `${JSON.stringify(knowledge, null, 2)}\n`);
  console.log(`Built portfolio knowledge: ${knowledge.entries.length} entries, ${knowledge.sources.length} sources.`);
}
