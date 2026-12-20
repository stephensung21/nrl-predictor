"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Ellipsis, House, ListChecks, Medal, Trophy, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean };

const ITEMS: Item[] = [
  { href: "/", label: "Home", icon: House, match: (p) => p === "/" || p.startsWith("/round") || p.startsWith("/match") },
  { href: "/tipping", label: "Tips", icon: ListChecks, match: (p) => p === "/tipping" },
  { href: "/tipping/ladder", label: "Ladder", icon: Trophy, match: (p) => p.startsWith("/tipping/ladder") },
  { href: "/dally-m", label: "Dally M", icon: Medal, match: (p) => p.startsWith("/dally-m") },
];

// Teams (the Elo ratings, until November 2026 at /elo) moved here to make room for the Dally M (a layout
// with room for more tabs: PLAN_WEB.md §3.1a). `tab`: the screen width from which it has a tab of its own
// (lg is 64rem, xl is 80rem) and leaves this menu.
type MoreItem = { href: string; label: string; tab?: "lg" | "xl"; adminOnly?: boolean };
// In the menu's three groups: the comp, the footy, and you.
const MORE_GROUPS: MoreItem[][] = [
  [
    { href: "/last-man-standing", label: "Last man standing", tab: "lg" },
    { href: "/groups", label: "Groups", tab: "xl" },
  ],
  [
    { href: "/teams", label: "Teams", tab: "lg" },
    { href: "/players", label: "Players", tab: "lg" },
    { href: "/news", label: "News", tab: "xl" },
    { href: "/odds", label: "Model vs market" },
    { href: "/model", label: "The Model" },
    { href: "/about", label: "How the Model works" },
  ],
  [
    { href: "/account", label: "Your account" },
    { href: "/tipping/admin", label: "Admin", adminOnly: true },
  ],
];
const MORE = MORE_GROUPS.flat();

// The admin item shows only for whoever runs the comp. Asked only when the More menu opens, with the auth
// code loaded then: Supabase's client is a big download, and every page has this nav (docs/PLAN_PERF.md,
// Phase 1).
let lastAdmin = false;
let adminCheck: Promise<boolean> | null = null;
function checkAdmin(): Promise<boolean> {
  adminCheck ??= import("@/lib/auth")
    .then(({ createAuthStore }) => createAuthStore().isAdmin())
    .catch(() => false)
    .then((admin) => {
      lastAdmin = admin;
      adminCheck = null;
      return admin;
    });
  return adminCheck;
}

function MoreMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const active = MORE.find((m) => pathname.startsWith(m.href));
  // The last answer shows straight away; a fresh one replaces it (signing in or out changes it).
  const [admin, setAdmin] = useState(false);
  const toggle = () => {
    if (!open) {
      setAdmin(lastAdmin);
      checkAdmin().then(setAdmin);
    }
    setOpen((o) => !o);
  };

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        setOpen(false);
        button.current?.focus();
      } else if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        // Tabbing on past the last link closes the menu; a click outside is handled above.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="more-menu"
        onClick={toggle}
        data-on={active ? (active.tab ?? "") : undefined}
        className="tab"
      >
        <Ellipsis strokeWidth={2} aria-hidden />
        More
      </button>
      {open && (
        <div id="more-menu" className="menu">
          {MORE_GROUPS.map((group) => (
            <ul key={group[0].href} className={group.every((m) => m.tab) ? "xl:hidden" : undefined}>
              {group
                .filter((m) => !m.adminOnly || admin)
                .map((m) => (
                  <li key={m.href} className={m.tab === "lg" ? "lg:hidden" : m.tab === "xl" ? "xl:hidden" : undefined}>
                    <Link href={m.href} aria-current={pathname.startsWith(m.href) ? "page" : undefined}>
                      {m.label}
                    </Link>
                  </li>
                ))}
            </ul>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The Full Credit symbol: a goal kick sailing between the posts. On load the ball is kicked from
 * close up, turns end over end as it climbs away, and comes to rest between the uprights above the
 * crossbar. Hovering the logo kicks it again. At rest (and under reduced motion) it shows the ball
 * through the posts.
 */
function FullCreditMark() {
  return (
    <svg viewBox="0 0 32 32" className="size-[38px] shrink-0 overflow-visible rounded-xl bg-mint p-1" aria-hidden>
      <path d="M9 3v26M23 3v26M9 19h14" className="stroke-press" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <g className="fc-ball">
        <ellipse cx="16" cy="10.5" rx="5.2" ry="3.3" transform="rotate(-30 16 10.5)" className="fill-press-ink stroke-press" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

/** The header, and the tabs: fixed to the bottom on a phone, a row under the header from 48rem, and beside the
 *  name in one bar from 64rem, where there's room for more of them. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <div className="bar">
      <header className="top">
        <div className="mx-auto w-full max-w-[34rem] px-4 lg:p-0">
          <Link href="/" className="fc-logo inline-flex min-h-11 items-center gap-3" aria-label="Full Credit, home">
            <FullCreditMark />
            <span>
              <span className="block text-[1.35rem] leading-none font-semibold tracking-[-0.03em]">Full Credit</span>
              <span className="caption block">to the boys</span>
            </span>
          </Link>
        </div>
      </header>
      <nav aria-label="Main" className="tabs">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-current={item.match(pathname) ? "page" : undefined} className="tab">
              <Icon strokeWidth={2} aria-hidden />
              {item.label}
            </Link>
          );
        })}
        {MORE.filter((m) => m.tab).map((m) => (
          <Link
            key={m.href}
            href={m.href}
            aria-current={pathname.startsWith(m.href) ? "page" : undefined}
            className={`tab hidden ${m.tab === "lg" ? "lg:flex" : "xl:flex"}`}
          >
            {m.label}
          </Link>
        ))}
        <MoreMenu />
      </nav>
    </div>
  );
}
