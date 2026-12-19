import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AppNav } from "@/components/app-nav";
import { THEME_COLOURS, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Chillax (DESIGN.md), fetched by scripts/fonts.mjs: the files can't live in this public repo.
const chillax = localFont({
  src: [
    { path: "./fonts/chillax-500.woff2", weight: "500" },
    { path: "./fonts/chillax-600.woff2", weight: "600" },
  ],
  variable: "--font-chillax",
});
// The same face, smaller, where pages not redesigned yet still ask for the old condensed one.
const chillaxSmall = localFont({
  src: [
    { path: "./fonts/chillax-500.woff2", weight: "500" },
    { path: "./fonts/chillax-600.woff2", weight: "600" },
  ],
  variable: "--font-chillax-small",
  declarations: [{ prop: "size-adjust", value: "78%" }],
  adjustFontFallback: false,
  preload: false,
});

export const metadata: Metadata = {
  title: "Full Credit",
  description: "Tipping comp and NRL predictor for a few mates.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOURS.light,
  colorScheme: "light",
};

/** The trial site (pipeline/trial.py): a separate database replaying 2026's Rounds 1 and 2. */
const TRIAL = process.env.NEXT_PUBLIC_TRIAL === "1";

/** Real phones' load times (docs/PLAN_PERF.md, Phase 0): Vercel Speed Insights' script, which Vercel serves
 * once Speed Insights is turned on for the project. Only on Vercel, not locally. The plain script, not the
 * @vercel/speed-insights package, whose optional peer dependencies clash with vitest's Vite. */
const SPEED_INSIGHTS = process.env.VERCEL === "1";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The theme script sets color-scheme on <html> before React hydrates.
    <html lang="en-AU" className={`${chillax.variable} ${chillaxSmall.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {SPEED_INSIGHTS && <script defer src="/_vercel/speed-insights/script.js" />}
      </head>
      <body className="min-h-dvh">
        <AppNav />
        {TRIAL && (
          <p className="caption mx-auto mt-3 w-full max-w-[34rem] px-4">
            <span className="font-semibold text-ink">Trial.</span> 2026&rsquo;s Rounds 1 and 2 played again over two
            weeks, on their real days and kickoff times, with the real predictions and results. Tips here don&rsquo;t carry over to the real comp.
          </p>
        )}
        {/* .page is what a full-width band inside a page's column measures itself against. */}
        <div className="page">
          <div className="mx-auto w-full max-w-[34rem] px-4 pb-28 md:pb-12">
            {children}
            <footer className="support mt-10">
              Tipping comp and predictor for the boys. I&rsquo;m not responsible if you lose money.
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
