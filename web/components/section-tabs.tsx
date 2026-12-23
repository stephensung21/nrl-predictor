"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sectionFor } from "@/lib/nav";

/** The pages that share this one's tab, named in a row above its title (lib/nav.ts). In the layout, so it stays
 *  put while the next page loads. */
export function SectionTabs() {
  const pathname = usePathname();
  const pages = sectionFor(pathname);
  if (!pages) return null;
  return (
    <div className="mx-auto w-full max-w-(--col) px-(--gutter)">
      {/* Teams is wider than the other pages on a tablet, and the row lines up with its title. */}
      <nav
        aria-label="In this section"
        className={`section-tabs ${pathname === "/teams" ? "md:relative md:left-1/2 md:w-[min(60rem,calc(100vw-4rem))] md:-translate-x-1/2 lg:static lg:w-auto lg:translate-x-0" : ""}`}
      >
        {pages.map((p) => (
          <Link key={p.href} href={p.href} aria-current={p.href === pathname ? "page" : undefined}>
            {p.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
