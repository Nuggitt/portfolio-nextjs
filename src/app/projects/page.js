export default function ProjectsPage() {
  const currentProjects = [
    {
      title: "Portfolio Website",
      description:
        "A modern developer portfolio built with Next.js and Tailwind.",
      tech: [
        "Next.js",
        "Tailwind CSS",
        "Vercel",
        "JavaScript",
        "React",
        "HTML",
        "CSS",
        "Git",
        "GitHub",
      ],
      github: "https://github.com/Nuggitt/portfolio-nextjs",
      live: "https://portfolio.nuggit.dk/",
      image: "/images/portfolio-white.png",
    },
    {
      title: "Lisberg Threads - Webshop for Handmade Clothing",
      description:
        "A live webshop for handmade products with product catalog, customer accounts, guest and customer checkout, role-based admin for products, customers and orders, stock control and MobilePay payments.",
      tech: [
        ".NET 10",
        "C#",
        "Blazor WebAssembly",
        "ASP.NET Core",
        "Entity Framework Core",
        "SQL Server",
        "ASP.NET Core Identity",
        "JWT",
        "MobilePay",
      ],
      github: "https://github.com/Nuggitt/LisbergThreads-live",
      live: "https://lisbergthreads.dk/",
      image: "/images/clothimage.png",
    },
    {
      title: "Shopping List APP - TO BE MADE",
      description:
        "A simple shopping list application where users can add, edit, and delete items.",
      tech: ["Kotlin", "Jetpack Compose", "MongoDB"],
      github: "",
      live: "",
      image: "/images/shoppinglist.png",
    },
  ];

  const earlierProjects = [
    {
      year: 2022,
      quarter: "Q4",
      title: "Shark Gaming Website",
      type: "School Project",
      tech: ["C#", ".NET", "Razorpages", "HTML", "CSS", "JSON", "Bootstrap"],
      github: "https://github.com/Nuggitt/SharkGaming",
      live: "https://sharkgaming20251002151758-h9frc0gyawejf3fg.swedencentral-01.azurewebsites.net/",
    },
    {
      year: 2023,
      quarter: "Q4",
      title: "FDF Ticket System",
      type: "School Project",
      tech: ["C#", ".NET", "ADO.NET", "SQL", "HTML", "Bootstrap", "CSS"],
      github: "https://github.com/Nuggitt/LodSalgsSystemFDF",
      live: "https://fdfticket.nuggit.dk/",
    },
    {
      year: 2024,
      quarter: "Q2",
      title: "Heatwaves - Temperature Data Analysis",
      type: "School Project",
      tech: [
        "Python",
        "Raspberry Pi",
        "Linux",
        "C#",
        ".NET",
        "Entity Framework",
        "SQL",
        "REST API",
        "SocketTest",
        "Vue.js",
        "Axios",
        "Selenium",
        "CSS",
        "HTML",
        "Bootstrap",
        "JavaScript",
        "Git",
        "GitHub",
        "CI/CD",
      ],

      github: [
        "https://github.com/Nuggitt/HeatWaves",
        "https://github.com/Nuggitt/HtmlHeatWave",
      ],
      live: [
        "https://heatwaves.nuggit.dk",
        "https://heatwave20260329030232-f6aqg9bgfygkfmgw.denmarkeast-01.azurewebsites.net/api/temp",
      ],
    },
    {
      year: 2025,
      quarter: "Q1",
      title: "Beer Basement",
      type: "School Project",
      tech: [
        "Android Studio",
        "Kotlin",
        "Jetpack Compose",
        "Material 3",
        "MVVM",
        "Hilt",
        "Room",
        "CameraX",
        "Coil",
        "Firebase",
        "Vision API",
        "TensorFlow Lite",
        "Retrofit",
      ],
      github: "https://github.com/Nuggitt/BeerBasement",
    },
    {
      year: 2025,
      quarter: "Q3",
      title: "Portfolio Website",
      type: "Personal Project",
      tech: [
        "Next.js",
        "Tailwind CSS",
        "Vercel",
        "JavaScript",
        "React",
        "HTML",
        "CSS",
        "Git",
        "GitHub",
      ],
      github: "https://github.com/Nuggitt/portfolio-nextjs",
      live: "https://portfolio.nuggit.dk/",
      image: "/images/portfolio-white.png",
    },
    {
      year: 2025,
      quarter: "Q4",
      title: "Lisberg Threads Webshop",
      type: "Personal Project",
      tech: [
        ".NET 10",
        "C#",
        "Blazor WebAssembly",
        "ASP.NET Core",
        "Entity Framework Core",
        "SQL Server",
        "ASP.NET Core Identity",
        "JWT",
        "MobilePay",
      ],
      github: "https://github.com/Nuggitt/LisbergThreads-live",
      live: "https://lisbergthreads.dk/",
    },
  ];

  const byYearQuarterDesc = (a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    const q = (p) =>
      p?.quarter
        ? parseInt(String(p.quarter).replace(/[^0-9]/g, ""), 10) || 0
        : 0;
    return q(b) - q(a);
  };

  return (
    <main className="projects-page">
      {/* <– bredere container (6xl) */}
      <h1 className="page-title">Projects</h1>
      <div className="title-accent" />

      {/* Current Projects */}
      <section className="current-projects">
        <h2 className="section-heading">Current Projects</h2>
        <div className="title-accent-left" />
        <div className="project-grid">
          {currentProjects.map((project, index) => (
            <div key={index} className="project-card">
              <img
                src={project.image}
                alt={project.title}
                className="project-image"
              />
              <div className="project-content">
                <h3 className="project-title">{project.title}</h3>
                <p className="project-description">{project.description}</p>
                <div className="project-tags">
                  {project.tech.map((t, i) => (
                    <span key={i} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="project-links mt-auto flex flex-wrap gap-2">
                  {typeof project.github === "string" &&
                    project.github.trim().startsWith("http") && (
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-blue"
                      >
                        GitHub ↗
                      </a>
                    )}
                  {typeof project.live === "string" &&
                    project.live.trim().startsWith("http") && (
                      <a
                        href={project.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-blue"
                      >
                        Live ↗
                      </a>
                    )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Earlier Projects */}
      <section className="earlier-projects">
        <h2 className="section-heading">Earlier Projects</h2>
        <div className="title-accent-left" />

        {/* MOBILE: stacked cards (vises kun < md) */}
        <div className="md:hidden space-y-4">
          {earlierProjects
            .slice() // undgå at mutere originalen
            .sort(byYearQuarterDesc)
            .map((proj, i) => (
              <article
                key={i}
                className="rounded-2xl border border-gray-200 dark:border-gray-800 p-4 bg-white/5 backdrop-blur-sm"
              >
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold">{proj.title}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {proj.year} · {proj.type}
                    </p>
                  </div>
                </header>

                {/* Tech */}
                <div className="mt-3 flex flex-wrap gap-2">
                  {proj.tech.map((t, j) => (
                    <span key={j} className="tag text-xs">
                      {t}
                    </span>
                  ))}
                </div>

                {/* Links */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {Array.isArray(proj.github) ? (
                    proj.github.map((link) => {
                      const label = link.split("/").pop();
                      return (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-blue"
                          title={label}
                          aria-label={`Open ${label} on GitHub`}
                        >
                          GitHub ↗
                        </a>
                      );
                    })
                  ) : proj.github ? (
                    <a
                      href={proj.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-blue"
                      title={proj.github.split("/").pop() || "GitHub"}
                      aria-label={`Open ${
                        proj.github.split("/").pop() || "repo"
                      } on GitHub`}
                    >
                      GitHub ↗
                    </a>
                  ) : null}

                  {Array.isArray(proj.live) ? (
                    proj.live.map((link) => {
                      const label = link.includes("/api/") ? "API" : "Live";

                      return (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-blue"
                          aria-label={`Open ${label}`}
                        >
                          {label} ↗
                        </a>
                      );
                    })
                  ) : proj.live ? (
                    <a
                      href={proj.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-blue"
                    >
                      Live ↗
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
        </div>

        {/* DESKTOP: table (vises kun ≥ md) */}
        <div className="hidden md:block">
          <div className="overflow-x-visible">
            <table className="project-table md:table-fixed w-full">
              <thead>
                <tr className="table-header">
                  <th className="w-16">Year</th>
                  <th className="w-1/4">Title</th>
                  <th className="w-28">Type</th>
                  <th>Tech Stack</th>
                  <th className="w-48">GitHub</th>
                  <th className="w-28">Live</th>
                </tr>
              </thead>
              <tbody>
                {earlierProjects
                  .slice()
                  .sort(byYearQuarterDesc)
                  .map((proj, i) => (
                    <tr
                      key={i}
                      className="table-row align-top border-b border-gray-200 dark:border-gray-700 last:border-b-0"
                    >
                      <td className="align-top">{proj.year}</td>
                      <td className="font-medium align-top">{proj.title}</td>
                      <td className="align-top">{proj.type}</td>
                      <td className="align-top">
                        <div className="flex flex-wrap gap-2">
                          {proj.tech.map((t, j) => (
                            <span key={j} className="tag">
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="align-top">
                        <div className="flex flex-wrap gap-2">
                          {Array.isArray(proj.github) ? (
                            proj.github.map((link) => {
                              const label = link.split("/").pop();
                              return (
                                <a
                                  key={link}
                                  href={link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-blue"
                                  title={label}
                                  aria-label={`Open ${label} on GitHub`}
                                >
                                  GitHub ↗
                                </a>
                              );
                            })
                          ) : proj.github ? (
                            <a
                              href={proj.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-blue"
                              title={proj.github.split("/").pop() || "GitHub"}
                              aria-label={`Open ${
                                proj.github.split("/").pop() || "repo"
                              } on GitHub`}
                            >
                              GitHub ↗
                            </a>
                          ) : null}
                        </div>
                      </td>
                      <td className="align-top">
                        <div className="flex flex-wrap gap-2">
                          {Array.isArray(proj.live) ? (
                            proj.live.map((link) => {
                              const label = link.includes("/api/")
                                ? "API"
                                : "Live";

                              return (
                                <a
                                  key={link}
                                  href={link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn-blue"
                                  aria-label={`Open ${label}`}
                                >
                                  {label} ↗
                                </a>
                              );
                            })
                          ) : proj.live ? (
                            <a
                              href={proj.live}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-blue"
                            >
                              Live ↗
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
