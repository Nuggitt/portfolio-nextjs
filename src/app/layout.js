import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/header";
import ThemeProvider from "@/components/themeProvider";
import Footer from "@/components/footer";
import CursorSparkles from "@/components/cursorSparkles";
import CursorGlow from "@/components/cursorGlow";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata = {
  metadataBase: new URL("https://portfolio.nuggit.dk"),
  title: {
    default: "Philip | Full-stack .NET & React Developer",
    template: "%s | Philip",
  },
  description:
    "Portfolio of a newly graduated Computer Science AP graduate building modern web apps with .NET and React/Next.js.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Philip – Portfolio",
    title: "Philip | Full-stack .NET & React Developer",
    description:
      "I build fast, scalable web apps with .NET, C#, React/Next.js, SQL, and Tailwind.",
    // images: ["/og-image.jpg"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Philip | Full-stack .NET & React Developer",
    description:
      "I build fast, scalable web apps with .NET, C#, React/Next.js, SQL, and Tailwind.",
    // images: ["/og-image.jpg"],
  },
  // robots: { index: true, follow: true }, // til SEO
  // icons: { icon: "/favicon.ico" },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" }, // zinc-50
    { media: "(prefers-color-scheme: dark)", color: "#07080c" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Set theme before the first paint to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
(function () {
  try {
    var saved = localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = saved ? saved === 'dark' : prefersDark;
    var root = document.documentElement;
    if (dark) root.classList.add('dark'); else root.classList.remove('dark');
    // Helps form controls & UA styles match instantly
    root.style.colorScheme = dark ? 'dark' : 'light';
  } catch (e) {}
})();`,
          }}
        />
      </head>
      <body className="min-h-dvh">
        <ThemeProvider>
          <div className="bg-decor" aria-hidden />
          <CursorGlow />
          <CursorSparkles />
          <div className="min-h-dvh flex flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
