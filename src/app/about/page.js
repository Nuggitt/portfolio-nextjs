"use client";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function AboutPage() {
  const tech = [
    // Programming languages
    "C#",
    ".NET",
    "SQL",
    "SQL Server",
    "JavaScript",
    "TypeScript",
    "Python",
    "Kotlin",
    "HTML",
    "CSS",
    "Bash",

    // Frameworks & libraries
    "React",
    "Next.js",
    "Tailwind CSS",
    "ASP.NET Core",
    "ASP.NET Core Identity",
    "Entity Framework Core",
    "Blazor WebAssembly",
    "JWT",
    "REST API",
    "Swagger",
    "MobilePay API",
    "Razor Pages",
    "Vue.js",
    "Jetpack Compose",
    "Syncfusion",
    "Axios",
    "Selenium",
    "TensorFlow",
    "Firebase Auth",

    // Tools & platforms
    "Git",
    "GitHub",
    "VS Code",
    "Docker",
    "Vercel",
    "Linux",
    "Postman",
    "CI/CD (GitHub)",
    "Azure",
    "Azure DevOps",
    "GitHub Actions",
  ];

  const projectSteps = [
    "Planning and defining scope",
    "Designing UI and user flows",
    "Building features iteratively",
    "Testing and gathering feedback",
    "Deploying and continuous improvement",
  ];
  const currentStep = 4;

  const [resumeOpen, setResumeOpen] = useState(false);
  const resumeRef = useRef(null);
  useEffect(() => {
    function handleClickAway(e) {
      if (resumeRef.current && !resumeRef.current.contains(e.target))
        setResumeOpen(false);
    }
    document.addEventListener("mousedown", handleClickAway);
    return () => document.removeEventListener("mousedown", handleClickAway);
  }, []);

  return (
    <main className="page-main">
      <h1 className="page-title">About Me</h1>
      <div className="title-accent" />

      {/* --- ABOUT: avatar + bio bullets --- */}
      <section className="about-section">
        <div className="about-grid">
          {/* Avatar + CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="card about-card-center"
          >
            <div className="avatar-ring">
              <Image
                src="/images/20200713_102544 5.jpg"
                alt="Portrait of me"
                width={288}
                height={384}
                sizes="144px"
                className="avatar-img"
                priority
              />
            </div>

            <div className="about-cta">
              <div className="cta-row" id="cta-row">
                {/* Resume dropdown */}
                <div className="relative" ref={resumeRef}>
                  <button
                    className="btn-primary"
                    aria-haspopup="menu"
                    aria-expanded={resumeOpen}
                    aria-controls="resume-menu"
                    onClick={() => setResumeOpen((o) => !o)}
                  >
                    Resume
                  </button>

                  {resumeOpen && (
                    <div id="resume-menu" role="menu" className="resume-menu">
                      <a
                        href="/files/Philip-CV-2026-Dansk.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        className="resume-item"
                        onClick={() => setResumeOpen(false)}
                      >
                        Danish
                      </a>
                      <a
                        href="/files/Philip-CV-2026-English.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        role="menuitem"
                        className="resume-item"
                        onClick={() => setResumeOpen(false)}
                      >
                        English
                      </a>
                    </div>
                  )}
                </div>

                <Link
                  href="https://www.linkedin.com/in/phni"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <button className="btn-blue">LinkedIn</button>
                </Link>
                <Link
                  href="https://github.com/nuggitt"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <button className="btn-outline">GitHub</button>
                </Link>
              </div>

              <Link href="/contact" className="btn-block">
                <button className="btn-gradient btn-block">Get in touch</button>
              </Link>
            </div>
          </motion.div>

          {/* Bio bullets */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="card"
          >
            <ul className="emoji-list">
              <li>
                <span>👨‍💻</span>
                <p>
                  I&apos;m a <b>Computer Science AP</b> graduate from Denmark,
                  now taking a top-up bachelor in Software Development at{" "}
                  <b>EK København</b>.
                </p>
              </li>
              <li>
                <span>🎓</span>
                <p>
                  I build clean, reliable software using <b>C#/.NET</b>,{" "}
                  <b>React</b> and <b>Next.js</b>.
                </p>
              </li>
              <li>
                <span>⚡</span>
                <p>
                  I love solving problems, crafting user-friendly interfaces,
                  and learning technologies that improve developer efficiency.
                </p>
              </li>
              <li>
                <span>🌱</span>
                <p>
                  I’m open-minded, reflective, and I enjoy sharing new knowledge
                  with the people I work with.
                </p>
              </li>
            </ul>
          </motion.div>
        </div>
      </section>

      {/* --- VALUES --- */}
      <section className="about-section mt-12">
        <h2 className="section-title">Values</h2>
        <div className="title-accent" />
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="card"
        >
          <h2 className="card-title-xl">My Values & How I Work</h2>
          <p className="text-muted">
            I value being <b>open-minded</b> and see mistakes as opportunities
            to learn. I strive to stay <b>reflective</b> about my work and
            continuously improve. Sharing new knowledge with colleagues is
            important to me, as collaboration and growth go hand in hand.
          </p>
        </motion.div>
      </section>

      {/* --- CURRENTLY DEVELOPING --- */}
      <section className="about-section mt-12">
        <h2 className="section-title">Currently Developing</h2>
        <div className="title-accent" />

        <div className="about-grid about-grid-start">
          {/* Lisberg Threads */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="card card-full"
          >
            <h2 className="card-title-md">Lisberg Threads</h2>
            <p className="text-muted">
              A live webshop for Ester&apos;s handmade clothing built with{" "}
              <b>Blazor WebAssembly</b>, <b>ASP.NET Core</b>, <b>C#</b> and{" "}
              <b>SQL Server</b>. Customers can browse products, check out as
              guests or with an account and pay with <b>MobilePay</b>, while
              admins manage products, customers, orders and stock.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href="https://lisbergthreads.dk/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-blue"
              >
                Live ↗
              </a>
              <a
                href="https://github.com/Nuggitt/LisbergThreads-live"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-blue"
              >
                GitHub ↗
              </a>
              <Link href="/projects" className="btn-blue">
                View all projects ↗
              </Link>
            </div>
          </motion.div>

          {/* Dynamic progress */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="card card-full"
          >
            <h3 className="card-title-md">Development Progress</h3>

            <ol className="progress-list">
              {projectSteps.map((label, idx) => (
                <li key={label} className="progress-item">
                  <span
                    className={
                      idx === currentStep
                        ? "progress-dot progress-dot--active"
                        : "progress-dot"
                    }
                  />
                  <span
                    className={
                      idx === currentStep
                        ? "progress-label progress-label--active"
                        : "progress-label"
                    }
                  >
                    {label}
                    {idx === currentStep && (
                      <span className="progress-badge">Current</span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </motion.div>
        </div>
      </section>

      {/* --- TECH STACK --- */}
      <section className="about-section mt-12">
        <h2 className="section-title">Tech Stack</h2>
        <div className="title-accent" />
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="card text-center group"
        >
          <div
            className="scroll-container"
            style={{ ["--marquee-speed"]: "120s" }}
          >
            <ul className="scroll-track">
              {[...tech, ...tech].map((item, i) => (
                <li key={`${item}-${i}`} className="tag whitespace-nowrap">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
