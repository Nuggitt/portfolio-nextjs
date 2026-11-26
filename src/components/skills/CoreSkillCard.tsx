import { LEVELS, PROJECTS, type Skill } from "@/data/skills";

/** Featured skill in the Core Technologies overview, linked to the projects it was used in. */
export default function CoreSkillCard({
  skill,
  categoryTitle,
}: {
  skill: Skill;
  categoryTitle: string;
}) {
  const Icon = skill.icon;
  const projects = (skill.projects ?? []).map((id) => PROJECTS[id]);

  return (
    <li className="core-card">
      <div className="flex items-start gap-3">
        <span className="core-card-icon">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="core-card-title">{skill.name}</h3>
          <p className="text-xs text-zinc-500">{categoryTitle}</p>
        </div>
        <span
          className={`level-badge level-badge--${skill.level}`}
          title={LEVELS[skill.level].label}
        >
          {LEVELS[skill.level].short}
          <span className="sr-only"> ({LEVELS[skill.level].label})</span>
        </span>
      </div>
      {projects.length > 0 && (
        <p className="core-card-projects">
          <span className="text-zinc-500">Used in </span>
          {projects.map((p, i) => (
            <span key={p.name}>
              {i > 0 && ", "}
              {"href" in p ? (
                <a href={p.href} target="_blank" rel="noopener noreferrer" className="core-card-link">
                  {p.name}
                </a>
              ) : (
                p.name
              )}
            </span>
          ))}
        </p>
      )}
    </li>
  );
}
