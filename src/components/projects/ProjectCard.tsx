import Image from "next/image";
import { Code2 } from "lucide-react";
import type { PortfolioProject } from "@/data/projects";
import ProjectLinks from "./ProjectLinks";

const MAX_TAGS = 6;

/** Project card with screenshot (or designed cover), meta, tags and links. */
export default function ProjectCard({ project, large = false }: { project: PortfolioProject; large?: boolean }) {
  const Icon = project.icon ?? Code2;
  const shown = project.tech.slice(0, MAX_TAGS);
  const hidden = project.tech.slice(MAX_TAGS);
  const headingId = `project-${project.id}`;

  return (
    <article className="pcard group" aria-labelledby={headingId}>
      <div className={`pcard-media ${large ? "aspect-[16/9]" : "aspect-[16/10]"}`}>
        {project.image ? (
          <Image
            src={project.image}
            alt={`Screenshot of ${project.title}`}
            fill
            sizes={large ? "(min-width: 1024px) 480px, 100vw" : "(min-width: 1024px) 320px, (min-width: 640px) 50vw, 100vw"}
            className="pcard-img"
          />
        ) : (
          <div className="pcard-cover" aria-hidden>
            <span className="pcard-cover-icon">
              <Icon className="h-8 w-8" />
            </span>
            <span className="pcard-cover-title">{project.title}</span>
          </div>
        )}
        {project.status && (
          <span className={`pcard-status pcard-status--${project.status}`}>
            {project.status === "live" && <span className="status-dot" aria-hidden />}
            {project.status === "live" ? "Live" : "Planned"}
          </span>
        )}
      </div>

      <div className="pcard-body">
        <p className="pcard-meta">
          <span>{project.period}</span>
          <span aria-hidden>·</span>
          <span>{project.type}</span>
        </p>
        <h3 id={headingId} className={`pcard-title ${large ? "sm:text-xl" : ""}`}>
          {project.title}
        </h3>
        <p className="pcard-tagline">{project.tagline}</p>
        <p className={`text-muted mt-3 text-sm leading-relaxed ${large ? "" : "line-clamp-4"}`}>
          {project.description}
        </p>

        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
          {shown.map((t) => (
            <li key={t} className="tag">
              {t}
            </li>
          ))}
          {hidden.length > 0 && (
            <li className="tag pcard-more" title={hidden.join(", ")}>
              +{hidden.length} more
              <span className="sr-only">: {hidden.join(", ")}</span>
            </li>
          )}
        </ul>

        {project.links.length > 0 && (
          <div className="mt-auto pt-5">
            <ProjectLinks links={project.links} />
          </div>
        )}
      </div>
    </article>
  );
}
