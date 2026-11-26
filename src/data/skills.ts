// Single source of truth for the Skills page.
//
// Add a technology: append one entry to `SKILLS` in the right category (array
// order = display order). Give it `priority` only if it belongs in the
// "Core Technologies" overview; lower numbers are shown first.
//
// Levels must stay honest:
//  - core:      primary technologies used across several projects/jobs
//  - practical: used in at least one concrete project, job or the homelab
//  - learning:  actively learning (EK coursework or own projects); never use
//               for technologies that only appear in planned projects

import type { ComponentType } from "react";
import {
  Activity,
  Bell,
  Bot,
  Boxes,
  Cog,
  Database,
  FileCode2,
  FlaskConical,
  KeyRound,
  Layers,
  LayoutDashboard,
  Percent,
  ScrollText,
  Search,
  ServerCog,
  Sparkles,
  Terminal,
  TestTubes,
  Workflow,
} from "lucide-react";
import {
  SiBlazor,
  SiBootstrap,
  SiClaude,
  SiCss3,
  SiCypress,
  SiDocker,
  SiDotnet,
  SiFlask,
  SiGit,
  SiGithub,
  SiGithubactions,
  SiGnubash,
  SiHtml5,
  SiHuggingface,
  SiJavascript,
  SiJetpackcompose,
  SiJsonwebtokens,
  SiKotlin,
  SiLinux,
  SiMake,
  SiMongodb,
  SiMysql,
  SiN8N,
  SiNeo4J,
  SiNextdotjs,
  SiNginxproxymanager,
  SiOllama,
  SiOpenai,
  SiPodman,
  SiPostman,
  SiPytest,
  SiPython,
  SiReact,
  SiSelenium,
  SiSonarqube,
  SiSwagger,
  SiTailscale,
  SiTailwindcss,
  SiTraefikproxy,
  SiTypescript,
  SiUptimekuma,
  SiVercel,
  SiVitest,
  SiVuedotjs,
  SiWireguard,
} from "react-icons/si";
import { DiMsqlServer } from "react-icons/di";
import {
  TbApi,
  TbBrandAzure,
  TbBrandCSharp,
  TbBrandPowershell,
  TbSql,
} from "react-icons/tb";
import { VscAzureDevops } from "react-icons/vsc";

export type SkillIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

export type ExperienceLevel = "core" | "practical" | "learning";

export type SkillCategoryId =
  | "languages"
  | "backend"
  | "frontend"
  | "databases"
  | "testing"
  | "devops"
  | "ai"
  | "homelab";

export interface Project {
  name: string;
  href?: string;
}

/** Projects/work a skill can point to. Links go to public repos or live sites. */
export const PROJECTS = {
  lisbergThreads: {
    name: "Lisberg Threads",
    href: "https://github.com/Nuggitt/LisbergThreads-live",
  },
  portfolio: {
    name: "Portfolio",
    href: "https://github.com/Nuggitt/portfolio-nextjs",
  },
  measureConverter: {
    name: "MeasureConverter",
    href: "https://github.com/Nuggitt/MeasureConverter",
  },
  planetQuiz: {
    name: "Planet Quiz (RAG)",
    href: "https://github.com/bzj55pnkxy-droid/planet-quiz",
  },
  heatWaves: { name: "HeatWaves", href: "https://github.com/Nuggitt/HeatWaves" },
  beerBasement: {
    name: "Beer Basement",
    href: "https://github.com/Nuggitt/BeerBasement",
  },
  fdfTickets: {
    name: "FDF Ticket System",
    href: "https://github.com/Nuggitt/LodSalgsSystemFDF",
  },
  sharkGaming: {
    name: "Shark Gaming",
    href: "https://github.com/Nuggitt/SharkGaming",
  },
  wowStatus: {
    name: "WoW Forever Status",
    href: "https://github.com/Nuggitt/wow-forever-status",
  },
  channelCrm: { name: "ChannelCRM (Beezy365)" },
  fellowmind: { name: "Fellowmind" },
} as const satisfies Record<string, Project>;

export type ProjectId = keyof typeof PROJECTS;

