import { ArrowUpRight, Braces, Github } from "lucide-react";
import type { ProjectLink } from "@/data/projects";

const ICON = { github: Github, live: ArrowUpRight, api: Braces };

/** Link buttons for a project; the first live link is the primary action. */
export default function ProjectLinks({ links, large = false }: { links: ProjectLink[]; large?: boolean }) {
  const primary = links.find((l) => l.kind === "live");

  return (
    <ul className="flex flex-wrap gap-2">
      {links.map((link) => {
        const Icon = ICON[link.kind];
        return (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${link === primary ? "btn-primary" : "btn-outline"} ${large ? "btn-lg" : ""}`}
            >
              {link.kind === "github" && <Icon className="h-4 w-4" aria-hidden />}
              {link.label}
              {link.kind !== "github" && <Icon className="h-4 w-4" aria-hidden />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
