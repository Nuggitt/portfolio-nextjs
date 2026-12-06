// app/page.js (Next.js App Router)
// Home: Hero, Featured project, Highlights, Tech marquee and CTA

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
} from "lucide-react";
import ResumeMenuInline from "@/components/resumeMenuInline";
import HeroAvatar from "@/components/heroAvatar";
import AskPhilipAI from "@/components/askPhilipAI";

export const metadata = {
  title: "Philip | Fullstack .NET & React Developer",
  description:
    "Full-stack developer and Computer Science AP graduate, now studying Software Development at EK København. Building fast, scalable and user-friendly web apps with .NET, C#, Blazor, React/Next.js, SQL and Tailwind.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Philip — Fullstack .NET & React Developer",
    description:
      "I build modern, responsive web apps with .NET, C#, React/Next.js, SQL, and Tailwind.",
    url: "/",
    type: "website",
  },
};

const TECH = [
  "C#",
  ".NET",
  "ASP.NET Core",
  "Blazor",
  "Entity Framework Core",
  "SQL Server",
  "React",
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "Git",
  "Docker",
  "Azure",
  "GitHub Actions",
  "Vercel",
];

const LISBERG_TECH = [
  ".NET 10",
  "Blazor WebAssembly",
  "ASP.NET Core",
  "EF Core",
  "SQL Server",
  "JWT",
  "MobilePay",
];

const HIGHLIGHTS = [
  {
    Icon: GraduationCap,
    title: "Top-up bachelor at EK",
    text: "Started the PBA in Software Development at EK København in August 2026, with focus on architecture, testing and larger systems.",
    href: "/education",
    cta: "See education",
  },
  {
    Icon: Sparkles,
    title: "Portfolio refresh",
    text: "Rebuilt on Next.js 16 and Tailwind v4 with dark/light theming, a responsive layout and live demos of earlier projects.",
    href: "/projects",
    cta: "Browse projects",
  },
  {
    Icon: Award,
    title: "React & Next.js certifications",
    text: "Completed LinkedIn Learning courses in React and Next.js, plus Microsoft MS-900 and PL-900 prep, and applying them in new projects.",
    href: "/skills",
    cta: "See certificates",
  },
];

const SOCIALS = [
  { href: "https://github.com/Nuggitt", label: "GitHub", Icon: Github },
  { href: "https://www.linkedin.com/in/phni", label: "LinkedIn", Icon: Linkedin },
  { href: "mailto:phulip.nielsen@gmail.com", label: "Email", Icon: Mail },
];

export default function HomePage() {
  return (
    <>
      {/* HERO: heading and avatar centred, with the wide AI panel below them. */}
      <section className="mx-auto grid max-w-5xl gap-8 px-4 pt-16 pb-20 sm:px-6 sm:pt-20 lg:gap-10 lg:px-8">
        <div className="grid min-w-0 items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0 text-center lg:text-left">
            <div className="fade-up">
              <span className="status-pill">
                <span className="status-dot" aria-hidden />
                Studying Software Development (PBA) at EK København
              </span>
            </div>

            <p
              className="fade-up mt-8 text-lg font-medium text-zinc-600 dark:text-zinc-400"
              style={{ animationDelay: "80ms" }}
            >
              Hi, I&apos;m Philip <span aria-hidden>👋</span>
            </p>
            <h1
              className="fade-up mt-2 text-4xl font-semibold tracking-tight sm:text-6xl sm:leading-[1.05]"
              style={{ animationDelay: "140ms" }}
            >
              Full-stack developer building{" "}
              <span className="text-gradient">reliable web apps</span>
            </h1>
            <p
              className="fade-up mx-auto mt-6 max-w-xl text-lg text-zinc-600 lg:mx-0 dark:text-zinc-400"
              style={{ animationDelay: "200ms" }}
            >
              AP graduate in Computer Science, now taking a top-up bachelor in
              Software Development. I build modern, responsive apps with{" "}
              <b>.NET</b>, <b>C#</b>, <b>Blazor</b>, <b>React</b> and{" "}
              <b>Next.js</b>.
            </p>

            <div
              className="fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start"
              style={{ animationDelay: "260ms" }}
            >
              <Link href="/projects" className="btn-primary btn-lg group">
                See my projects
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
              <ResumeMenuInline className="btn-outline btn-lg" />
            </div>

            <div
              className="fade-up mt-8 flex items-center justify-center gap-2 lg:justify-start"
              style={{ animationDelay: "320ms" }}
            >
              {SOCIALS.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="icon-btn"
                  aria-label={label}
                  title={label}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </a>
              ))}
              <span className="ml-2 inline-flex items-center gap-1.5 text-sm text-zinc-500">
                <MapPin className="h-4 w-4" aria-hidden />
                Albertslund, Denmark
              </span>
            </div>
          </div>

          <div className="fade-up min-w-0" style={{ animationDelay: "200ms" }}>
            <HeroAvatar />
          </div>
        </div>

        <AskPhilipAI />
      </section>

      <HomeSections />
    </>
  );
}