export interface Skill {
  name: string;
  category: SkillCategoryId;
  icon: SkillIcon;
  level: ExperienceLevel;
  /** "tool" (default) renders as a chip; "concept" as a method/practice tag. */
  kind?: "tool" | "concept";
  /** Set to feature the skill in Core Technologies (lower = earlier). */
  priority?: number;
  projects?: ProjectId[];
}

export interface SkillCategory {
  id: SkillCategoryId;
  title: string;
  description: string;
  /** Secondary categories are rendered more compactly at the end. */
  secondary?: boolean;
}

export const LEVELS: Record<
  ExperienceLevel,
  { label: string; short: string; description: string }
> = {
  core: {
    label: "Core Skills",
    short: "Core",
    description: "My primary technologies, used across several projects and jobs.",
  },
  practical: {
    label: "Practical Experience",
    short: "Practical",
    description: "Used in concrete projects, work or my homelab.",
  },
  learning: {
    label: "Currently Learning",
    short: "Learning",
    description: "Actively working with through my education or own projects.",
  },
};

export const CATEGORIES: SkillCategory[] = [
  {
    id: "languages",
    title: "Programming Languages",
    description: "C# for backend work, TypeScript/JavaScript on the web, SQL for data.",
  },
  {
    id: "backend",
    title: "Backend Development",
    description:
      "APIs and server-side logic in .NET with authentication, validation and data access.",
  },
  {
    id: "frontend",
    title: "Frontend Development",
    description: "Responsive user interfaces in React/Next.js, Blazor and Razor Pages.",
  },
  {
    id: "databases",
    title: "Databases & Data Management",
    description: "Relational, document, graph and vector databases, plus schema design and migrations.",
  },
  {
    id: "testing",
    title: "Software Quality & Testing",
    description: "Automated testing from unit to end-to-end, with static analysis and code coverage.",
  },
  {
    id: "devops",
    title: "DevOps & Cloud",
    description: "CI/CD pipelines, containers and deployments to Azure and self-hosted servers.",
  },
  {
    id: "ai",
    title: "AI & LLM Engineering",
    description: "AI integration with RAG, local and hosted LLMs, and AI-assisted development.",
  },
  {
    id: "homelab",
    title: "Infrastructure & Homelab",
    description:
      "Server administration, container infrastructure, monitoring, networking and automation at home.",
    secondary: true,
  },
];

export const PRACTICES: string[] = [
  "Object-Oriented Programming (OOP)",
  "SOLID Principles",
  "Clean Code",
  "Separation of Concerns",
  "Dependency Injection",
  "Design Patterns",
  "Agile Development",
  "Scrum",
  "Extreme Programming (XP)",
  "Version Control",
  "Software Architecture (UML)",
  "Authentication & Authorization",
];

