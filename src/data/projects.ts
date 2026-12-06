// Projects for the Projects page. Descriptions follow the CV and repo READMEs.
// `stage` decides the section: featured showcase, current work, or archive.
// Archive entries are shown in array order (newest first).

import { Beer, Orbit, Ruler } from "lucide-react";
import type { SkillIcon } from "./skills";

export interface ProjectLink {
  label: string;
  href: string;
  kind: "github" | "live" | "api";
}

export interface PortfolioProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  /** Display period, e.g. "Oct 2025 – present". */
  period: string;
  type: "Personal project" | "School project" | "Exam project";
  status?: "live" | "planned";
  stage: "featured" | "current" | "archive";
  tech: string[];
  highlights?: string[];
  /** Screenshot; projects without one get a designed cover with `icon`. */
  image?: string;
  icon?: SkillIcon;
  links: ProjectLink[];
}

export const PROJECTS_SHOWCASE: PortfolioProject[] = [
  {
    id: "lisberg-threads",
    title: "Lisberg Threads",
    tagline: "Webshop for handmade clothing",
    description:
      "A full-stack webshop that brings product catalog, customer login, order handling and stock control together in one solution: a Blazor frontend on an ASP.NET Core REST API and SQL Server, with validation and access control on the server.",
    period: "Oct 2025 – present",
    type: "Personal project",
    status: "live",
    stage: "featured",
    highlights: [
      "Product catalog with search, product images and live stock status",
      "Customer accounts with login, profile and password reset, plus guest checkout",
      "Role-based admin for products, customers and orders",
      "Protection against concurrent purchases with EF Core transactions and concurrency tokens",
      "MobilePay: payments reserved on approval and captured on shipping",
      "CI/CD with GitHub Actions deploying to lisbergthreads.dk",
    ],
    tech: [
      ".NET 10",
      "C#",
      "Blazor WebAssembly",
      "ASP.NET Core",
      "EF Core",
      "SQL Server",
      "ASP.NET Core Identity",
      "JWT",
      "MobilePay",
      "GitHub Actions",
    ],
    image: "/images/lisbergthreads.webp",
    links: [
      { label: "Live site", href: "https://lisbergthreads.dk/", kind: "live" },
      { label: "Source", href: "https://github.com/Nuggitt/LisbergThreads-live", kind: "github" },
    ],
  },
  {
    id: "portfolio",
    title: "Portfolio",
    tagline: "The site you are looking at",
    description:
      "Rebuilt with Next.js 16, React 19, TypeScript and Tailwind CSS v4: server-rendered pages, dark and light themes, a 3D avatar in three.js and typed data for skills, education and projects.",
    period: "Jul 2025 – present",
    type: "Personal project",
    status: "live",
    stage: "current",
    tech: ["Next.js", "React", "TypeScript", "Tailwind CSS", "three.js", "Vercel"],
    image: "/images/projects/portfolio.webp",
    links: [
      { label: "Live", href: "https://portfolio.nuggit.dk/", kind: "live" },
      { label: "Source", href: "https://github.com/Nuggitt/portfolio-nextjs", kind: "github" },
    ],
  },
  {
    id: "lisberg-studio",
    title: "Lisberg Studio",
    tagline: "Android admin app for Lisberg Threads",
    description:
      "A .NET MAUI Android app that lets the shop owner run Lisberg Threads from her phone: create products with photos from the camera or gallery, move orders from placed to completed, look up customers and get a push notification for every new order. It builds on the webshop's ASP.NET Core API, which still enforces all stock, price and order rules.",
    period: "Dec 2026 – present",
    type: "Personal project",
    stage: "current",
    highlights: [
      "Products created and edited on the phone, with photos from the camera or gallery resized to JPEG and stripped of EXIF data before upload",
      "Orders moved through Placed, Confirmed, Shipped and Completed, with tracking numbers and one-tap address copy",
      "Push notifications for new orders through Firebase Cloud Messaging",
      "Sign-in with short-lived JWTs and rotating refresh tokens kept in Android's encrypted SecureStorage",
      "Shares DTOs with the webshop and API through the Contracts project",
    ],
    tech: [
      ".NET MAUI",
      "C#",
      "XAML",
      "MVVM",
      "Android",
      "Firebase Cloud Messaging",
      "CommunityToolkit.Mvvm",
      "ASP.NET Core API",
      "JWT",
    ],
    image: "/images/lisberg-maui.svg",
    links: [
      { label: "Source", href: "https://github.com/Nuggitt/LisbergThreads-live", kind: "github" },
    ],
  },
  {
    id: "planet-quiz",
    title: "Planet Quiz",
    tagline: "Local RAG trivia game",
    description:
      "Solar-system trivia that runs entirely on your own machine: questions are generated from NASA/DLR PDFs through retrieval-augmented generation, free-text answers are graded, and an Ask mode compares answers with and without RAG.",
    period: "Nov 2026",
    type: "Exam project",
    stage: "archive",
    tech: ["Python", "FastAPI", "LangChain", "Ollama", "ChromaDB", "RAG"],
    icon: Orbit,
    links: [
      { label: "GitHub", href: "https://github.com/bzj55pnkxy-droid/planet-quiz", kind: "github" },
    ],
  },
  {
    id: "measure-converter",
    title: "MeasureConverter",
    tagline: "Well-tested .NET conversion library",
    description:
      "A .NET 10 library converting length, weight, temperature, currency (live rates from an API) and grades between the Danish and American scales, stored in SQLite. Covered by 44 xUnit tests with 91 cases, including integration tests.",
    period: "Sep 2026",
    type: "School project",
    stage: "archive",
    tech: ["C#", ".NET 10", "xUnit", "Moq", "SQLite", "Coverlet", "SonarQube", "GitHub Actions"],
    icon: Ruler,
    links: [
      { label: "GitHub", href: "https://github.com/Nuggitt/MeasureConverter", kind: "github" },
    ],
  },
  {
    id: "beer-basement",
    title: "Beer Basement",
    tagline: "Android app that recognises beers",
    description:
      "An Android app for managing a personal beer collection. It recognises beers from photos using Google ML Kit, the Cloud Vision API and a TensorFlow-based model, with Firebase for authentication.",
    period: "Dec 2024 – Jan 2025",
    type: "School project",
    stage: "archive",
    tech: [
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
    icon: Beer,
    links: [{ label: "GitHub", href: "https://github.com/Nuggitt/BeerBasement", kind: "github" }],
  },
  {
    id: "heatwaves",
    title: "HeatWaves",
    tagline: "Temperature monitoring with a Raspberry Pi",
    description:
      "Collects indoor temperatures from a Raspberry Pi and outdoor data from a third-party API, stores the readings through a C# REST API and shows them live in a Vue.js page. Automated tests with Selenium.",
    period: "Apr – Jun 2024",
    type: "School project",
    stage: "archive",
    tech: [
      "C#",
      ".NET",
      "Entity Framework",
      "REST API",
      "SQL",
      "Python",
      "Raspberry Pi",
      "Vue.js",
      "Axios",
      "Selenium",
      "JavaScript",
      "Bootstrap",
      "CI/CD",
    ],
    image: "/images/projects/heatwaves.webp",
    links: [
      { label: "API repo", href: "https://github.com/Nuggitt/HeatWaves", kind: "github" },
      { label: "Web repo", href: "https://github.com/Nuggitt/HtmlHeatWave", kind: "github" },
      { label: "Live", href: "https://heatwaves.nuggit.dk", kind: "live" },
      {
        label: "API",
        href: "https://heatwave20260329030232-f6aqg9bgfygkfmgw.denmarkeast-01.azurewebsites.net/api/temp",
        kind: "api",
      },
    ],
  },
  {
    id: "fdf-tickets",
    title: "FDF Ticket System",
    tagline: "Raffle ticket sales for FDF",
    description:
      "Backend logic in C# with .NET Razor Pages, Entity Framework Core and ADO.NET for managing children, groups, leaders and raffle ticket sales, including secure login and user authentication.",
    period: "Oct – Dec 2023",
    type: "School project",
    stage: "archive",
    tech: ["C#", ".NET", "Razor Pages", "EF Core", "ADO.NET", "SQL", "Bootstrap"],
    image: "/images/projects/fdf-tickets.webp",
    links: [
      { label: "GitHub", href: "https://github.com/Nuggitt/LodSalgsSystemFDF", kind: "github" },
      { label: "Live", href: "https://fdfticket.nuggit.dk/", kind: "live" },
    ],
  },
  {
    id: "shark-gaming",
    title: "Shark Gaming",
    tagline: "Gaming computer webshop",
    description:
      "Frontend and backend for a gaming PC store in C# and .NET Razor Pages, focusing on user experience, model binding, backend integration, secure login and user authentication.",
    period: "Oct – Dec 2022",
    type: "School project",
    stage: "archive",
    tech: ["C#", ".NET", "Razor Pages", "HTML", "CSS", "JSON", "Bootstrap"],
    image: "/images/projects/shark-gaming.webp",
    links: [
      { label: "GitHub", href: "https://github.com/Nuggitt/SharkGaming", kind: "github" },
      {
        label: "Live",
        href: "https://sharkgaming20251002151758-h9frc0gyawejf3fg.swedencentral-01.azurewebsites.net/",
        kind: "live",
      },
    ],
  },
];
