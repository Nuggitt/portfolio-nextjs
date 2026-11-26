import { Facebook, Github, Linkedin, Mail } from "lucide-react";

const SOCIALS = [
  { href: "https://github.com/Nuggitt", label: "GitHub", Icon: Github },
  { href: "https://www.linkedin.com/in/phni", label: "LinkedIn", Icon: Linkedin },
  { href: "https://facebook.com/Nuggitlive", label: "Facebook", Icon: Facebook },
  { href: "mailto:phulip.nielsen@gmail.com", label: "Email", Icon: Mail },
];

export default function Footer() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");

  return (
    <footer className="site-footer">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 sm:flex-row sm:justify-between sm:px-6">
        <div className="text-center sm:text-left">
          <p className="font-medium text-zinc-900 dark:text-white">
            Philip Mark Nielsen
          </p>
          <p className="text-xs text-zinc-500">
            © {yyyy} · Built with Next.js & Tailwind · Last updated {dd}-{mm}-
            {yyyy}
          </p>
        </div>
        <div className="flex items-center gap-2">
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
        </div>
      </div>
    </footer>
  );
}
