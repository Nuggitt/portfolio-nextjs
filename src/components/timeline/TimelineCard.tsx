import { ArrowUpRight, CalendarDays, Check, MapPin } from "lucide-react";
import { PROJECTS, type ProjectId } from "@/data/skills";

/** View model shared by the Education and Work timelines. */
export interface TimelineItem {
  id: string;
  title: string;
  organization: string;
  /** Monogram shown in the timeline node. */
  monogram: string;
  location: string;
  /** ISO months ("YYYY-MM"). */
  start: string;
  end: string;
  /** Visual emphasis: gradient node, frame and years. */
  highlight?: boolean;
  /** Still ongoing: green badge with a pulsing dot and a pinging node. */
  current?: boolean;
  badge?: string;
  /** Appended to the end date, e.g. " (expected)". */
  endSuffix?: string;
  /** Shown under the big years on desktop, before the duration. */
  asideNote?: string;
  summary: string;
  highlights: string[];
  tags: string[];
  tagsLabel: string;
  projects?: ProjectId[];
  projectsLabel?: string;
}

// en-US gives consistent 3-letter months ("Sep", not en-GB's "Sept").
const MONTH = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Inclusive month span, LinkedIn style: "2 yrs 10 mos". */
function duration(start: string, end: string) {
  const [sy, sm] = start.split("-").map(Number);
  const [ey, em] = end.split("-").map(Number);
  const months = (ey - sy) * 12 + (em - sm) + 1;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y && `${y} yr${y > 1 ? "s" : ""}`, m && `${m} mo${m > 1 ? "s" : ""}`]
    .filter(Boolean)
    .join(" ");
}

export default function TimelineCard({ item, index }: { item: TimelineItem; index: number }) {
  const side = index % 2 === 0 ? "left" : "right";
  const projects = (item.projects ?? []).map((id) => PROJECTS[id]);
  const startYear = item.start.slice(0, 4);
  const endYear = item.end.slice(0, 4);
  const span = duration(item.start, item.end);
  const headingId = `tl-${item.id}`;

  return (
    <li
      className={`tl-item tl-item--${side} group fade-up`}
      style={{ animationDelay: `${index * 120}ms` }}
    >
      {/* Rail node (centre column on desktop) */}
      <div className="tl-rail" aria-hidden>
        <span
          className={`tl-node ${item.highlight ? "tl-node--highlight" : ""} ${item.current ? "tl-node--live" : ""}`}
        >
          {item.monogram}
        </span>
      </div>

      {/* Opposite side on desktop: the years, big */}
      <div className="tl-aside" aria-hidden>
        <p className={`tl-years ${item.highlight ? "text-gradient" : ""}`}>
          {startYear === endYear ? startYear : `${startYear} – ${endYear}`}
        </p>
        <p className="tl-aside-sub">{item.asideNote ? `${item.asideNote} · ${span}` : span}</p>
      </div>

      <article
        className={`tl-card-wrap ${item.highlight ? "gradient-border" : ""}`}
        aria-labelledby={headingId}
      >
        <div className="tl-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={headingId} className="tl-title">
                {item.title}
              </h2>
              <p className="tl-org">{item.organization}</p>
            </div>
            {item.badge && (
              <span className={`tl-badge ${item.current ? "tl-badge--current" : ""}`}>
                {item.current && <span className="status-dot" aria-hidden />}
                {item.badge}
              </span>
            )}
          </div>

          <p className="tl-meta">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              <time dateTime={item.start}>
                {MONTH.format(new Date(`${item.start}-01T00:00:00Z`))}
              </time>{" "}
              –{" "}
              <time dateTime={item.end}>{MONTH.format(new Date(`${item.end}-01T00:00:00Z`))}</time>
              {item.endSuffix}
            </span>
            <span aria-hidden>·</span>
            <span>{span}</span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              {item.location}
            </span>
          </p>

          <p className="text-muted mt-4 text-sm leading-relaxed">{item.summary}</p>

          <ul className="mt-4 space-y-2">
            {item.highlights.map((h) => (
              <li key={h} className="tl-highlight">
                <Check className="tl-check" aria-hidden />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          <ul className="mt-5 flex flex-wrap gap-1.5" aria-label={item.tagsLabel}>
            {item.tags.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>

          {projects.length > 0 && (
            <div className="tl-projects">
              <p className="tl-projects-label">{item.projectsLabel ?? "Projects"}</p>
              <ul className="flex flex-wrap gap-2">
                {projects.map((p) => (
                  <li key={p.name}>
                    {"href" in p ? (
                      <a
                        href={p.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tl-project tl-project--link"
                      >
                        {p.name}
                        <ArrowUpRight className="h-3 w-3" aria-hidden />
                      </a>
                    ) : (
                      <span className="tl-project">{p.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </article>
    </li>
  );
}
