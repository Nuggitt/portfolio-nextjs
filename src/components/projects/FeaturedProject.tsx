import Image from "next/image";
import { Check } from "lucide-react";
import type { PortfolioProject } from "@/data/projects";
import ProjectLinks from "./ProjectLinks";

/** Big showcase for the featured project: framed screenshot + story. */
export default function FeaturedProject({ project }: { project: PortfolioProject }) {
  const live = project.links.find((l) => l.kind === "live");
  const liveHost = live?.href.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <article className="gradient-border" aria-labelledby={`featured-${project.id}`}>
      <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="order-2 lg:order-1">
          <div className="flex flex-wrap items-center gap-2">
            {project.status === "live" && (
              <span className="pcard-status pcard-status--live static">
                <span className="status-dot" aria-hidden />
                Live
              </span>
            )}
            <span className="pcard-meta">
              {project.period} · {project.type}
            </span>
          </div>
          <h3 id={`featured-${project.id}`} className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            {project.title}
          </h3>
          <p className="mt-1 text-lg font-medium text-indigo-600 dark:text-indigo-400">{project.tagline}</p>
          <p className="text-muted mt-4 leading-relaxed">{project.description}</p>

          {project.highlights && (
            <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {project.highlights.map((h) => (
                <li key={h} className="tl-highlight">
                  <Check className="tl-check" aria-hidden />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Technologies">
            {project.tech.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <ProjectLinks links={project.links} large />
          </div>
        </div>

        {project.image && (
          <a
            href={live?.href ?? project.links[0]?.href}
            target="_blank"
            rel="noopener noreferrer"
            className="browser-frame group order-1 block transition-transform duration-500 hover:-translate-y-1 hover:rotate-[0.4deg] lg:order-2"
            aria-label={`Open ${project.title}`}
          >
            <div className="browser-bar">
              <span />
              <span />
              <span />
              {liveHost && <p className="ml-3 truncate font-mono text-[11px] text-zinc-500">{liveHost}</p>}
            </div>
            <Image
              src={project.image}
              alt={`Screenshot of ${project.title}`}
              width={1440}
              height={900}
              sizes="(min-width: 1024px) 460px, 100vw"
              className="h-auto w-full"
            />
          </a>
        )}
      </div>
    </article>
  );
}