export const SKILLS: Skill[] = [
  // ---- Programming Languages ----
  { name: "C#", category: "languages", icon: TbBrandCSharp, level: "core", priority: 1, projects: ["lisbergThreads", "measureConverter", "channelCrm", "heatWaves", "fdfTickets"] },
  { name: "TypeScript", category: "languages", icon: SiTypescript, level: "practical", priority: 4, projects: ["portfolio"] },
  { name: "JavaScript", category: "languages", icon: SiJavascript, level: "practical", projects: ["portfolio", "heatWaves", "wowStatus"] },
  { name: "SQL", category: "languages", icon: TbSql, level: "core", priority: 7, projects: ["lisbergThreads", "heatWaves", "fdfTickets", "channelCrm"] },
  { name: "Python", category: "languages", icon: SiPython, level: "practical", priority: 19, projects: ["planetQuiz", "heatWaves"] },
  { name: "HTML5", category: "languages", icon: SiHtml5, level: "practical", projects: ["portfolio", "heatWaves", "sharkGaming"] },
  { name: "CSS3", category: "languages", icon: SiCss3, level: "practical", projects: ["portfolio", "sharkGaming"] },
  { name: "Kotlin", category: "languages", icon: SiKotlin, level: "practical", projects: ["beerBasement"] },

  // ---- Backend Development ----
  { name: ".NET", category: "backend", icon: SiDotnet, level: "core", priority: 2, projects: ["lisbergThreads", "measureConverter", "channelCrm", "fellowmind"] },
  { name: "ASP.NET Core", category: "backend", icon: SiDotnet, level: "core", priority: 3, projects: ["lisbergThreads", "channelCrm", "heatWaves"] },
  { name: "ASP.NET Core Web API", category: "backend", icon: SiDotnet, level: "core", projects: ["lisbergThreads", "heatWaves", "channelCrm"] },
  { name: "Entity Framework Core", category: "backend", icon: Layers, level: "core", priority: 8, projects: ["lisbergThreads", "fdfTickets", "heatWaves"] },
  { name: "REST APIs", category: "backend", icon: TbApi, level: "core", priority: 9, projects: ["lisbergThreads", "heatWaves", "channelCrm"] },
  { name: "LINQ", category: "backend", icon: FileCode2, level: "practical", projects: ["lisbergThreads", "measureConverter"] },
  { name: "ASP.NET Core Identity", category: "backend", icon: KeyRound, level: "practical", projects: ["lisbergThreads"] },
  { name: "JWT Authentication", category: "backend", icon: SiJsonwebtokens, level: "practical", projects: ["lisbergThreads"] },
  { name: "MobilePay API", category: "backend", icon: TbApi, level: "practical", projects: ["lisbergThreads"] },
  { name: "Swagger / OpenAPI", category: "backend", icon: SiSwagger, level: "practical", projects: ["lisbergThreads"] },
  { name: "Flask", category: "backend", icon: SiFlask, level: "learning" },

  // ---- Frontend Development ----
  { name: "React", category: "frontend", icon: SiReact, level: "practical", priority: 5, projects: ["portfolio"] },
  { name: "Next.js", category: "frontend", icon: SiNextdotjs, level: "practical", priority: 6, projects: ["portfolio"] },
  { name: "Blazor", category: "frontend", icon: SiBlazor, level: "core", projects: ["lisbergThreads", "channelCrm"] },
  { name: "Tailwind CSS", category: "frontend", icon: SiTailwindcss, level: "practical", projects: ["portfolio"] },
  { name: "Bootstrap", category: "frontend", icon: SiBootstrap, level: "practical", projects: ["heatWaves", "fdfTickets", "sharkGaming"] },
  { name: "Vue.js", category: "frontend", icon: SiVuedotjs, level: "practical", projects: ["heatWaves"] },
  { name: "Jetpack Compose", category: "frontend", icon: SiJetpackcompose, level: "practical", projects: ["beerBasement"] },
  { name: "Razor Pages", category: "frontend", icon: SiDotnet, level: "practical", projects: ["fdfTickets", "sharkGaming"] },
  { name: "Syncfusion", category: "frontend", icon: LayoutDashboard, level: "practical", projects: ["channelCrm"] },

  // ---- Databases & Data Management ----
  { name: "Microsoft SQL Server", category: "databases", icon: DiMsqlServer, level: "core", projects: ["lisbergThreads", "fdfTickets", "heatWaves"] },
  { name: "ChromaDB", category: "databases", icon: Database, level: "practical", projects: ["planetQuiz"] },
  { name: "MySQL", category: "databases", icon: SiMysql, level: "learning" },
  { name: "MongoDB", category: "databases", icon: SiMongodb, level: "learning" },
  { name: "Neo4j", category: "databases", icon: SiNeo4J, level: "learning" },
  { name: "Relational Databases", category: "databases", icon: Database, level: "core", kind: "concept" },
  { name: "Database Design", category: "databases", icon: Database, level: "practical", kind: "concept" },
  { name: "ORM", category: "databases", icon: Database, level: "practical", kind: "concept" },
  { name: "Data Migration", category: "databases", icon: Database, level: "practical", kind: "concept" },
  { name: "Vector Databases", category: "databases", icon: Database, level: "practical", kind: "concept" },
  { name: "NoSQL", category: "databases", icon: Database, level: "learning", kind: "concept" },
  { name: "Graph Databases", category: "databases", icon: Database, level: "learning", kind: "concept" },

  // ---- Software Quality & Testing ----
  { name: "xUnit", category: "testing", icon: TestTubes, level: "practical", priority: 16, projects: ["measureConverter"] },
  { name: "Playwright", category: "testing", icon: FlaskConical, level: "learning", priority: 17 },
  { name: "SonarQube", category: "testing", icon: SiSonarqube, level: "practical", priority: 18, projects: ["measureConverter"] },
  { name: "Coverlet", category: "testing", icon: Percent, level: "practical", projects: ["measureConverter"] },
  { name: "Selenium", category: "testing", icon: SiSelenium, level: "practical", projects: ["heatWaves"] },
  { name: "Postman", category: "testing", icon: SiPostman, level: "practical" },
  { name: "Cypress", category: "testing", icon: SiCypress, level: "learning" },
  { name: "Vitest", category: "testing", icon: SiVitest, level: "learning" },
  { name: "Pytest", category: "testing", icon: SiPytest, level: "learning" },
  { name: "Newman", category: "testing", icon: SiPostman, level: "learning" },
  { name: "WebApplicationFactory", category: "testing", icon: TestTubes, level: "learning" },
  { name: "ReportGenerator", category: "testing", icon: ScrollText, level: "learning" },
  { name: "Automated Testing", category: "testing", icon: TestTubes, level: "practical", kind: "concept", priority: 15, projects: ["measureConverter", "heatWaves"] },
  { name: "Unit Testing", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },
  { name: "Integration Testing", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },
  { name: "End-to-End Testing", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },
  { name: "API Testing", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },
  { name: "Static Code Analysis", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },
  { name: "Code Coverage", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },
  { name: "Black-Box Testing", category: "testing", icon: TestTubes, level: "practical", kind: "concept" },

  // ---- DevOps & Cloud ----
  { name: "Git", category: "devops", icon: SiGit, level: "core", priority: 12, projects: ["lisbergThreads", "portfolio", "measureConverter"] },
  { name: "GitHub", category: "devops", icon: SiGithub, level: "core", projects: ["lisbergThreads", "portfolio", "measureConverter"] },
  { name: "GitHub Actions", category: "devops", icon: SiGithubactions, level: "practical", priority: 13, projects: ["lisbergThreads", "measureConverter", "wowStatus"] },
  { name: "Docker", category: "devops", icon: SiDocker, level: "practical", priority: 10 },
  { name: "Docker Compose", category: "devops", icon: SiDocker, level: "practical" },
  { name: "Microsoft Azure", category: "devops", icon: TbBrandAzure, level: "practical", priority: 11, projects: ["fellowmind", "heatWaves", "sharkGaming"] },
  { name: "Azure DevOps", category: "devops", icon: VscAzureDevops, level: "practical", projects: ["fellowmind"] },
  { name: "Microsoft Power Platform", category: "devops", icon: Workflow, level: "practical", projects: ["fellowmind"] },
  { name: "Linux", category: "devops", icon: SiLinux, level: "practical", projects: ["heatWaves"] },
  { name: "Vercel", category: "devops", icon: SiVercel, level: "practical", projects: ["portfolio"] },
  { name: "Podman", category: "devops", icon: SiPodman, level: "practical" },
  { name: "Traefik", category: "devops", icon: SiTraefikproxy, level: "practical" },
  { name: "Nginx Proxy Manager", category: "devops", icon: SiNginxproxymanager, level: "practical" },
  { name: "Tailscale", category: "devops", icon: SiTailscale, level: "practical" },
  { name: "Make / Makefile", category: "devops", icon: SiMake, level: "practical" },
  { name: "n8n", category: "devops", icon: SiN8N, level: "practical" },
  { name: "CI/CD", category: "devops", icon: Workflow, level: "practical", kind: "concept", priority: 14, projects: ["lisbergThreads", "measureConverter"] },
  { name: "Containerization", category: "devops", icon: Boxes, level: "practical", kind: "concept" },
  { name: "Deployment", category: "devops", icon: Boxes, level: "practical", kind: "concept" },
  { name: "Workflow Automation", category: "devops", icon: Boxes, level: "practical", kind: "concept" },
  { name: "Self-Hosting", category: "devops", icon: Boxes, level: "practical", kind: "concept" },
  { name: "Reverse Proxy", category: "devops", icon: Boxes, level: "practical", kind: "concept" },
  { name: "Infrastructure Management", category: "devops", icon: Boxes, level: "practical", kind: "concept" },
  { name: "Monitoring & Logging", category: "devops", icon: Boxes, level: "practical", kind: "concept" },

  // ---- AI & LLM Engineering ----
  { name: "Azure OpenAI", category: "ai", icon: TbBrandAzure, level: "practical", priority: 20, projects: ["channelCrm"] },
  { name: "Azure AI Search", category: "ai", icon: Search, level: "practical", projects: ["channelCrm"] },
  { name: "Ollama", category: "ai", icon: SiOllama, level: "practical", projects: ["planetQuiz"] },
  { name: "OpenAI API", category: "ai", icon: SiOpenai, level: "practical" },
  { name: "OpenAI Codex", category: "ai", icon: SiOpenai, level: "practical" },
  { name: "Claude", category: "ai", icon: SiClaude, level: "practical" },
  { name: "OpenCode", category: "ai", icon: Bot, level: "practical" },
  { name: "OpenHands", category: "ai", icon: Bot, level: "practical" },
  { name: "Pi.dev", category: "ai", icon: Bot, level: "practical" },
  { name: "Hugging Face", category: "ai", icon: SiHuggingface, level: "learning" },
  { name: "Retrieval-Augmented Generation (RAG)", category: "ai", icon: Sparkles, level: "practical", kind: "concept", priority: 21, projects: ["channelCrm", "planetQuiz"] },
  { name: "Cache-Augmented Generation (CAG)", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },
  { name: "Large Language Model Integration", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },
  { name: "Local LLM Deployment", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },
  { name: "Vector Search", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },
  { name: "AI-Assisted Software Development", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },
  { name: "AI Agents", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },
  { name: "Prompt Engineering", category: "ai", icon: Sparkles, level: "practical", kind: "concept" },

  // ---- Infrastructure & Homelab (secondary) ----
  { name: "Uptime Kuma", category: "homelab", icon: SiUptimekuma, level: "practical" },
  { name: "Beszel", category: "homelab", icon: Activity, level: "practical" },
  { name: "Dozzle", category: "homelab", icon: ScrollText, level: "practical" },
  { name: "Gotify", category: "homelab", icon: Bell, level: "practical" },
  { name: "Arcane", category: "homelab", icon: ServerCog, level: "practical" },
  { name: "OpenSSH", category: "homelab", icon: Terminal, level: "practical" },
  { name: "WireGuard", category: "homelab", icon: SiWireguard, level: "practical" },
  { name: "Bash", category: "homelab", icon: SiGnubash, level: "practical" },
  { name: "PowerShell", category: "homelab", icon: TbBrandPowershell, level: "practical", projects: ["wowStatus"] },
  { name: "systemd", category: "homelab", icon: Cog, level: "practical" },
];

/* ---------------------------------------------------------------- */
/* Derived views                                                      */
/* ---------------------------------------------------------------- */

const LEVEL_ORDER: Record<ExperienceLevel, number> = { core: 0, practical: 1, learning: 2 };

/** Featured skills for the Core Technologies overview, in priority order. */
export function getFeaturedSkills(): Skill[] {
  return SKILLS.filter((s) => s.priority !== undefined).sort(
    (a, b) => (a.priority ?? 0) - (b.priority ?? 0),
  );
}

/** Tools (strongest level first, data order within a level; sort is stable) and concepts of a category. */
export function getCategorySkills(id: SkillCategoryId) {
  const inCategory = SKILLS.filter((s) => s.category === id);
  const tools = inCategory
    .filter((s) => (s.kind ?? "tool") === "tool")
    .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  const concepts = inCategory.filter((s) => s.kind === "concept");
  return { tools, concepts };
}
