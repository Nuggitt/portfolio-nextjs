import { getCategorySkills, type SkillCategory } from "@/data/skills";
import SkillChip from "./SkillChip";

/** One category: technologies as chips (strongest level first) and methods as tags. */
export default function SkillCategoryCard({ category }: { category: SkillCategory }) {
  const { tools, concepts } = getCategorySkills(category.id);
  const headingId = `skills-${category.id}`;

  return (
    <section
      id={category.id}
      aria-labelledby={headingId}
      className={`card scroll-mt-24 !p-6 ${category.secondary ? "skill-category--secondary" : ""}`}
    >
      <h3 id={headingId} className="text-lg font-semibold">
        {category.title}
      </h3>
      <p className="text-muted mt-1 mb-5 text-sm">{category.description}</p>

      <ul className="flex flex-wrap gap-2" aria-label={`${category.title} technologies`}>
        {tools.map((skill) => (
          <SkillChip key={skill.name} skill={skill} />
        ))}
      </ul>

      {concepts.length > 0 && (
        <>
          <p className="mt-5 mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Methods & concepts
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {concepts.map((c) => (
              <li key={c.name} className="tag">
                {c.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
