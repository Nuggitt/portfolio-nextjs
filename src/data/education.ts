// Education entries for the Education page, newest first.
// Dates are ISO months ("YYYY-MM"); `status` drives the badge and highlight.

import type { ProjectId } from "./skills";

export interface Education {
  id: string;
  institution: string;
  /** Monogram shown in the timeline node. */
  monogram: string;
  location: string;
  degree: string;
  start: string;
  end: string;
  status: "in-progress" | "completed";
  summary: string;
  highlights: string[];
  focus: string[];
  /** Projects built during the programme (see PROJECTS in skills.ts). */
  projects?: ProjectId[];
}

export const EDUCATION: Education[] = [
  {
    id: "ek",
    institution: "EK København (Copenhagen Business Academy)",
    monogram: "EK",
    location: "Copenhagen",
    degree: "Professional Bachelor's Degree (Top-up) in Software Development",
    start: "2026-08",
    end: "2028-01",
    status: "in-progress",
    summary:
      "Top-up bachelor building on my AP degree, with a strong focus on software quality, databases, DevOps and AI. The programme concludes with an internship and a bachelor project.",
    highlights: [
      "Automated testing and quality assurance with xUnit, Playwright, Cypress, Postman and SonarQube",
      "Database modelling and migration with MySQL, MongoDB and Neo4j",
      "Docker, CI/CD and GitHub Actions in cross-platform development environments",
      "LLMs, RAG, vector databases and AI-assisted software development",
    ],
    focus: [
      "Test Design",
      "Static Code Analysis",
      "Code Coverage",
      "NoSQL & Graph Databases",
      "CI/CD",
      "LLMs & RAG",
    ],
    projects: ["measureConverter", "planetQuiz"],
  },
  {
    id: "zealand",
    institution: "Zealand Academy of Technologies and Business",
    monogram: "Z",
    location: "Roskilde",
    degree: "AP Degree in Computer Science",
    start: "2022-09",
    end: "2025-06",
    status: "completed",
    summary:
      "Software development with C#/.NET, SQL and web technologies, learned through semester projects in agile teams using Scrum and Extreme Programming.",
    highlights: [
      "CRUD applications in C# with Razor Pages, Blazor and Vue.js, integrated through REST APIs",
      "Internship and final project at ChannelCRM (Beezy365): a time-tracking module in Blazor and AI features using RAG and CAG",
      "Mobile development in Kotlin with Jetpack Compose, and Python on a Raspberry Pi",
      "Cloud deployment of projects to Microsoft Azure",
    ],
    focus: ["C#", ".NET", "Blazor", "Razor Pages", "SQL", "REST APIs", "Vue.js", "Scrum & XP"],
    projects: ["channelCrm", "beerBasement", "heatWaves", "fdfTickets", "sharkGaming"],
  },
  {
    id: "ucc",
    institution: "UCC Frøbel",
    monogram: "UCC",
    location: "Copenhagen",
    degree: "Professional Bachelor's Degree in Social Education",
    start: "2013-02",
    end: "2016-08",
    status: "completed",
    summary:
      "Educational theory, child development and social pedagogy, with hands-on teaching experience. It shaped how I communicate, explain complex topics and work with people.",
    highlights: [
      "Specialised in media pedagogy and digital literacy",
      "IT coordinator for the after-school programme (SFO): digital tools, support and technology in learning activities",
    ],
    focus: ["Media Pedagogy", "Digital Literacy", "Communication", "Teaching"],
  },
];
