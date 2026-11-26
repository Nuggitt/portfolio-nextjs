import type { Metadata } from "next";
import TimelineCard, { type TimelineItem } from "@/components/timeline/TimelineCard";
import { EXPERIENCE } from "@/data/experience";

export const metadata: Metadata = {
  title: "Experience",
  description:
    "Work experience of Philip Mark Nielsen: application management consultant at Fellowmind (.NET/C# and Microsoft Power Platform), full-stack developer intern at Beezy365, and earlier roles in hardware, IT support and education.",
  alternates: { canonical: "/work" },
};

const ITEMS: TimelineItem[] = EXPERIENCE.map((x) => ({
  id: x.id,
  title: x.title,
  organization: x.company,
  monogram: x.monogram,
  location: x.location,
  start: x.start,
  end: x.end,
  highlight: x.developer,
  badge: x.kind,
  asideNote: x.company,
  summary: x.summary,
  highlights: x.highlights,
  tags: x.tech,
  tagsLabel: "Technologies and skills",
}));

export default function WorkPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      <p className="eyebrow text-center">Career</p>
      <h1 className="page-title mt-2">Experience</h1>
      <div className="title-accent" />
      <p className="text-muted mx-auto max-w-2xl text-center text-lg">
        From education and IT support to hardware and software: consulting on{" "}
        <b>.NET/C#</b> and the <b>Microsoft Power Platform</b> at Fellowmind, and
        full-stack development with <b>Blazor</b> and AI at Beezy365.
      </p>

      <ol className="tl-timeline">
        {ITEMS.map((item, i) => (
          <TimelineCard key={item.id} item={item} index={i} />
        ))}
      </ol>
    </main>
  );
}
