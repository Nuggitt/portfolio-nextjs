import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Camera,
  Check,
  CircuitBoard,
  Gamepad2,
  Github,
  GraduationCap,
  Hammer,
  Heart,
  Languages,
  Linkedin,
  MapPin,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Trees,
  Users,
} from "lucide-react";
import ResumeMenuInline from "@/components/resumeMenuInline";
import { getFeaturedSkills } from "@/data/skills";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Philip Mark Nielsen: software developer in Denmark with an AP degree in Computer Science, studying Software Development at EK København. From social education and IT support to full-stack .NET and React development.",
  alternates: { canonical: "/about" },
};

const FACTS = [
  { Icon: MapPin, label: "Albertslund, Denmark" },
  { Icon: GraduationCap, label: "PBA Software Development, EK København" },
  { Icon: Briefcase, label: "Previously Fellowmind and Beezy365" },
  { Icon: Languages, label: "Danish (native), English (fluent)" },
];

const JOURNEY = [
  {
    year: "2016",
    title: "Social educator",
    text: "Professional bachelor from UCC Frøbel, then media pedagogy and IT responsibility at SFO Skovvang.",
  },
  {
    year: "2020",
    title: "IT assistant",
    text: "Daily IT support, digital media and exam equipment at Herlev Ungdomsskole.",
  },
  {
    year: "2022",
    title: "Into tech",
    text: "Production technician at Biometric Solutions while starting the AP degree in Computer Science.",
  },
  {
    year: "2025",
    title: "Developer",
    text: "Graduated, built Blazor and RAG features at Beezy365 and joined Fellowmind as consultant.",
  },
  {
    year: "2026",
    title: "Leveling up",
    text: "Top-up bachelor in Software Development at EK København, with a focus on quality and AI.",
  },
];

const VALUES = [
  {
    Icon: ShieldCheck,
    title: "Quality first",
    text: "Automated tests, static analysis and code coverage are part of done, not an afterthought.",
  },
  {
    Icon: MessagesSquare,
    title: "Clear communication",
    text: "Years of teaching taught me to listen first and explain complex topics simply.",
  },
  {
    Icon: Sparkles,
    title: "Always curious",
    text: "From my homelab to local LLMs and RAG, I learn best by building things.",
  },
  {
    Icon: Users,
    title: "Better together",
    text: "Open-minded and reflective: I see mistakes as lessons and enjoy sharing knowledge in the team.",
  },
];

const BUILD_STEPS = [
  "Planning and defining scope",
  "Designing UI and user flows",
  "Building features iteratively",
  "Testing and gathering feedback",
  "Deploying and continuous improvement",
];
const CURRENT_STEP = 4;

const INTERESTS = [
  { Icon: Gamepad2, label: "Gaming & hardware" },
  { Icon: CircuitBoard, label: "Soldering & electronics" },
  { Icon: Trees, label: "Outdoors & nature" },
  { Icon: Camera, label: "Northern Lights photography" },
  { Icon: Hammer, label: "Crafts & DIY" },
  { Icon: Heart, label: "Time with my wife and children" },
];

