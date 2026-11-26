// Work experience for the Work page, newest first.
// Dates are ISO months ("YYYY-MM"). Highlights follow the CV.

export interface Experience {
  id: string;
  company: string;
  /** Monogram shown in the timeline node. */
  monogram: string;
  title: string;
  location: string;
  start: string;
  end: string;
  /** Badge on the card: the kind of role. */
  kind: string;
  /** Software development role: highlighted in the timeline. */
  developer?: boolean;
  summary: string;
  highlights: string[];
  tech: string[];
}

export const EXPERIENCE: Experience[] = [
  {
    id: "fellowmind",
    company: "Fellowmind",
    monogram: "FM",
    title: "Application Management Consultant",
    location: "Roskilde",
    start: "2025-11",
    end: "2026-03",
    kind: "Consulting",
    developer: true,
    summary:
      "Developed, maintained and operated customer solutions on .NET/C# and the Microsoft Power Platform, as consultant and primary point of contact for several clients.",
    highlights: [
      "Developed and designed client monitoring solutions with SharePoint, Power Automate, Power Apps, Azure App Services, Azure Functions, Azure DevOps and Dataverse",
      "Maintained and operated client systems built with .NET and C#",
      "Estimated development effort and translated client requirements into technical solutions",
    ],
    tech: [
      "Power Platform",
      "Power Apps",
      "Power Automate",
      "SharePoint",
      "Dataverse",
      "Azure Functions",
      "Azure DevOps",
      ".NET",
      "C#",
    ],
  },
  {
    id: "beezy365",
    company: "Beezy365",
    monogram: "B365",
    title: "Full-stack Developer Intern",
    location: "Køge",
    start: "2025-01",
    end: "2025-03",
    kind: "Internship",
    developer: true,
    summary:
      "Internship and final project on ChannelCRM, working in an agile team from requirements to working features.",
    highlights: [
      "Built a time-tracking module for ChannelCRM in C#, .NET and Blazor with Syncfusion, clarifying requirements with a consultant",
      "Integrated AI features using RAG and CAG as the final project",
      "Designed the system architecture with UML and worked with SQL database management",
      "Built API controllers for CRUD operations between the Blazor frontend and the database",
    ],
    tech: ["C#", ".NET", "Blazor", "Syncfusion", "SQL", "REST APIs", "RAG", "CAG", "UML"],
  },
  {
    id: "biometric",
    company: "Biometric Solutions",
    monogram: "BS",
    title: "Production Technician",
    location: "Skovlunde",
    start: "2022-02",
    end: "2024-02",
    kind: "Production",
    summary:
      "Built and tested biometric hardware products, from installation to quality assurance and fault finding.",
    highlights: [
      "Set up and installed hardware, components, software and firmware",
      "Tested finished products and performed quality assurance",
      "Diagnosed and resolved technical equipment issues",
    ],
    tech: ["Hardware", "Firmware", "Quality Assurance", "Troubleshooting"],
  },
  {
    id: "herlev",
    company: "Herlev Ungdomsskole",
    monogram: "HU",
    title: "IT Assistant",
    location: "Herlev",
    start: "2020-09",
    end: "2021-09",
    kind: "IT Support",
    summary:
      "Kept daily IT running for colleagues and students, from user support to exam equipment.",
    highlights: [
      "Supported daily IT operations for colleagues and students: applications, software and troubleshooting",
      "Improved digital media installations in the school's facilities",
      "Prepared and supported IT equipment for secure digital exams",
    ],
    tech: ["IT Support", "Troubleshooting", "Digital Media", "Exam IT"],
  },
  {
    id: "sfo",
    company: "SFO Skovvang",
    monogram: "SFO",
    title: "After-School Educator",
    location: "Glostrup",
    start: "2016-08",
    end: "2020-02",
    kind: "Education",
    summary:
      "Developed children's digital and social skills through media education, and acted as IT responsible for the after-school programme.",
    highlights: [
      "Media education and digital literacy activities for children",
      "IT responsible for the SFO: integrating digital tools and supporting staff with technology",
    ],
    tech: ["Media Pedagogy", "Digital Literacy", "IT Coordination", "Communication"],
  },
];
