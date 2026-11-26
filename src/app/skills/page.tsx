import type { Metadata } from "next";
import Certificates from "@/components/skills/Certificates";
import CoreSkillCard from "@/components/skills/CoreSkillCard";
import SkillCategoryCard from "@/components/skills/SkillCategoryCard";
import {
  CATEGORIES,
  LEVELS,
  PRACTICES,
  getFeaturedSkills,
  type ExperienceLevel,
} from "@/data/skills";

export const metadata: Metadata = {
  title: "Skills & Technologies",
  description:
    "Skills of Philip Mark Nielsen, Software Developer: full-stack and backend development with C#, .NET, ASP.NET Core, React and Next.js, plus software quality, automated testing, DevOps and AI integration.",
  alternates: { canonical: "/skills" },
};

export default function SkillsPage() {
  const categoryTitle = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.title]));
  const primary = CATEGORIES.filter((c) => !c.secondary);
  const secondary = CATEGORIES.filter((c) => c.secondary);

  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      <p className="eyebrow text-center">Skills</p>
      <h1 className="page-title mt-2">Skills & Technologies</h1>
      <div className="title-accent" />

      <p className="text-muted mx-auto max-w-3xl text-center text-lg">
        I&apos;m a Software Developer with an AP degree in Computer Science, now
        taking a top-up bachelor in Software Development. I work across
        full-stack and backend development with <b>C#</b>, <b>.NET</b> and{" "}
        <b>React/Next.js</b>, and I care about software quality, automated
        testing, DevOps and practical AI integration.
      </p>

      {/* Level legend */}
      <ul className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-3" aria-label="Experience levels">
        {(Object.keys(LEVELS) as ExperienceLevel[]).map((level) => (
          <li key={level} className="level-legend">
            <span className={`level-dot level-dot--${level} mt-1.5`} aria-hidden />
            <span>
              <span className="block text-sm font-semibold text-zinc-900 dark:text-white">
                {LEVELS[level].label}
              </span>
              <span className="text-xs text-zinc-500">{LEVELS[level].description}</span>
            </span>
          </li>
        ))}
      </ul>

      {/* Category jump links */}
      <nav aria-label="Skill categories" className="mt-8 flex flex-wrap justify-center gap-1.5">
        {CATEGORIES.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="nav-link border border-zinc-200 dark:border-white/10">
            {c.title}
          </a>
        ))}
      </nav>

      {/* Core Technologies: always visible, recruiter overview */}
      <section aria-labelledby="core-heading" className="mt-16">
        <h2 id="core-heading" className="section-heading">
          Core Technologies
        </h2>
        <div className="title-accent-left" />
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {getFeaturedSkills().map((skill) => (
            <CoreSkillCard
              key={skill.name}
              skill={skill}
              categoryTitle={categoryTitle[skill.category]}
            />
          ))}
        </ul>
      </section>

      {/* All skills by category */}
      <section aria-labelledby="categories-heading" className="mt-20">
        <h2 id="categories-heading" className="section-heading">
          Skills by Category
        </h2>
        <div className="title-accent-left" />
        <div className="grid gap-6 lg:grid-cols-2">
          {primary.map((category) => (
            <SkillCategoryCard key={category.id} category={category} />
          ))}
        </div>
      </section>

      {/* Principles & practices */}
      <section aria-labelledby="practices-heading" className="mt-20">
        <h2 id="practices-heading" className="section-heading">
          Development Principles & Practices
        </h2>
        <div className="title-accent-left" />
        <ul className="flex flex-wrap gap-2">
          {PRACTICES.map((p) => (
            <li key={p} className="badge">
              {p}
            </li>
          ))}
        </ul>
      </section>

      {/* Secondary: homelab */}
      {secondary.length > 0 && (
        <section aria-label="Additional experience" className="mt-20 grid gap-6">
          {secondary.map((category) => (
            <SkillCategoryCard key={category.id} category={category} />
          ))}
        </section>
      )}

      {/* Courses & certifications */}
      <section aria-labelledby="certs-heading" className="mt-20">
        <h2 id="certs-heading" className="section-heading">
          Courses & Certifications
        </h2>
        <div className="title-accent-left" />
        <Certificates />
      </section>
    </main>
  );
}