const TECH = getFeaturedSkills().filter((s) => (s.kind ?? "tool") === "tool");

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      {/* HERO */}
      <section className="grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-14">
        <div className="fade-up mx-auto flex flex-col items-center md:mx-0">
          <div className="about-portrait">
            <Image
              src="/images/20200713_102544 5.jpg"
              alt="Portrait of Philip"
              width={448}
              height={597}
              sizes="224px"
              className="about-portrait-img"
              priority
            />
          </div>
          <ul className="mt-8 space-y-2.5">
            {FACTS.map(({ Icon, label }) => (
              <li key={label} className="about-fact">
                <Icon className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="fade-up text-center md:text-left" style={{ animationDelay: "120ms" }}>
          <p className="eyebrow">About me</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.1]">
            From teaching kids to <span className="text-gradient">building software</span>
          </h1>
          <div className="text-muted mt-6 space-y-4 text-lg leading-relaxed">
            <p>
              I&apos;m Philip, a software developer from Denmark with an AP degree in
              Computer Science, now taking a top-up bachelor in Software Development at{" "}
              <b>EK København</b>. I work across full-stack and backend development with{" "}
              <b>C#</b>, <b>.NET</b>, <b>Blazor</b>, <b>React</b> and <b>Next.js</b>.
            </p>
            <p>
              Before tech, I trained as a social educator and spent years teaching kids
              digital skills. That background still shapes how I work: I explain complex
              topics clearly, listen to the people I build for and enjoy sharing what I learn.
            </p>
            <p>
              I care about quality, from unit and integration tests to static analysis, and I
              deliver in agile teams with Scrum and XP. In my spare time I run a homelab for
              server administration, networking, self-hosting and automation.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            <Link href="/contact" className="btn-primary btn-lg">
              Get in touch
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <ResumeMenuInline className="btn-outline btn-lg" />
            <a
              href="https://www.linkedin.com/in/phni"
              target="_blank"
              rel="noopener noreferrer"
              className="icon-btn"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <Linkedin className="h-4 w-4" aria-hidden />
            </a>
            <a
              href="https://github.com/Nuggitt"
              target="_blank"
              rel="noopener noreferrer"
              className="icon-btn"
              aria-label="GitHub"
              title="GitHub"
            >
              <Github className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {/* JOURNEY */}
      <section aria-labelledby="journey-heading" className="mt-24">
        <p className="eyebrow text-center">My journey</p>
        <h2 id="journey-heading" className="mt-2 mb-12 text-center text-3xl font-semibold tracking-tight">
          How I got here
        </h2>
        <ol className="journey">
          {JOURNEY.map((step, i) => (
            <li key={step.year} className={`journey-step ${i === JOURNEY.length - 1 ? "journey-step--now" : ""}`}>
              <span className="journey-year">{step.year}</span>
              <h3 className="mt-1 font-semibold lg:mt-4">{step.title}</h3>
              <p className="text-muted mt-1 text-sm leading-relaxed">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/work" className="btn-outline">
            Full experience
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/education" className="btn-outline">
            Education
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* VALUES */}
      <section aria-labelledby="values-heading" className="mt-24">
        <p className="eyebrow text-center">Values</p>
        <h2 id="values-heading" className="mt-2 mb-10 text-center text-3xl font-semibold tracking-tight">
          How I work
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2">
          {VALUES.map(({ Icon, title, text }) => (
            <li key={title} className="card card-hover !p-6">
              <span className="icon-tile">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="card-title-md">{title}</h3>
              <p className="text-muted text-sm leading-relaxed">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* CURRENTLY BUILDING */}
      <section aria-labelledby="building-heading" className="mt-24">
        <p className="eyebrow text-center">Currently building</p>
        <h2 id="building-heading" className="mt-2 mb-10 text-center text-3xl font-semibold tracking-tight">
          Lisberg Threads
        </h2>
        <div className="gradient-border">
          <div className="grid gap-10 p-6 sm:p-10 md:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-muted leading-relaxed">
                A live webshop for Ester&apos;s handmade clothing, built with{" "}
                <b>Blazor WebAssembly</b>, <b>ASP.NET Core</b>, <b>C#</b> and <b>SQL Server</b>.
                Customers browse products, check out as guests or with an account and pay with{" "}
                <b>MobilePay</b>, while admins manage products, customers, orders and stock.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <a href="https://lisbergthreads.dk/" target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Visit live site
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </a>
                <a
                  href="https://github.com/Nuggitt/LisbergThreads-live"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline"
                >
                  <Github className="h-4 w-4" aria-hidden />
                  Source
                </a>
                <Link href="/projects" className="btn-outline">
                  All projects
                </Link>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-sm font-semibold tracking-wider text-zinc-500 uppercase">
                Development progress
              </h3>
              <ol className="progress-list">
                {BUILD_STEPS.map((label, i) => {
                  const state = i < CURRENT_STEP ? "done" : i === CURRENT_STEP ? "current" : "todo";
                  return (
                    <li key={label} className={`progress-item progress-item--${state}`}>
                      <span className="progress-marker" aria-hidden>
                        {state === "done" && <Check className="h-3 w-3" />}
                      </span>
                      <span className="progress-label">
                        {label}
                        {state === "current" && <span className="progress-badge">Current</span>}
                        <span className="sr-only">
                          {state === "done" ? " (done)" : state === "current" ? " (current)" : ""}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* INTERESTS */}
      <section aria-labelledby="interests-heading" className="mt-24">
        <p className="eyebrow text-center">Outside of work</p>
        <h2 id="interests-heading" className="mt-2 mb-10 text-center text-3xl font-semibold tracking-tight">
          When I&apos;m not coding
        </h2>
        <ul className="mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
          {INTERESTS.map(({ Icon, label }) => (
            <li key={label} className="interest">
              <span className="interest-icon">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-sm font-medium">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* TECH */}
      <section aria-labelledby="tech-heading" className="mt-24">
        <p id="tech-heading" className="eyebrow mb-6 text-center">
          Tech I work with
        </p>
        <div className="scroll-container group" style={{ ["--marquee-speed" as string]: "60s" }}>
          <ul className="scroll-track">
            {[...TECH, ...TECH].map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={`${s.name}-${i}`} className="badge" aria-hidden={i >= TECH.length ? true : undefined}>
                  <Icon className="h-4 w-4 text-indigo-500 dark:text-indigo-300" aria-hidden />
                  {s.name}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mt-8 text-center">
          <Link href="/skills" className="link-inline mt-0 inline-flex items-center gap-1">
            See all skills
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </main>
  );
}
