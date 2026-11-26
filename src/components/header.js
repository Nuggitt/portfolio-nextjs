"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, FileText, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "./themeProvider";

const NAV = [
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/education", label: "Education" },
  { href: "/skills", label: "Skills" },
  { href: "/projects", label: "Projects" },
  { href: "/contact", label: "Contact" },
];

const RESUMES = [
  { href: "/files/Philip-CV-2026-Dansk.pdf", label: "🇩🇰 Danish" },
  { href: "/files/Philip-CV-2026-English.pdf", label: "🇬🇧 English" },
];

export default function Header() {
  const { darkMode, setDarkMode } = useTheme();
  const pathname = usePathname();
  const [openMain, setOpenMain] = useState(false); // mobilmenu
  const [openCv, setOpenCv] = useState(false); // CV-dropdown (desktop)
  const wrapRef = useRef(null);

  // Klik udenfor / Escape lukker menuer. pointerdown (ikke click): ikonet i
  // knappen skiftes ved render, så click-targetet kan være fjernet fra DOM.
  useEffect(() => {
    function close() {
      setOpenMain(false);
      setOpenCv(false);
    }
    function onPointerDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) close();
    }
    function onKey(e) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const isActive = (href) => pathname === href;
  const ThemeIcon = darkMode ? Sun : Moon;

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6" ref={wrapRef}>
      <nav className="nav-shell" aria-label="Main">
        <Link href="/" className="nav-logo" onClick={() => setOpenMain(false)}>
          <span className="nav-monogram">PN</span>
          <span className="hidden sm:inline">Philip Nielsen</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${isActive(item.href) ? "nav-link--active" : ""}`}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* CV Dropdown (desktop) */}
          <div className="relative hidden md:block">
            <button
              onClick={() => setOpenCv((v) => !v)}
              className="btn-primary px-3 py-1.5"
              aria-haspopup="menu"
              aria-expanded={openCv}
            >
              <FileText className="h-4 w-4" aria-hidden />
              Resume
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${openCv ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            {openCv && (
              <div role="menu" className="menu-panel absolute right-0 mt-2 w-44">
                {RESUMES.map((r) => (
                  <a
                    key={r.href}
                    href={r.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    className="menu-item"
                    onClick={() => setOpenCv(false)}
                  >
                    {r.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            className="icon-btn"
            aria-pressed={darkMode ?? undefined}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={darkMode ? "Light mode" : "Dark mode"}
          >
            <ThemeIcon className="h-4 w-4" aria-hidden />
          </button>

          <button
            onClick={() => setOpenMain((v) => !v)}
            aria-controls="mobile-menu"
            aria-expanded={openMain}
            aria-label="Toggle menu"
            className="icon-btn md:hidden"
          >
            {openMain ? (
              <X className="h-4 w-4" aria-hidden />
            ) : (
              <Menu className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile menu panel */}
      {openMain && (
        <div
          id="mobile-menu"
          className="menu-panel md:hidden mx-auto mt-2 max-w-5xl p-2"
        >
          <div className="flex flex-col">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link py-2.5 ${isActive(item.href) ? "nav-link--active" : ""}`}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={() => setOpenMain(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-2 border-t border-zinc-200 pt-2 dark:border-white/10">
            <p className="px-3 py-1 text-xs font-medium uppercase tracking-wider text-zinc-500">
              Resume
            </p>
            <div className="grid grid-cols-2 gap-2 p-1">
              {RESUMES.map((r) => (
                <a
                  key={r.href}
                  href={r.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline"
                  onClick={() => setOpenMain(false)}
                >
                  {r.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
