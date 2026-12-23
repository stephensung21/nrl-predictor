"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type SVGProps } from "react";
import { Ellipsis, House, ListChecks, Trophy } from "lucide-react";
import { MORE_GROUPS, tabFor } from "@/lib/nav";

/** A rugby league ball, in Lucide's line style: Lucide has none. */
function Ball(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <ellipse cx="12" cy="12" rx="10" ry="6.2" transform="rotate(-45 12 12)" />
      <path d="m9 15 6-6M10 11.5l2.5 2.5M12 9.5l2.5 2.5" />
    </svg>
  );
}

// Each tab but Home opens the first page of its section (lib/nav.ts).
const ITEMS = [
  { tab: "home", href: "/", label: "Home", icon: House },
  { tab: "tips", href: "/tipping", label: "Tips", icon: ListChecks },
  { tab: "ladder", href: "/tipping/ladder", label: "Ladder", icon: Trophy },
  { tab: "footy", href: "/teams", label: "Footy", icon: Ball },
] as const;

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
        data-on={tabFor(pathname) === "more" ? "" : undefined}
        className="tab"
      >
        <Ellipsis strokeWidth={2} aria-hidden />
        More
      </button>
      {open && (
        <div id="more-menu" className="menu">
          {MORE_GROUPS.map((group) => (
            <ul key={group[0].href}>
              {group
                .filter((m) => !m.adminOnly || admin)
                .map((m) => (
                  <li key={m.href}>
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
 *  name in one bar from 64rem. The same five on every screen. */
export function AppNav() {
  const pathname = usePathname();
  const current = tabFor(pathname);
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
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : current === item.tab ? "true" : undefined}
              className="tab"
            >
              <Icon strokeWidth={2} aria-hidden />
              {item.label}
            </Link>
          );
        })}
        <MoreMenu />
      </nav>
    </div>
  );
}
