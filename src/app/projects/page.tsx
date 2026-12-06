import type { Metadata } from "next";
import FeaturedProject from "@/components/projects/FeaturedProject";
import ProjectCard from "@/components/projects/ProjectCard";
import { PROJECTS_SHOWCASE } from "@/data/projects";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Projects by Philip Mark Nielsen: the Lisberg Threads webshop in Blazor and ASP.NET Core with its Lisberg Studio Android admin app, this Next.js portfolio, a local RAG quiz, a tested .NET library and earlier .NET, Android and Vue.js projects.",
  alternates: { canonical: "/projects" },
};

const featured = PROJECTS_SHOWCASE.filter((p) => p.stage === "featured");
const current = PROJECTS_SHOWCASE.filter((p) => p.stage === "current");
const archive = PROJECTS_SHOWCASE.filter((p) => p.stage === "archive");

const built = PROJECTS_SHOWCASE.filter((p) => p.status !== "planned");
const firstYear = Math.min(
  ...PROJECTS_SHOWCASE.flatMap((p) => (p.period.match(/\d{4}/g) ?? []).map(Number)),
);
const STATS = [
  { value: built.length, label: "projects built" },
  { value: built.filter((p) => p.links.some((l) => l.kind === "live")).length, label: "live demos" },
  {
    value: new Set(PROJECTS_SHOWCASE.flatMap((p) => p.links.filter((l) => l.kind === "github").map((l) => l.href))).size,
    label: "repos on GitHub",
  },
  { value: firstYear, label: "building since" },
];

export default function ProjectsPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      <p className="eyebrow text-center">Projects</p>
      <h1 className="page-title mt-2">
        Things I&apos;ve <span className="text-gradient">built</span>
      </h1>
      <div className="title-accent" />
      <p className="text-muted mx-auto max-w-2xl text-center text-lg">
        From a live webshop with MobilePay to RAG experiments, tested .NET
        libraries and Android apps. Most projects are open source on GitHub.
      </p>

      <dl className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="pstat">
            <dt className="order-2 text-xs font-medium text-zinc-500">{s.label}</dt>
            <dd className="pstat-value">{s.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="featured-heading" className="mt-20">
        <p className="eyebrow">Featured</p>
        <h2 id="featured-heading" className="mt-2 mb-8 text-3xl font-semibold tracking-tight">
          Flagship project
        </h2>
        {featured.map((p) => (
          <FeaturedProject key={p.id} project={p} />
        ))}
      </section>

      <section aria-labelledby="current-heading" className="mt-20">
        <p className="eyebrow">Now</p>
        <h2 id="current-heading" className="mt-2 mb-8 text-3xl font-semibold tracking-tight">
          In progress &amp; up next
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {current.map((p) => (
            <ProjectCard key={p.id} project={p} large />
          ))}
        </div>
      </section>

      <section aria-labelledby="archive-heading" className="mt-20">
        <p className="eyebrow">Archive</p>
        <h2 id="archive-heading" className="mt-2 mb-8 text-3xl font-semibold tracking-tight">
          Earlier projects
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {archive.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>
    </main>
  );
}