function HomeSections() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      {/* FEATURED PROJECT */}
      <section aria-labelledby="featured-heading">
        <p className="eyebrow text-center lg:text-left">Featured project</p>
        <h2
          id="featured-heading"
          className="mt-2 mb-8 text-center text-3xl font-semibold tracking-tight lg:text-left"
        >
          Lisberg Threads is live
        </h2>

        <div className="gradient-border">
          <div className="grid items-center gap-10 p-6 sm:p-10 md:grid-cols-2">
            <div>
              <p className="text-muted">
                A full-stack webshop for handmade clothing. Customers browse the
                catalog, check out as guests or with an account and pay with
                MobilePay, while admins manage products, customers, orders and
                stock with role-based access.
              </p>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {LISBERG_TECH.map((t) => (
                  <span key={t} className="tag">
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="https://lisbergthreads.dk/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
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
                  Source code
                </a>
              </div>
            </div>

            <a
              href="https://lisbergthreads.dk/"
              target="_blank"
              rel="noopener noreferrer"
              className="browser-frame block transition-transform duration-500 hover:-translate-y-1 hover:rotate-[0.4deg]"
              aria-label="Open lisbergthreads.dk"
            >
              <div className="browser-bar">
                <span />
                <span />
                <span />
                <p className="ml-3 truncate font-mono text-[11px] text-zinc-500">
                  lisbergthreads.dk
                </p>
              </div>
              <Image
                src="/images/lisbergthreads.webp"
                alt="Screenshot of the Lisberg Threads webshop"
                width={1440}
                height={900}
                className="h-auto w-full"
              />
            </a>
          </div>
        </div>
      </section>

      {/* HIGHLIGHTS */}
      <section className="mt-24" aria-labelledby="highlights-heading">
        <p className="eyebrow text-center">Highlights</p>
        <h2
          id="highlights-heading"
          className="mt-2 mb-10 text-center text-3xl font-semibold tracking-tight"
        >
          What I&apos;m up to
        </h2>

        <div className="grid gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map(({ Icon, title, text, href, cta }) => (
            <Link
              key={title}
              href={href}
              className="card card-hover group flex h-full flex-col !p-6"
            >
              <span className="icon-tile">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="card-title-md">{title}</h3>
              <p className="text-muted text-sm">{text}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-medium text-indigo-600 dark:text-indigo-400">
                {cta}
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* TECH MARQUEE */}
      <section className="mt-24" aria-labelledby="tech-heading">
        <p id="tech-heading" className="eyebrow mb-6 text-center">
          Tech I work with
        </p>
        <div
          className="scroll-container group"
          style={{ ["--marquee-speed"]: "45s" }}
        >
          <ul className="scroll-track">
            {[...TECH, ...TECH].map((t, i) => (
              <li
                key={`${t}-${i}`}
                className="badge"
                aria-hidden={i >= TECH.length ? true : undefined}
              >
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="mt-24">
        <div className="gradient-border">
          <div className="relative px-6 py-14 text-center sm:px-12">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Let&apos;s build something{" "}
              <span className="text-gradient">great together</span>
            </h2>
            <p className="text-muted mx-auto mt-4 mb-8 max-w-2xl">
              I enjoy turning ideas into reliable products. If you have a
              project in mind, want to collaborate or just have a question, I&apos;d
              love to hear from you.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/contact" className="btn-primary btn-lg">
                Get in touch
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <a
                href="mailto:phulip.nielsen@gmail.com"
                className="btn-outline btn-lg"
              >
                <Mail className="h-4 w-4" aria-hidden />
                phulip.nielsen@gmail.com
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
