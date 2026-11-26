import type { Metadata } from "next";
import TimelineCard, { type TimelineItem } from "@/components/timeline/TimelineCard";
import { EDUCATION } from "@/data/education";

export const metadata: Metadata = {
  title: "Education",
  description:
    "Education of Philip Mark Nielsen: top-up bachelor in Software Development at EK København, AP Degree in Computer Science from Zealand, and a background in social education.",
  alternates: { canonical: "/education" },
};

const ITEMS: TimelineItem[] = EDUCATION.map((e) => {
  const current = e.status === "in-progress";
  return {
    id: e.id,
    title: e.degree,
    organization: e.institution,
    monogram: e.monogram,
    location: e.location,
    start: e.start,
    end: e.end,
    highlight: current,
    current,
    badge: current ? "In progress" : "Completed",
    endSuffix: current ? " (expected)" : undefined,
    asideNote: current ? "Expected graduation" : "Graduated",
    summary: e.summary,
    highlights: e.highlights,
    tags: e.focus,
    tagsLabel: "Focus areas",
    projects: e.projects,
    projectsLabel: "Projects from this programme",
  };
});

export default function EducationPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      <p className="eyebrow text-center">Learning</p>
      <h1 className="page-title mt-2">Education</h1>
      <div className="title-accent" />
      <p className="text-muted mx-auto max-w-2xl text-center text-lg">
        From social education to software development: an AP degree in Computer
        Science, and now a top-up bachelor in Software Development at{" "}
        <b>EK København</b>.
      </p>

      <ol className="tl-timeline">
        {ITEMS.map((item, i) => (
          <TimelineCard key={item.id} item={item} index={i} />
        ))}
      </ol>
    </main>
  );
}
