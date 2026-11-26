import { LEVELS, type Skill } from "@/data/skills";

/** Technology chip: logo + real-text name + level marker (also announced to screen readers). */
export default function SkillChip({ skill }: { skill: Skill }) {
  const Icon = skill.icon;
  const level = LEVELS[skill.level].label;
  return (
    <li className={`skill-chip skill-chip--${skill.level}`} title={`${skill.name} · ${level}`}>
      <Icon className="skill-chip-icon" aria-hidden />
      <span className="skill-chip-name">{skill.name}</span>
      <span className={`level-dot level-dot--${skill.level}`} aria-hidden />
      <span className="sr-only">({level})</span>
    </li>
  );
}
