import type { Metadata } from "next";
import type { ComponentType } from "react";
import { ArrowUpRight, Download, Facebook, Github, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import ContactForm from "@/components/contact/ContactForm";
import CopyButton from "@/components/contact/CopyButton";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Philip Mark Nielsen, Software Developer in Albertslund, Denmark: send a message, email, call or connect on LinkedIn and GitHub.",
  alternates: { canonical: "/contact" },
};

interface Method {
  label: string;
  value: string;
  href: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** Show a copy button (for values people paste elsewhere). */
  copy?: boolean;
}

const METHODS: Method[] = [
  { label: "Email", value: "phulip.nielsen@gmail.com", href: "mailto:phulip.nielsen@gmail.com", Icon: Mail, copy: true },
  { label: "Phone", value: "+45 42 21 61 98", href: "tel:+4542216198", Icon: Phone, copy: true },
  { label: "LinkedIn", value: "linkedin.com/in/phni", href: "https://www.linkedin.com/in/phni", Icon: Linkedin },
  { label: "GitHub", value: "github.com/Nuggitt", href: "https://github.com/Nuggitt", Icon: Github },
  { label: "Facebook", value: "facebook.com/Nuggitlive", href: "https://facebook.com/Nuggitlive", Icon: Facebook },
];

const RESUMES = [
  { label: "Danish CV", href: "/files/Philip-CV-2026-Dansk.pdf" },
  { label: "English CV", href: "/files/Philip-CV-2026-English.pdf" },
];

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
      <p className="eyebrow text-center">Contact</p>
      <h1 className="page-title mt-2">
        Let&apos;s <span className="text-gradient">talk</span>
      </h1>
      <div className="title-accent" />
      <p className="text-muted mx-auto max-w-2xl text-center text-lg">
        Have a role, a project or a question? Send me a message or reach me
        directly, whichever suits you best.
      </p>

      <div className="mt-14 grid items-start gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* Direct contact */}
        <div className="space-y-6">
          <section aria-labelledby="direct-heading" className="card !p-5 sm:!p-6">
            <h2 id="direct-heading" className="mb-4 text-lg font-semibold">
              Reach me directly
            </h2>
            <ul className="space-y-2">
              {METHODS.map(({ label, value, href, Icon, copy }) => {
                const external = href.startsWith("http");
                return (
                  <li key={label} className="contact-method group">
                    <a
                      href={href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noopener noreferrer" : undefined}
                      className="contact-method-link"
                    >
                      <span className="contact-method-icon">
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-medium text-zinc-500">{label}</span>
                        <span className="contact-method-value">{value}</span>
                      </span>
                      {external && (
                        <ArrowUpRight
                          className="ml-auto h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          aria-hidden
                        />
                      )}
                    </a>
                    {copy && <CopyButton value={value} label={label.toLowerCase()} />}
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="cv-heading" className="card !p-5 sm:!p-6">
            <h2 id="cv-heading" className="text-lg font-semibold">
              Prefer a CV?
            </h2>
            <p className="text-muted mt-1 mb-4 text-sm">Download my CV as PDF.</p>
            <div className="grid grid-cols-2 gap-2">
              {RESUMES.map((r) => (
                <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className="btn-outline">
                  <Download className="h-4 w-4" aria-hidden />
                  {r.label}
                </a>
              ))}
            </div>
          </section>

          <p className="flex items-center justify-center gap-2 text-sm text-zinc-500 lg:justify-start">
            <MapPin className="h-4 w-4" aria-hidden />
            Based in Albertslund, Denmark
          </p>
        </div>

        {/* Form */}
        <div className="gradient-border">
          <div className="p-6 sm:p-8">
            <ContactForm />
          </div>
        </div>
      </div>
    </main>
  );
}
