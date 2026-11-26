"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUpRight, Award, Linkedin, X } from "lucide-react";
import { CERTIFICATES } from "@/data/certificates";

// Newest first; ISO dates sort lexicographically.
const SORTED = [...CERTIFICATES].sort((a, b) => b.issued.localeCompare(a.issued));

// UTC so server and client render the same day.
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export default function Certificates() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = SORTED.find((c) => c.id === activeId) ?? null;

  function open(id: string) {
    setActiveId(id);
    dialogRef.current?.showModal();
  }

  return (
    <>
      <p className="text-muted -mt-2 mb-6 flex items-center gap-2 text-sm">
        <Award className="h-4 w-4 text-indigo-500" aria-hidden />
        {SORTED.length} completed courses on LinkedIn Learning, from web
        fundamentals to Microsoft cloud certification prep.
      </p>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SORTED.map((c) => {
          const Icon = c.icon;
          return (
            <li key={c.id} className="cert-card group">
              <button
                type="button"
                className="cert-preview"
                onClick={() => open(c.id)}
                aria-label={`View certificate: ${c.title}`}
              >
                <span className="cert-paper">
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 90vw"
                    className="object-cover"
                  />
                </span>
                <span className="cert-topic">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
              </button>

              <div className="cert-body">
                <time dateTime={c.issued} className="cert-date">
                  {DATE.format(new Date(c.issued))}
                </time>
                <h3 className="cert-title">{c.title}</h3>
                <p className="cert-issuer">
                  <Linkedin className="h-3.5 w-3.5" aria-hidden />
                  {c.issuer}
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills covered">
                  {c.skills.map((s) => (
                    <li key={s} className="tag">
                      {s}
                    </li>
                  ))}
                </ul>
                <div className="cert-actions">
                  <a
                    href={c.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cert-action cert-action--primary"
                  >
                    View credential
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                  <button type="button" onClick={() => open(c.id)} className="cert-action">
                    Details
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        className="cert-dialog"
        aria-labelledby="cert-dialog-title"
        onClose={() => setActiveId(null)}
        // Clicks on the dialog element itself are backdrop clicks (content fills it).
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
      >
        {active && (
          <div className="cert-dialog-content">
            <div className="cert-dialog-image">
              <Image
                src={active.image}
                alt={`Certificate: ${active.title}`}
                width={900}
                height={700}
                sizes="(min-width: 768px) 672px, 92vw"
                className="h-auto w-full rounded-lg shadow-2xl"
              />
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="cert-dialog-close"
                aria-label="Close"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <p className="cert-issuer">
                  <Linkedin className="h-3.5 w-3.5" aria-hidden />
                  {active.issuer} ·{" "}
                  <time dateTime={active.issued}>
                    {DATE.format(new Date(active.issued))}
                  </time>
                </p>
                <h3 id="cert-dialog-title" className="mt-1 text-xl leading-snug font-semibold">
                  {active.title}
                </h3>
              </div>
              <p className="text-muted text-sm leading-relaxed">{active.description}</p>
              <ul className="flex flex-wrap gap-1.5" aria-label="Skills covered">
                {active.skills.map((s) => (
                  <li key={s} className="tag">
                    {s}
                  </li>
                ))}
              </ul>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="btn-outline"
                >
                  Close
                </button>
                <a
                  href={active.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  View on LinkedIn
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
